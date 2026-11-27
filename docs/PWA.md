# PWA

Manifest has Thai labels, standalone display, scope/start URL, theme/background colors, custom 192/512 PNGs, maskable icon, apple touch icon and multipart image share target. Icons are generated from a repository-native wallet/heart SVG by `scripts/icons.mjs`.

`public/sw.js` caches public offline shell/icons and immutable Next static assets. Navigations use network; failed navigation falls back to a generic offline page. No authenticated HTML/API/evidence cache. New waiting worker requires a user update click; save work first.

On Android/desktop the install button appears only when beforeinstallprompt is available. iOS shows Safari Add to Home Screen instructions; there is no fake native install prompt. Push on iOS requires supported OS/browser and a Home Screen web app (verify on current devices). Browsers may delay/deny install prompts or notification permission.

Drafts use Dexie IndexedDB and user ID. Saving while offline retains payload and UUID idempotency key; reconnect does not automatically post. Open the drafts dialog and explicitly send each draft. Current offline drafts do not retain attachments: remove the file before saving the draft and attach it after reconnecting. Logout/account switch clears local private draft data.

Native Web Share Target POST is intercepted by the active worker. It fetches authenticated identity before storing images in an account-bound IndexedDB inbox, then opens the editable transaction form. Requires network for that identity check and an active worker. Unsupported/no-worker path explains Gallery upload as fallback; it does not pretend to have received the file. Shared images are never uploaded until confirmation.

Known limits: lost connectivity before opening an authenticated page provides only the public offline shell, not a full offline finance dashboard. Push support, closed-app delivery, installability and share behavior must be verified on physical devices. Incognito/private modes or storage eviction may discard drafts. Push timing is not guaranteed by browsers/OS.
