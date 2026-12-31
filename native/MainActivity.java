package com.mycashbook.pro;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.UUID;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(DeviceTools.class);
        registerPlugin(BankShare.class);
        registerPlugin(SmartCapture.class);
        registerPlugin(PhoneLogin.class);
        registerPlugin(BankTools.class);
        BankShare.accept(getIntent());
        super.onCreate(state);
    }
    @Override public void onNewIntent(Intent intent) {
        BankShare.accept(intent);
        super.onNewIntent(intent);
    }

    // No payment status is inferred from opening an external app or scanning a QR.
    @CapacitorPlugin(name = "BankTools")
    public static final class BankTools extends Plugin {
        @PluginMethod public void scan(PluginCall call) {
            getActivity().runOnUiThread(() -> {
                try {
                    com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions options =
                        new com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions.Builder()
                        .setBarcodeFormats(com.google.mlkit.vision.barcode.common.Barcode.FORMAT_QR_CODE).build();
                    com.google.mlkit.vision.codescanner.GmsBarcodeScanning.getClient(getActivity(), options)
                        .startScan().addOnSuccessListener(code -> {
                            String raw = code.getRawValue();
                            if (raw == null || raw.length() > 2048) { call.reject("Unsupported QR"); return; }
                            JSObject result = new JSObject();
                            result.put("value", raw);
                            call.resolve(result);
                        }).addOnCanceledListener(() -> call.reject("Scan cancelled"))
                          .addOnFailureListener(e -> call.reject("Scanner unavailable. Check Play services or type a UPI ID."));
                } catch (RuntimeException e) { call.reject("Use a UPI ID instead."); }
            });
        }
        @PluginMethod public void openUpi(PluginCall call) {
            String pa = call.getString("pa", ""), pn = call.getString("pn", "");
            String am = call.getString("am", "");
            if (!pa.matches("[A-Za-z0-9][A-Za-z0-9._-]{1,63}@[A-Za-z][A-Za-z0-9.-]{1,31}") ||
                !pn.matches("[\\p{L}\\p{M}\\p{N} .'-]{1,60}") || pn.trim().isEmpty() ||
                !am.matches("(0|[1-9][0-9]{0,7})\\.[0-9]{2}") || am.equals("0.00")) {
                call.reject("Invalid UPI details"); return;
            }
            Uri uri = new Uri.Builder().scheme("upi").authority("pay")
                .appendQueryParameter("pa", pa).appendQueryParameter("pn", pn)
                .appendQueryParameter("am", am).appendQueryParameter("cu", "INR").build();
            getActivity().runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                    intent.addCategory(Intent.CATEGORY_BROWSABLE);
                    getActivity().startActivity(Intent.createChooser(intent, "Check recipient in your UPI app"));
                    call.resolve();
                } catch (RuntimeException e) { call.reject("Use your bank or UPI app to pay."); }
            });
        }
    }

    // Kept with MainActivity so the existing Capacitor project generator copies
    // the complete plugin. No dependency on the printing/Bluetooth plugin.
    @CapacitorPlugin(name = "PhoneLogin")
    public static final class PhoneLogin extends Plugin {
        private static final String STORE = "AndroidKeyStore";
        private static final String PREFIX = "cb114.phone.";
        private static final int STRONG = BiometricManager.Authenticators.BIOMETRIC_STRONG;
        private static final String RELINK = "RELINK";
        private static final String INVALID = "DEVICE_UNAVAILABLE";
        private static final String ENDPOINT = "https://script[.]google[.]com/macros/s/[A-Za-z0-9_-]+/exec";
        private JSONObject pending;
        private boolean busy;

        private SharedPreferences prefs() {
            return getContext().getSharedPreferences("cb114.phone", Context.MODE_PRIVATE);
        }
        private static KeyStore keys() throws Exception {
            KeyStore store = KeyStore.getInstance(STORE);
            store.load(null);
            return store;
        }
        private static String hex(byte[] bytes) {
            final char[] digits = "0123456789abcdef".toCharArray();
            char[] out = new char[bytes.length * 2];
            for (int i = 0; i < bytes.length; i++) {
                out[i*2] = digits[(bytes[i] & 255) >>> 4];
                out[i*2+1] = digits[bytes[i] & 15];
            }
            return new String(out);
        }
        private static byte[] utf8(String text) { return text.getBytes(StandardCharsets.UTF_8); }
        private static String hash(String text) throws Exception {
            return hex(MessageDigest.getInstance("SHA-256").digest(utf8(text)));
        }
        private static void drop(String slot) {
            if (slot == null || !slot.matches("[0-9a-f]{32}")) return;
            try { keys().deleteEntry(PREFIX + slot); } catch (Exception ignored) { }
        }
        private static SecretKey create(String slot) throws Exception {
            KeyGenerator gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
            KeyGenParameterSpec.Builder key = new KeyGenParameterSpec.Builder(
                    PREFIX + slot, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256).setUserAuthenticationRequired(true);
            if (Build.VERSION.SDK_INT >= 24) key.setInvalidatedByBiometricEnrollment(true);
            if (Build.VERSION.SDK_INT >= 30) key.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
            gen.init(key.build());
            return gen.generateKey();
        }
        private JSONObject saved() throws Exception {
            return new JSONObject(prefs().getString("sealed", "{}"));
        }
        private boolean trusted() {
            Uri uri = Uri.parse(String.valueOf(getBridge().getWebView().getUrl()));
            return "https".equals(uri.getScheme()) && "localhost".equals(uri.getHost())
                    && (uri.getPort() == -1 || uri.getPort() == 443);
        }
        @PluginMethod public void access(PluginCall call) {
            getActivity().runOnUiThread(() -> {
                try {
                    String url = call.getString("url", "");
                    if (!trusted() || !url.matches(ENDPOINT)) { call.reject("ENDPOINT"); return; }
                    if (busy) { call.reject("BUSY"); return; }
                    run(call, url);
                } catch (Exception e) { busy = false; call.reject(INVALID); }
            });
        }
        private void run(PluginCall call, String url) throws Exception {
            String mode = call.getString("mode", "");
            String owner = call.getString("owner", "");
            String scope = hash(url);
            JSONObject record = saved();
            String old = record.optString("slot");
            boolean exists = old.matches("[a-f0-9]{32}") && scope.equals(record.optString("scope"));
            boolean mine = exists && !owner.isEmpty() && owner.equals(record.optString("owner"));
            String slot = call.getString("slot", "");
            if ("status".equals(mode)) {
                JSObject status = new JSObject();
                boolean ready = exists && keys().containsAlias(PREFIX + old);
                status.put("ready", ready && (mine || owner.isEmpty()));
                status.put("replace", exists && !mine && !owner.isEmpty());
                if (mine) status.put("slot", old);
                call.resolve(status);
                return;
            }
            if ("forget".equals(mode)) {
                if (!mine || !old.equals(slot)) { call.reject(RELINK); return; }
                if (!prefs().edit().remove("sealed").commit()) { call.reject(INVALID); return; }
                drop(old);
                call.resolve();
                return;
            }
            if ("commit".equals(mode) || "discard".equals(mode)) {
                if (pending == null || !scope.equals(pending.optString("scope")) ||
                        !owner.equals(pending.optString("owner")) || !slot.equals(pending.optString("slot"))) {
                    call.reject(RELINK); return;
                }
                if ("commit".equals(mode)) {
                    if (!prefs().edit().putString("sealed", pending.toString()).commit()) {
                        call.reject(INVALID); return;
                    }
                    drop(old);
                } else drop(slot);
                pending = null;
                call.resolve();
                return;
            }
            boolean setup = "prepare".equals(mode);
            boolean login = "login".equals(mode);
            if (setup) {
                if (!owner.matches("USR-[A-Z0-9]{1,48}")) { call.reject(RELINK); return; }
                if (pending != null) { drop(pending.optString("slot")); pending = null; }
                record = new JSONObject().put("slot", UUID.randomUUID().toString().replace("-", ""))
                        .put("owner", owner).put("scope", scope);
            } else if (login ? (!exists || !owner.isEmpty()) : (!"verify".equals(mode) || !mine)) {
                call.reject(RELINK); return;
            }
            int cap = BiometricManager.from(getContext()).canAuthenticate(STRONG);
            if (cap != BiometricManager.BIOMETRIC_SUCCESS) {
                call.reject(cap == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED ? "NOT_ENROLLED" : INVALID);
                return;
            }
            prompt(call, url, record, setup, login);
        }

        private void prompt(PluginCall call, String url, JSONObject record, boolean setup, boolean login) {
            String slot = record.optString("slot");
            String owner = record.optString("owner");
            busy = true;
            try {
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                if (setup) cipher.init(Cipher.ENCRYPT_MODE, create(slot));
                else cipher.init(Cipher.DECRYPT_MODE, keys().getKey(PREFIX + slot, null),
                        new GCMParameterSpec(128, Base64.decode(record.getString("iv"), Base64.NO_WRAP)));
                BiometricPrompt prompt = new BiometricPrompt(getActivity(),
                        ContextCompat.getMainExecutor(getContext()), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationError(int code, CharSequence message) {
                        busy = false;
                        if (setup) drop(slot);
                        call.reject("PROMPT: " + message);
                    }
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        byte[] secret = null;
                        try {
                            if (!trusted() || result.getCryptoObject() == null) throw new SecurityException();
                            Cipher verified = result.getCryptoObject().getCipher();
                            if (verified == null || verified != cipher) throw new SecurityException();
                            verified.updateAAD(utf8("cb114|" + record.getString("scope") + "|" + owner + "|" + slot));
                            if (setup) {
                                secret = new byte[32];
                                new SecureRandom().nextBytes(secret);
                                record.put("iv", Base64.encodeToString(verified.getIV(), Base64.NO_WRAP));
                                byte[] sealed = verified.doFinal(secret);
                                record.put("data", Base64.encodeToString(sealed, Base64.NO_WRAP));
                                JSObject registration = new JSObject();
                                registration.put("slot", slot);
                                registration.put("hash", hash("cb114." + slot + "." + hex(secret)));
                                pending = record;
                                busy = false;
                                call.resolve(registration);
                            } else {
                                secret = verified.doFinal(Base64.decode(record.getString("data"), Base64.NO_WRAP));
                                if (secret.length != 32 || !slot.equals(saved().optString("slot"))) throw new SecurityException();
                                if (!login) { busy = false; call.resolve(); return; }
                                // Only a new session is returned to JavaScript. The reusable
                                // secret never enters the browser, bridge logs or local storage.
                                byte[] body = utf8(new JSONObject().put("action","v114PhoneLogin")
                                        .put("owner",owner).put("slot",slot).put("proof",hex(secret)).toString());
                                send(call, url, owner, slot, body);
                            }
                        } catch (Exception e) {
                            busy = false;
                            if (setup) drop(slot);
                            call.reject(setup ? INVALID : RELINK);
                        } finally {
                            if (secret != null) Arrays.fill(secret, (byte)0);
                        }
                    }
                });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                        .setTitle("My Cashbook Pro")
                        .setSubtitle(setup ? "Enable fingerprint sign-in on this phone" :
                                login ? "Sign in to your linked account" : "Verify your identity")
                        .setAllowedAuthenticators(STRONG).setNegativeButtonText("Cancel").build();
                prompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
            } catch (Exception e) {
                busy = false;
                if (setup) drop(slot);
                call.reject(setup ? INVALID : RELINK);
            }
        }

        private void send(PluginCall call, String url, String owner, String slot, byte[] body) {
            new Thread(() -> {
                JSONObject reply = null;
                try { reply = exchange(url, body); }
                catch (Exception ignored) { /* Never include the URL or credentials in logs. */ }
                finally { Arrays.fill(body, (byte)0); }
                final JSONObject data = reply;
                getActivity().runOnUiThread(() -> {
                    busy = false;
                    try {
                        if (!trusted() || !slot.equals(saved().optString("slot"))) { call.reject(RELINK); return; }
                        if (data == null) { call.reject("NETWORK"); return; }
                        if (!data.optBoolean("ok")) {
                            // Only a definitive rejection from this deployment invalidates
                            // the current slot. Connectivity errors must allow a retry.
                            if (RELINK.equals(data.optString("code"))) {
                                if (prefs().edit().remove("sealed").commit()) drop(slot);
                                call.reject(RELINK);
                            } else call.reject("SERVER");
                            return;
                        }
                        JSONObject user = data.getJSONObject("user");
                        if (!owner.equals(user.getString("userId")) ||
                                !user.getString("sessionToken").matches("[a-fA-F0-9-]{72}")) {
                            call.reject(RELINK); return;
                        }
                        JSObject out = new JSObject();
                        out.put("user", user);
                        call.resolve(out);
                    } catch (Exception e) { call.reject("SERVER"); }
                });
            }, "CashbookPhoneLogin").start();
        }

        // Apps Script ContentService can redirect the response to googleusercontent.
        // Only GET may follow that redirect. The POST body is never forwarded.
        private static JSONObject exchange(String url, byte[] body) throws Exception {
            URL dest = new URL(url);
            for (int step=0;step<2;step++) {
                HttpsURLConnection c = (HttpsURLConnection) dest.openConnection();
                try {
                    c.setInstanceFollowRedirects(false);
                    c.setUseCaches(false);
                    c.setConnectTimeout(12000);
                    c.setReadTimeout(35000);
                    if (step == 0) {
                        c.setRequestMethod("POST");
                        c.setDoOutput(true);
                        c.setRequestProperty("Content-Type","text/plain; charset=utf-8");
                        c.setFixedLengthStreamingMode(body.length);
                        try (OutputStream out = c.getOutputStream()) { out.write(body); }
                    } else c.setRequestMethod("GET");
                    int status = c.getResponseCode();
                    if (step == 0 && (status == 302 || status == 303)) {
                        URL next = new URL(c.getHeaderField("Location"));
                        if (!"https".equals(next.getProtocol()) || !"script.googleusercontent.com".equals(next.getHost())
                                || next.getUserInfo() != null || (next.getPort()!=-1 && next.getPort()!=443)) throw new IOException();
                        dest = next;
                        continue;
                    }
                    if (status != 200) throw new IOException();
                    try (InputStream in = c.getInputStream(); ByteArrayOutputStream buf = new ByteArrayOutputStream()) {
                        byte[] chunk = new byte[8192];
                        int n;
                        while ((n = in.read(chunk)) != -1) {
                            if (buf.size() + n > 1048576) throw new IOException();
                            buf.write(chunk, 0, n);
                        }
                        return new JSONObject(buf.toString("UTF-8"));
                    }
                } finally { c.disconnect(); }
            }
            throw new IOException();
        }
    }
}
