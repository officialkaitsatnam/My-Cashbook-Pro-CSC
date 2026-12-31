package com.mycashbook.pro;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.speech.RecognizerIntent;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.util.ArrayList;

/** Explicit, user-initiated capture. No inbox access, microphone permission, or raw storage. */
@CapacitorPlugin(name="SmartCapture")
public class SmartCapture extends Plugin {
    @PluginMethod public void scanBill(PluginCall call) {
        String data = call.getString("image", "");
        if (data.length() == 0 || data.length() > 4000000) { call.reject("Invalid image size"); return; }
        Bitmap bitmap;
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(bytes, 0, bytes.length, opts);
            if (opts.outWidth < 1 || opts.outHeight < 1 || opts.outWidth > 2000 || opts.outHeight > 2000) {
                call.reject("Resize image before scanning"); return;
            }
            bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (RuntimeException ex) { call.reject("Invalid bill image"); return; }
        if (bitmap == null) { call.reject("Cannot read image"); return; }
        final TextRecognizer reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        try {
            reader.process(InputImage.fromBitmap(bitmap, 0))
                .addOnSuccessListener(result -> {
                    JSObject out = new JSObject();
                    String text = result.getText();
                    out.put("text", text.substring(0, Math.min(text.length(), 12000)));
                    call.resolve(out);
                })
                .addOnFailureListener(e -> call.reject("Check the image. First scan may need an internet connection and Google Play services."))
                .addOnCompleteListener(task -> { reader.close(); bitmap.recycle(); });
        } catch (RuntimeException e) { reader.close(); bitmap.recycle(); call.reject("Bill scan unavailable"); }
    }

    @PluginMethod public void dictate(PluginCall call) {
        String lang = "hi-IN".equals(call.getString("language")) ? "hi-IN" : "en-IN";
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Describe the transaction");
        try { startActivityForResult(call, intent, "speechResult"); }
        catch (RuntimeException e) { call.reject("System voice input unavailable; use keyboard dictation"); }
    }
    @ActivityCallback private void speechResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) { call.reject("Voice input cancelled"); return; }
        ArrayList<String> texts = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (texts == null || texts.isEmpty()) { call.reject("No speech recognized"); return; }
        String text = texts.get(0);
        JSObject out = new JSObject();
        out.put("text", text.substring(0, Math.min(text.length(), 4000)));
        call.resolve(out);
    }
}
