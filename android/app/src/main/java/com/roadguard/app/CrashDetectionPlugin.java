package com.roadguard.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.telephony.SmsManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "CrashDetection",
    permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications"),
        @Permission(strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, alias = "location"),
        @Permission(strings = { Manifest.permission.ACCESS_BACKGROUND_LOCATION }, alias = "backgroundLocation"),
        @Permission(strings = { Manifest.permission.SEND_SMS }, alias = "sms")
    }
)
public class CrashDetectionPlugin extends Plugin {

    static final String PREFS = "roadguard_native";
    private String pendingPhone;
    private String pendingText;

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "notificationsPermsCallback");
                return;
            }
        }
        startServiceInternal(call);
    }

    @PermissionCallback
    private void notificationsPermsCallback(PluginCall call) {
        startServiceInternal(call);
    }

    private void startServiceInternal(PluginCall call) {
        try {
            prefs().edit().putBoolean("crashEnabled", true).apply();
            Intent intent = new Intent(getContext(), CrashDetectionService.class);
            intent.setAction(CrashDetectionService.ACTION_START);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                getContext().startForegroundService(intent);
            } else {
                getContext().startService(intent);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not start crash detection: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        try {
            prefs().edit().putBoolean("crashEnabled", false).apply();
            Intent intent = new Intent(getContext(), CrashDetectionService.class);
            intent.setAction(CrashDetectionService.ACTION_STOP);
            getContext().startService(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not stop crash detection: " + e.getMessage());
        }
    }

    @PluginMethod
    public void syncConfig(PluginCall call) {
        String name = call.getString("name", "A citizen");
        String apiBase = call.getString("apiBase", "");
        String contacts = call.getString("contacts", "[]");
        prefs().edit()
                .putString("name", name)
                .putString("apiBase", apiBase)
                .putString("contacts", contacts)
                .apply();
        call.resolve();
    }

    @PluginMethod
    public void getLastLocation(PluginCall call) {
        SharedPreferences p = prefs();
        double lat = p.getFloat("lastLat", 0f);
        double lon = p.getFloat("lastLon", 0f);
        long at = p.getLong("lastAt", 0L);
        JSObject ret = new JSObject();
        if (at > 0 && (lat != 0 || lon != 0)) {
            ret.put("lat", lat);
            ret.put("lon", lon);
            ret.put("at", at);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void requestLocation(PluginCall call) {
        if (getPermissionState("location") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("location", call, "locationPermsCallback");
    }

    @PermissionCallback
    private void locationPermsCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("location") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void sendSms(PluginCall call) {
        String phone = call.getString("phone", "");
        String text = call.getString("text", "");
        if (phone.isEmpty() || text.isEmpty()) {
            call.reject("phone and text are required");
            return;
        }
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            pendingPhone = phone;
            pendingText = text;
            requestPermissionForAlias("sms", call, "smsPermsCallback");
            return;
        }
        sendSmsInternal(phone, text, call);
    }

    @PermissionCallback
    private void smsPermsCallback(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            call.reject("SMS permission denied");
            return;
        }
        sendSmsInternal(pendingPhone, pendingText, call);
    }

    private void sendSmsInternal(String phone, String text, PluginCall call) {
        try {
            SmsManager manager = SmsManager.getDefault();
            for (String part : manager.divideMessage(text)) {
                manager.sendTextMessage(phone, null, part, null, null);
            }
            call.resolve();
        } catch (Exception e) {
            // Missing SEND_SMS on newer Android: fall back to the messaging app.
            try {
                Intent intent = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + phone));
                intent.putExtra("sms_body", text);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception e2) {
                call.reject("Could not send SMS: " + e.getMessage());
            }
        }
    }

    @PluginMethod
    public void requestSmsPermission(PluginCall call) {
        JSObject ret = new JSObject();
        if ("demo".equals(BuildConfig.FLAVOR)) {
            ret.put("granted", false);
            ret.put("demo", true);
            call.resolve(ret);
            return;
        }
        if (getPermissionState("sms") == PermissionState.GRANTED) {
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("sms", call, "smsOnlyPermissionCallback");
    }

    @PermissionCallback
    private void smsOnlyPermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("sms") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBackgroundLocation(PluginCall call) {
        JSObject ret = new JSObject();
        // The demo APK intentionally does not declare background location.
        if ("demo".equals(BuildConfig.FLAVOR)) {
            ret.put("granted", false);
            ret.put("demo", true);
            call.resolve(ret);
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        if (getPermissionState("backgroundLocation") == PermissionState.GRANTED) {
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        // Android 11+ does not show a runtime dialog for background location.
        // Send the user to the app's permission screen to choose "All the time".
        try {
            Intent settings = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            settings.setData(Uri.parse("package:" + getContext().getPackageName()));
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(settings);
        } catch (Exception ignored) { }
        ret.put("granted", false);
        ret.put("openedSettings", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void buildInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("flavor", BuildConfig.FLAVOR);
        ret.put("demo", "demo".equals(BuildConfig.FLAVOR));
        call.resolve(ret);
    }

    @PermissionCallback
    private void backgroundLocationCallback(PluginCall call) {
        // Re-register the service's location listeners now that permission exists.
        try {
            Intent intent = new Intent(getContext(), CrashDetectionService.class);
            intent.setAction(CrashDetectionService.ACTION_REFRESH_LOCATION);
            getContext().startService(intent);
        } catch (Exception ignored) { }
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("backgroundLocation") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelSos(PluginCall call) {
        Intent intent = new Intent(getContext(), CrashDetectionService.class);
        intent.setAction(CrashDetectionService.ACTION_CANCEL);
        getContext().startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void requestBatteryOptimizationOptOut(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isIgnoringBatteryOptimizations(getContext().getPackageName())) {
                try {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(intent);
                } catch (Exception ignored) { /* OEM blocked the prompt */ }
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void consumePendingCrash(PluginCall call) {
        boolean pending = prefs().getBoolean("pendingCrash", false);
        if (pending) prefs().edit().putBoolean("pendingCrash", false).apply();
        JSObject ret = new JSObject();
        ret.put("pending", pending);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("location", getPermissionState("location") == PermissionState.GRANTED);
        ret.put("backgroundLocation", getPermissionState("backgroundLocation") == PermissionState.GRANTED);
        ret.put("sms", getPermissionState("sms") == PermissionState.GRANTED);
        ret.put("notifications", getPermissionState("notifications") == PermissionState.GRANTED);
        ret.put("batteryExempt", Build.VERSION.SDK_INT < Build.VERSION_CODES.M
                || ((PowerManager) getContext().getSystemService(Context.POWER_SERVICE))
                        .isIgnoringBatteryOptimizations(getContext().getPackageName()));
        call.resolve(ret);
    }

    @PluginMethod
    public void isNative(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("native", true);
        call.resolve(ret);
    }
}
