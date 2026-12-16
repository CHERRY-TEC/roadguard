package com.roadguard.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CrashDetectionPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        requestStartupPermissions();
        handleCrashIntent(getIntent());
    }

    private void requestStartupPermissions() {
        List<String> needed = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.ACCESS_FINE_LOCATION);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }
        if (!needed.isEmpty()) {
            ActivityCompat.requestPermissions(this, needed.toArray(new String[0]), 1001);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleCrashIntent(intent);
    }

    private void handleCrashIntent(Intent intent) {
        if (intent == null || !intent.getBooleanExtra(CrashDetectionService.EXTRA_CRASH, false)) return;
        intent.removeExtra(CrashDetectionService.EXTRA_CRASH);
        // Do not fire a JS event here: on a cold start the page has not loaded
        // yet. Persist the event; the WebView consumes it once React is ready.
        getSharedPreferences(CrashDetectionPlugin.PREFS, Context.MODE_PRIVATE)
                .edit().putBoolean("pendingCrash", true).apply();
    }
}
