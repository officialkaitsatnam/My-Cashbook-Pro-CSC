package com.mycashbook.pro;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(DeviceTools.class);
        registerPlugin(BankShare.class);
        registerPlugin(SmartCapture.class);
        BankShare.accept(getIntent());
        super.onCreate(state);
    }
    @Override public void onNewIntent(Intent intent) {
        BankShare.accept(intent);
        super.onNewIntent(intent);
    }
}
