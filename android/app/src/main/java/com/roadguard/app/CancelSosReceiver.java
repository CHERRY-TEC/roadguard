package com.roadguard.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class CancelSosReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        CrashDetectionService.cancelFromNotification(context);
    }
}
