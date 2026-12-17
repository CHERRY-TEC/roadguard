# RoadGuard

A community road-safety web app that helps prevent accidents: citizens report hazards, nearby travellers get distance-based warnings, and the community verifies and resolves reports.

## Setup

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5177`). Tiles come from OpenStreetMap (no API key); the app still works without them — pins, alerts and all other features remain usable.

```bash
npm run build
npm run preview
```

## Features

- **Demo Mode** — a visible toggle in the top bar. It fixes the location to the city centre, restores the 10 sample reports and makes Travel Mode work without GPS or internet. Session-only by design: it is never restored on a later launch, and demo coordinates can never be sent as a real accident location.
- **Location fallback** — if GPS is denied or unavailable, a friendly panel offers "Use demo location" or "Pick location manually" (sample areas or lat/lng input). The app never crashes.
- **Leaflet map** — OpenStreetMap tiles, severity-coloured pins (red = high/critical, amber = medium, yellow = low), a "You are here" marker, a legend, and popups with hazard details plus Still there / Resolved buttons. A stylised SVG map remains as fallback code.
- **Travel Mode upgrade** — large banner with the nearest high-risk hazard, type, distance in m/km and severity colour. Alerts are sorted by Haversine distance and auto-refresh every 4 seconds. A "Slow down" warning appears for high-risk hazards within 200 m. Optional spoken alerts via SpeechSynthesis with a mute toggle.
- **Trust features** — each report shows "Confirmed by N", "last updated" and a status badge (Active / Resolved / Possibly outdated). Unverified reports are visibly lighter; reports with no confirmation for 7+ days show as Possibly outdated.
- **Duplicate detection** — submitting a report within ~50 m of a matching active report asks "Is this the same hazard?" with options to confirm the existing report or submit anyway.
- **Stats dashboard** (`/stats`) — Recharts charts for hazards by type, by severity, and active vs resolved, plus community trust metrics.
- **Reporting form** — type, risk level, location, landmark, description, optional coordinates, anonymous option, live validation with inline errors, disabled submit while invalid, and "Use my current location".
- **States & feedback** — empty states, skeleton loaders, safe reset on corrupted/missing localStorage, failed-import errors, and toasts for report, verify, resolve, delete, export and import.
- **Accessibility & mobile** — bottom navigation on mobile, large tap targets, no horizontal scrolling, icons plus text (never colour alone), high contrast in both themes, aria-labels and visible focus states.
- **Accident Detection & SOS** — save 1–3 Telegram contacts (name + chat ID, optional phone fallback); crash detection is **off until you explicitly opt in**. On Android a foreground service keeps detecting in the background, runs its own 15 s countdown and sends the alert itself (with a notification action to cancel). On the web, DeviceMotion detection works while the page is open. Alerts go through our serverless backend, so the bot token is never in the app. Location is a live/last-known GPS fix, never invented city-centre coordinates. Offline alerts are queued and retried; Android also attempts silent SMS fallback. Simulate Crash is available in Settings for demos.
- **Installable PWA** — manifest, service worker and icons let RoadGuard be installed on a phone home screen and run full-screen/offline.

## Architecture

```
src/
├── components/  Small reusable UI, Leaflet map, Travel banner, fallback and dialogs
├── pages/       Dashboard, MapPage, ReportPage, AlertsPage, StatsPage, SettingsPage
├── context/     AppContext.jsx — useReducer store, demo mode, toasts
├── hooks/       useLocalStorage.js, useGeolocation.js
├── utils/       storage.js, haversine.js, format.js, exportImport.js,
│                telegram.js (calls our backend, never the Bot API directly)
├── hooks/       useCrashDetection.js, useGeolocation.js, useLocalStorage.js
├── public/      manifest.webmanifest, sw.js (network-first), icons/
├── api/         telegram.js, checkChat.js — serverless functions holding the token
└── data/        sampleHazards.js

android/app/src/main/java/com/roadguard/app/
├── CrashDetectionService.java  background sensor + countdown + HTTP send
├── CrashDetectionPlugin.java   JS bridge (config, contacts, GPS, SMS, battery)
├── CancelSosReceiver.java      "I'm OK" notification action
└── BootReceiver.java           restart monitoring after reboot (opt-in only)
```

`utils/storage.js` is the only module that touches localStorage. `utils/haversine.js` holds the distance formula. No console logs or unused code remain.

## Telegram SOS setup

1. Create a bot with @BotFather. Set the token as a **private server env var** named `TELEGRAM_BOT_TOKEN` on Vercel (Project → Settings → Environment Variables). Never use a `VITE_*` name — those are embedded in the client bundle.
2. Each Telegram contact must press **/start** on your bot first, otherwise the bot is not allowed to message them. Settings verifies this when you save a contact and warns you if it fails.
3. In Settings, add 1–3 contacts (name + chat ID from @userinfobot, optional phone for SMS fallback). There is no preloaded contact.
4. Turn on Crash detection explicitly, then press **Simulate Crash** to test the full flow.
5. For local/APK builds set `VITE_API_BASE_URL` in `.env` to your deployed URL (see `.env.example`). On Vercel leave it unset so `/api/*` resolves on the same origin.

## Android APK (Capacitor)

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap init RoadGuard com.roadguard.app --web-dir dist
npx cap add android
npx cap sync android
cd android
gradlew assembleDebug
```

The APK is at `android/app/build/outputs/apk/debug/app-debug.apk` (copy it locally as `RoadGuard.apk`, which is gitignored). Requires JDK 21 and Android SDK 35+ (`local.properties` must point to the SDK). Two signed variants exist:
- `gradlew assembleDemoRelease` → `app-demo-release.apk` (share this one). It removes SEND_SMS, background location, full-screen-intent and special-use permissions so Play Protect does not block a sideload. Crash detection, Telegram SOS, maps and the intro still work; silent SMS and background GPS are disabled.
- `gradlew assembleFullRelease` → full-feature build for sideloading where Play Protect is disabled; includes native SMS/background alerts and needs Play policy declarations for a store listing.

Both use `targetSdk 35`. If an older debug build is already installed, **uninstall it first** — release and debug use different signing keys. The APK contains **no bot token** — it calls `VITE_API_BASE_URL/api/telegram`. You must opt in to crash detection in Settings; the service then requests notification, location and battery-optimization access.

### If the phone says "App not installed" / nothing happens

1. Open **Settings → Security/Privacy → Install unknown apps** and allow the app you are opening the file from (WhatsApp, Files, Chrome) to install unknown apps.
2. Download the APK to storage first, then open it from the **Files** app rather than tapping the chat bubble.
3. Uninstall any older RoadGuard version before installing the release build (signature changed).
4. If Play Protect blocks it, open Play Store → Play Protect → scan, then choose **Install anyway** (the option is sometimes under “More”).
5. The APK needs Android 8.0 (API 26) or newer.

## Install as an app (PWA)

Build with `npm run build`, serve `dist/` over HTTPS (or localhost), then use your browser menu → **Install app / Add to Home screen**. RoadGuard opens full-screen with its own icon and works offline for cached screens. The service worker is registered only in production builds.

## SOS limitations

- **Rotate the old bot token.** The earlier APK and public repo embedded a token; revoke it with `/revoke` in @BotFather and replace the Vercel `TELEGRAM_BOT_TOKEN` value. Git history still contains the old APK — treat that token as compromised.
- `/api/telegram` accepts only structured facts (name restricted to letters/digits/spaces + coordinates), builds the message itself, caps its length, checks a public app-key header (spam control, **not authentication**), and allows only chat IDs listed in the Vercel env `ROADGUARD_CHAT_IDS`. Rate limit: 3 alerts/hour per IP and per chat. It uses Vercel KV/Upstash REST automatically when `KV_REST_API_URL` + `KV_REST_API_TOKEN` are set; otherwise an in-memory fallback resets per serverless instance. There is no public `/api/checkChat` endpoint; a contact who skipped `/start` is reported at send time.
- A browser cannot send SMS silently — the SMS and WhatsApp buttons open those apps with the text ready. The Android app can send SMS itself if you grant SEND_SMS.
- On the web, detection only works while the page is open and needs motion permission (iOS needs an explicit tap). Android keeps detecting via a foreground service, but OEM battery savers can still stop it — accept the battery-optimization prompt when asked.
- A crash alert attaches a live or recent GPS fix. If none exists it says "Location unavailable"; it never substitutes demo coordinates. Demo Mode sends nothing.
- No network means the alert is queued on the device (web) or in SharedPreferences (Android, up to 4 attempts 30 s apart) and retried automatically; Android also tries silent SMS as a fallback. Permission call sites: foreground/background location and battery exemption are in Settings → Accident detection & SOS (background location is a separate step 2 for Android 11+); SMS is requested while you save a phone contact. Settings shows the grant state for each. The service keeps monitoring after a send, keeps a wake lock renewed, uses 2 s GPS updates at 0 m minimum distance for the speed gate, and retries a boot-time start with an alarm if Android 12+ blocks the direct foreground-service launch.
- Detection can still false-positive or miss. It is gated on recent movement and has a 30 s cooldown, but it is **not** a certified safety device. In a real emergency call your local emergency number first.

## Production plan

Google Play policy note: `SEND_SMS`, `ACCESS_BACKGROUND_LOCATION` and `USE_FULL_SCREEN_INTENT` are restricted permissions that need declarations and approval. This build is intended for sideloaded/demo APKs only.

The token is already server-side (`api/telegram.js`). Remaining work before public rollout: replace device-local hazard storage with a shared backend/database (today "community" reports only exist on each phone), add a verified SMS provider (Twilio/MSG91) instead of relying on SEND_SMS, add moderation and an authority dashboard, publish a signed release APK, and get the crash algorithm independently validated. Treat this build as a hackathon prototype, not a safety-certified product.

## Future scope

- Firebase/Supabase sync so reports are genuinely shared between citizens
- Geofenced push alerts ("you are 500 m from a reported hazard")
- Photo uploads with client-side compression
- Moderation and trust scoring to block false reports
- Authority dashboard for municipalities to act on verified reports
