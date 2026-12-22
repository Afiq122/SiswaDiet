# Active GPS

Open **+ → Active**, choose Walk, Run or Cycle, and tap **Start** outside. Allow precise location. On Android allow notifications to keep the recording indicator visible. Wait for a GPS accuracy reading before locking the phone. Tap **Pause** or **Finish** to stop tracking. Tap Save after at least 10 seconds. Open an activity to review the route.

The GitHub Pages version uses browser geolocation and requests a screen wake lock. Switching apps or locking the screen pauses recording. The native Capacitor build requests background location during an active session. Force quitting the app, changing permissions, power management or a lost signal can interrupt tracking. An interrupted recording can be reopened paused from the last local checkpoint.

The map follows the latest accepted point. Drag to explore and tap Recenter to follow again. The track skips inaccurate positions, implausible jumps, pauses and signal gaps longer than a minute. Saved routes are simplified by the existing history logic. Leaflet is bundled locally. Standard OpenStreetMap tiles require internet access and are subject to the [tile policy](https://operations.osmfoundation.org/policies/tiles/). For higher traffic configure a suitable tile service in active.js.

## Data

Start requests permission and records coordinates to a local account-specific checkpoint. Save stores a simplified route with the existing activity in the user's Firebase state. Opening a map requests tiles for the visible area from OpenStreetMap. Delete an activity to remove its saved route. No GPS API key or additional user database is required. Keep Firebase rules scoped to the signed-in user.

## Build

Use Node 24+, npm and a clean checkout. Run `npm ci`. The package lock pins Capacitor and the location plugins. Generated www, android and ios directories are local build outputs. The website continues to use the root index.html and the active and Leaflet files. GitHub Pages updates do not update a native install.

* Android requires JDK 21 and Android SDK 37. Run `npm run android` and open android in Android Studio. For a debug APK run `cd android` then `./gradlew assembleDebug` (Windows PowerShell uses `.\gradlew.bat assembleDebug`). Output is app/build/outputs/apk/debug/app-debug.apk. Use a private release signing key for production.
* iPhone requires macOS, Xcode and signing. Run `npm run ios` on a Mac, open ios/App/App.xcodeproj, select a team and device, check Background Modes → Location updates, then build. The setup script adds location descriptions and the background mode. Use a unique bundle ID if needed.
* Repeat the platform command after web or dependency changes. Native apps use the existing online Firebase login. Check any origin restrictions for the native WebView before distributing.

## Verification

Run `npm test` with Chrome installed. The test uses an isolated page with simulated locations, map tiles, account and native bridge. It checks distance, signal rejection, hidden-page behaviour, pause/resume, cleanup, saving and route history.

On each real phone test permission denial, a five-minute or longer locked-screen walk around several corners, and a pause during which the phone moves. Verify intermediate route points after unlocking, no line across the pause, accuracy and elapsed time, and that the location indicator ends at Finish. Test with battery saver on and off. Browser simulations cannot establish actual device background behaviour.

