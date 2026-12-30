# Folio for Android

The files the website serves, in an app of their own ([Capacitor](https://capacitorjs.com)). Nothing in the folders above is
changed for it.

| File | What it does |
| --- | --- |
| `web.mjs` | Puts the website's files together with `phone.js` in `www` |
| `phone.js` | Books from other apps (opened, shared, dragged in), folders, saving, the back button, full screen, word of new versions |
| `android/…/FolioPlugin.java` | The Android half of that |
| `old.html` | Shown where Android's WebView is too old (before 111) |

## Working on it

Needs Node 22 or later, Java 21 and the Android SDK.

```bash
npm ci
npm run apk     # android/app/build/outputs/apk/release/app-release.apk
```

Without the release key, the app is signed with your computer's test key. Android won't install it over a released one.

## The release key

Android only installs an update that is signed with the same key as the app that is there. **If the key or its password is lost,
nobody can update any more:** they have to remove the app, and their library with it. Keep a copy of both away from this
computer, and never commit them.

It is made once, by the maintainer. It asks for a password:

```bash
sh mobile/make-key.sh
```

## Never change

The app id (`io.github.ailuckly.folio`), the address the page runs under (`https://localhost`) and the key: libraries and updates
hang on them.
