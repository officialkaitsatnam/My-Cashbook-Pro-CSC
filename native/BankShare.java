package com.mycashbook.pro;

import android.content.Intent;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Explicit Android share only. No inbox, notification or background access. */
@CapacitorPlugin(name = "BankShare")
public class BankShare extends Plugin {
    private static String pending;
    private static long received;
    static synchronized void accept(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())
                || !"text/plain".equals(intent.getType())) return;
        pending = null;
        CharSequence text;
        try { text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT); }
        catch (RuntimeException invalid) { return; }
        intent.removeExtra(Intent.EXTRA_TEXT);
        if (text != null && text.length() > 0 && text.length() <= 6000) {
            pending = text.toString();
            received = SystemClock.elapsedRealtime();
        }
    }
    @PluginMethod
    public void takeSharedText(PluginCall call) {
        JSObject out = new JSObject();
        synchronized (BankShare.class) {
            if (pending != null && SystemClock.elapsedRealtime() - received < 120000)
                out.put("text", pending);
            pending = null;
        }
        call.resolve(out);
    }
}
