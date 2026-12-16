package com.roadguard.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

final class StartHelper {
    private StartHelper() { }

    static boolean start(Context context) {
        SharedPreferences p = context.getSharedPreferences(CrashDetectionPlugin.PREFS, Context.MODE_PRIVATE);
        if (!p.getBoolean("crashEnabled", false)) return true;
        try {
            Intent service = new Intent(context, CrashDetectionService.class);
            service.setAction(CrashDetectionService.ACTION_START);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(service);
            else context.startService(service);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
