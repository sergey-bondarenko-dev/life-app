# Life App

Personal, local-first PWA for training and music. Books, audiobooks and podcasts are planned modules. The app uses shared WPDS-inspired design tokens.

## Development
```powershell
npm ci
npm run dev
npm run test
npm run lint
npm run build
npm run test:e2e
npm run test:pwa
```
If Vite is already running on port 5173, reuse it for E2E: `$env:LIFE_APP_E2E_URL='http://127.0.0.1:5173/'; npm run test:e2e`.

## Modules
- Training: versioned JSON program import with exercise catalog, stable exercise identity, workout drafts, per-set reps/weight/RPE, rest, history and Markdown/CSV export.
- Music: choose a local directory, a collection of playlists including all music, scan audio metadata, swipeable mini/fullscreen player, user tags and mood, lyrics in plain text or LRC, and listening CSV. File input creates explicitly local copies when folder access is unsupported.
- No server-side personal data, no telemetry, no sync. Browser storage is tied to origin and device. Export backups. Training backup restore and advanced graphs are not implemented yet.

Training JSON format: docs/program-format.md. Shared architecture and styling: docs/architecture.md and docs/design-system.md. Music: docs/music.md. Generic examples in examples/. Personal workout programs, history, audio files, exports and credentials are excluded from Git.

## Deployment
Production: https://life-app-alpha-six.vercel.app

After Vercel CLI login and project link, `npm run deploy` builds locally and uploads only the static output (no library files or source uploads). Server fallback for /training and /music is configured. A freshly installed PWA works offline after the first successful load; actual OS-level folder permissions and media controls depend on the browser and need device verification.

`$env:LIFE_APP_PWA_URL='https://life-app-alpha-six.vercel.app/'; npm run test:pwa` checks installation eligibility and offline playback on the published site in an isolated profile.
