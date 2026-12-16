package com.roadguard.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootRetryReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        StartHelper.start(context);
    }
}
