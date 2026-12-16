package com.roadguard.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;

/** Restarts crash monitoring after a reboot, but only if the user opted in. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        SharedPreferences p = context.getSharedPreferences(CrashDetectionPlugin.PREFS, Context.MODE_PRIVATE);
        if (!p.getBoolean("crashEnabled", false)) return;

        if (!StartHelper.start(context)) {
            // Android 12+ can block foreground service starts from the
            // background. Retry shortly after the boot animation settles.
            AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarms == null) return;
            Intent retry = new Intent(context, BootRetryReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getBroadcast(context, 9, retry, flags);
            long when = SystemClock.elapsedRealtime() + 15000;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, when, pi);
            else alarms.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, when, pi);
        }
    }
}
