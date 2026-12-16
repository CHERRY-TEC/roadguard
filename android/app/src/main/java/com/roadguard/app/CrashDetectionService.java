package com.roadguard.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.telephony.SmsManager;
import android.telephony.SubscriptionManager;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public class CrashDetectionService extends Service implements SensorEventListener {
    public static final String CHANNEL_ID = "roadguard_crash_detection";
    public static final String ACTION_START = "com.roadguard.app.START_CRASH_DETECTION";
    public static final String ACTION_STOP = "com.roadguard.app.STOP_CRASH_DETECTION";
    public static final String ACTION_CANCEL = "com.roadguard.app.CANCEL_SOS";
    public static final String ACTION_REFRESH_LOCATION = "com.roadguard.app.REFRESH_LOCATION";
    public static final String EXTRA_CRASH = "crash_detected";

    private static final float LINEAR_THRESHOLD = 35f;
    private static final float GRAVITY_THRESHOLD = 45f;
    private static final long SETTLE_MS = 1500;
    private static final long IMPACT_WINDOW_MS = 10000;
    private static final long WARMUP_MS = 5000;
    private static final int COUNTDOWN = 15;
    private static final long RETRY_MS = 30000;
    private static final int MAX_ATTEMPTS = 4;

    private SensorManager sensorManager;
    private Sensor accelerometer;
    private boolean useLinear = false;
    private LocationManager locationManager;
    private LocationListener locationListener;
    private boolean locationRegistered = false;
    private PowerManager.WakeLock wakeLock;
    private final Handler handler = new Handler(Looper.getMainLooper());

    private boolean pending = false;
    private long impactAt = 0;
    private long lowSince = 0;
    private long lastTriggerAt = 0;
    private long startedAt = 0;
    private final Deque<float[]> speedHistory = new ArrayDeque<>();
    private Runnable countdown;
    private Runnable wakeRenew;
    private Runnable retryRunnable;
    private volatile boolean cancelled;

    private SharedPreferences prefs() {
        return getSharedPreferences(CrashDetectionPlugin.PREFS, Context.MODE_PRIVATE);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();

        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION);
            useLinear = accelerometer != null;
            if (accelerometer == null) accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        }

        locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        registerLocationListeners();
        warmWakeLock();
    }

    private void registerLocationListeners() {
        if (locationManager == null) return;
        if (locationListener == null) {
            locationListener = new LocationListener() {
                @Override public void onLocationChanged(Location loc) { cacheLocation(loc); }
                @Override public void onStatusChanged(String p, int s, Bundle b) { }
                @Override public void onProviderEnabled(String p) { }
                @Override public void onProviderDisabled(String p) { }
            };
        }
        if (locationRegistered) return;
        boolean fine = ContextCompat.checkSelfPermission(this, android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        if (!fine) return; // retried via ACTION_REFRESH_LOCATION once permission is granted
        // minDistance 0 keeps 2s speed updates even when the phone is stationary.
        try { locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 0f, locationListener); locationRegistered = true; } catch (SecurityException ignored) { }
        try { locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 5000, 20, locationListener); } catch (SecurityException ignored) { }
        try { cacheLocation(locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER)); } catch (SecurityException ignored) { }
    }

    private void warmWakeLock() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm == null) return;
            if (wakeLock == null) wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "roadguard:crash_detection");
            if (!wakeLock.isHeld()) wakeLock.acquire(); // no timeout: renew on a timer instead
            if (wakeRenew == null) {
                wakeRenew = new Runnable() {
                    @Override public void run() {
                        try { if (wakeLock != null && !wakeLock.isHeld()) wakeLock.acquire(); } catch (Exception ignored) { }
                        handler.postDelayed(this, 5 * 60 * 1000L);
                    }
                };
                handler.postDelayed(wakeRenew, 5 * 60 * 1000L);
            }
        } catch (Exception ignored) { /* OEM may block wake locks */ }
    }

    private void cacheLocation(Location loc) {
        if (loc == null) return;
        float speed = loc.hasSpeed() ? loc.getSpeed() : 0f;
        long now = System.currentTimeMillis();
        synchronized (speedHistory) {
            speedHistory.addLast(new float[]{speed, now});
            while (!speedHistory.isEmpty() && now - speedHistory.peekFirst()[1] > 10000) speedHistory.removeFirst();
        }
        prefs().edit()
                .putFloat("lastLat", (float) loc.getLatitude())
                .putFloat("lastLon", (float) loc.getLongitude())
                .putLong("lastAt", now)
                .apply();
    }

    /** Decide once, at impact. GPS reports every 2s even at rest, so a fresh
     *  zero-speed reading means the phone is genuinely stationary. */
    private boolean wasTravelling() {
        synchronized (speedHistory) {
            if (speedHistory.isEmpty()) return true; // no GPS at all: do not block protection
            long now = System.currentTimeMillis();
            float[] newest = speedHistory.peekLast();
            if (newest != null && now - newest[1] <= 10000 && newest[0] < 2f) return false;
            float max = 0f;
            for (float[] s : speedHistory) max = Math.max(max, s[0]);
            return max >= 2f;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_START;
        if (ACTION_STOP.equals(action)) {
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_CANCEL.equals(action)) {
            cancelled = true;
            handler.removeCallbacks(countdown);
            prefs().edit().putBoolean("pendingCrash", false).apply();
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(2);
            startForeground(1, buildNotification("Crash detection active", "SOS cancelled. Monitoring continues."));
            return START_STICKY;
        }
        if (ACTION_REFRESH_LOCATION.equals(action)) {
            registerLocationListeners();
            return START_STICKY;
        }

        startForeground(1, buildNotification("Crash detection active", "RoadGuard is watching for a hard impact."));
        registerLocationListeners();
        warmWakeLock();
        if (sensorManager != null && accelerometer != null) {
            sensorManager.unregisterListener(this);
            // GAME rate (~50 Hz) is a battery-friendly compromise; FASTEST drains the phone.
            sensorManager.registerListener(this, accelerometer, SensorManager.SENSOR_DELAY_GAME);
            startedAt = System.currentTimeMillis();
            pending = false;
            lowSince = 0;
            impactAt = 0;
        }
        flushQueue(); // deliver any alert left over from a previous no-signal window
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        if (sensorManager != null) sensorManager.unregisterListener(this);
        if (locationManager != null && locationListener != null && locationRegistered) {
            try { locationManager.removeUpdates(locationListener); } catch (SecurityException ignored) { }
        }
        locationRegistered = false;
        handler.removeCallbacksAndMessages(null);
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        super.onDestroy();
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.values == null || event.values.length < 3) return;
        float x = event.values[0], y = event.values[1], z = event.values[2];
        float total = (float) Math.sqrt(x * x + y * y + z * z);
        long now = System.currentTimeMillis();
        if (now - startedAt < WARMUP_MS) return;

        float impactLimit = useLinear ? LINEAR_THRESHOLD : GRAVITY_THRESHOLD;
        float settleLimit = useLinear ? 4f : 14f;

        if (total > impactLimit && !pending) {
            if (now - lastTriggerAt < 30000) return;
            if (!wasTravelling()) return; // stationary drop — not a road crash
            pending = true;
            impactAt = now;
            lowSince = 0;
            return;
        }

        // Once impact is accepted, do NOT re-check speed: the car stops after a crash.
        if (pending && total < settleLimit) {
            if (lowSince == 0) lowSince = now;
            else if (now - lowSince >= SETTLE_MS) {
                pending = false;
                lowSince = 0;
                impactAt = 0;
                lastTriggerAt = now;
                onCrashDetected();
            }
        } else if (pending) {
            lowSince = 0;
            if (impactAt != 0 && now - impactAt > IMPACT_WINDOW_MS) {
                pending = false;
                impactAt = 0;
            }
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) { }

    private void onCrashDetected() {
        cancelled = false;
        prefs().edit().putBoolean("pendingCrash", true).apply();
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(2, countdownNotification(COUNTDOWN));

        countdown = new Runnable() {
            int left = COUNTDOWN;
            @Override public void run() {
                if (cancelled) return;
                left--;
                if (left > 0) {
                    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                    if (nm != null) nm.notify(2, countdownNotification(left));
                    handler.postDelayed(this, 1000);
                } else {
                    queueAlert();
                }
            }
        };
        handler.postDelayed(countdown, 1000);
    }

    public static void cancelFromNotification(Context context) {
        Intent intent = new Intent(context, CrashDetectionService.class);
        intent.setAction(ACTION_CANCEL);
        context.startService(intent);
    }

    private Notification countdownNotification(int left) {
        Intent cancel = new Intent(this, CancelSosReceiver.class);
        PendingIntent cancelPi = PendingIntent.getBroadcast(this, 3, cancel,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.putExtra(EXTRA_CRASH, true);
        PendingIntent openPi = PendingIntent.getActivity(this, 4, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("Possible crash detected")
                .setContentText("SOS in " + left + "s — tap I'm OK if you are safe")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setOngoing(true)
                .setContentIntent(openPi)
                .setFullScreenIntent(openPi, true)
                .addAction(0, "I'M OK", cancelPi)
                .build();
    }

    private void queueAlert() {
        SharedPreferences p = prefs();
        String queued = p.getString("sosQueue", "[]");
        try {
            JSONArray arr = new JSONArray(queued);
            JSONObject item = new JSONObject();
            item.put("name", p.getString("name", "A citizen"));
            item.put("apiBase", p.getString("apiBase", ""));
            item.put("contacts", p.getString("contacts", "[]"));
            item.put("lat", p.getFloat("lastLat", 0f));
            item.put("lon", p.getFloat("lastLon", 0f));
            item.put("at", p.getLong("lastAt", 0L));
            item.put("attempts", 0);
            arr.put(item);
            p.edit().putString("sosQueue", arr.toString()).putBoolean("pendingCrash", false).apply();
        } catch (Exception ignored) { return; }
        flushQueue();
    }

    private void flushQueue() {
        final String raw = prefs().getString("sosQueue", "[]");
        final JSONArray arr;
        try { arr = new JSONArray(raw); } catch (Exception e) { return; }
        if (arr.length() == 0) return;

        new Thread(() -> {
            JSONArray remaining = new JSONArray();
            boolean anySuccess = false;
            boolean anyPermanentFailure = false;
            for (int i = 0; i < arr.length(); i++) {
                try {
                    JSONObject item = arr.optJSONObject(i);
                    if (item == null) continue;
                    int attempts = item.optInt("attempts", 0);
                    boolean delivered = sendOne(item);
                    if (delivered) { anySuccess = true; continue; }
                    boolean permanent = item.optBoolean("permanent", false);
                    if (permanent) anyPermanentFailure = true;
                    item.put("attempts", attempts + 1);
                    if (attempts + 1 < MAX_ATTEMPTS && !permanent) remaining.put(item);
                } catch (Exception ignored) { /* keep this item for the next retry */ }
            }
            prefs().edit().putString("sosQueue", remaining.toString()).apply();

            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(2);
                nm.notify(5, new NotificationCompat.Builder(this, CHANNEL_ID)
                        .setSmallIcon(R.mipmap.ic_launcher)
                        .setContentTitle(anySuccess ? "SOS alert sent" : "SOS not delivered yet")
                        .setContentText(anySuccess
                                ? "Your contacts were notified. Monitoring continues."
                                : (anyPermanentFailure ? "Check contact setup — ask them to press /start." : "Retrying when a connection is available."))
                        .setPriority(NotificationCompat.PRIORITY_HIGH)
                        .setAutoCancel(true)
                        .build());
            }
            if (remaining.length() > 0 && retryRunnable == null) {
                retryRunnable = () -> {
                    retryRunnable = null;
                    flushQueue();
                };
                handler.postDelayed(retryRunnable, RETRY_MS);
            }
            // Keep monitoring: do not stopSelf() here.
            startForeground(1, buildNotification("Crash detection active", "Monitoring continues after the alert."));
        }, "roadguard-sos-send").start();
    }

    private boolean sendOne(JSONObject item) {
        String apiBase = item.optString("apiBase", "");
        String contacts = item.optString("contacts", "[]");
        boolean sent = false;
        boolean authFailure = false;
        if (!apiBase.isEmpty()) {
            try {
                JSONArray arr = new JSONArray(contacts);
                for (int i = 0; i < arr.length(); i++) {
                    String chatId = arr.getJSONObject(i).optString("chatId", "");
                    if (!chatId.isEmpty()) sent |= postTelegram(apiBase, item, chatId);
                }
            } catch (Exception ignored) { /* try SMS */ }
        }
        if (!sent) {
            try {
                JSONArray arr = new JSONArray(contacts);
                for (int i = 0; i < arr.length(); i++) {
                    String phone = arr.getJSONObject(i).optString("phone", "");
                    sendSms(phone, buildSmsText(item));
                }
            } catch (Exception ignored) { /* queued for retry */ }
        }
        return sent;
    }

    private String buildSmsText(JSONObject item) {
        String name = item.optString("name", "A citizen");
        long at = item.optLong("at", 0);
        String head = "Possible accident detected for " + name + ". ";
        if (at == 0) return head + "Location unavailable at the time of the alert.";
        long mins = Math.max(0, (System.currentTimeMillis() - at) / 60000);
        String link = "https://maps.google.com/?q=" + item.optDouble("lat", 0) + "," + item.optDouble("lon", 0);
        return mins > 2 ? head + "Last known location (" + mins + " min ago): " + link : head + "Location: " + link;
    }

    private boolean postTelegram(String apiBase, JSONObject item, String chatId) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(apiBase.replaceAll("/$", "") + "/api/telegram");
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("X-RoadGuard-Key", "roadguard-web");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setDoOutput(true);
            JSONObject body = new JSONObject();
            body.put("chatId", chatId);
            body.put("name", item.optString("name", "A citizen"));
            long at = item.optLong("at", 0);
            if (at > 0) {
                body.put("lat", item.optDouble("lat", 0));
                body.put("lon", item.optDouble("lon", 0));
                body.put("minutesAgo", Math.max(0, (System.currentTimeMillis() - at) / 60000));
            } else {
                body.put("unavailable", true);
            }
            try (OutputStream os = conn.getOutputStream()) {
                os.write(body.toString().getBytes(StandardCharsets.UTF_8));
            }
            int status = conn.getResponseCode();
            if (status == 401 || status == 400) item.put("permanent", true);
            return status == 200;
        } catch (Exception e) {
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void sendSms(String phone, String text) {
        if (phone == null || phone.isEmpty()) return;
        try {
            if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) return;
            SmsManager manager = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    ? SmsManager.getSmsManagerForSubscriptionId(SubscriptionManager.getDefaultSmsSubscriptionId())
                    : SmsManager.getDefault();
            for (String part : manager.divideMessage(text)) manager.sendTextMessage(phone, null, part, null, null);
        } catch (Exception ignored) { /* fallback only */ }
    }

    private Notification buildNotification(String title, String text) {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 1, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(text)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(pi)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Crash detection", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("RoadGuard crash detection and SOS alerts");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
