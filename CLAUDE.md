# AYYEL (أيّل) — notes for Claude Code

AYYEL is a personal tasks + notes app (a PWA) by Peter. It was first called **MyDay**, so many storage keys still start with `myday-`. **Do not rename those keys**: renaming them would wipe the data on people's phones.

The owner writes in Egyptian Arabic. Answer him in Egyptian Arabic, with short, numbered steps when he has to click something.

## Where it runs

| What | Where |
|---|---|
| Main link (use this one) | https://ayyel-roan.vercel.app |
| Old link (still works, same code) | https://peternkelinie-design.github.io/AYYEL/ |
| Code | GitHub `peternkelinie-design/AYYEL`, branch `main` |
| Hosting | Vercel project `ayyel` (team "Peter Ideas"), preset **Other**, no build step |
| Backend | Supabase project **AYYEL** (organization "Peter Ideas"), region West EU (Ireland) |

**Every push to `main` goes live right away** on both links, for every user. Show the owner what changed and get his OK before pushing.

## Files

There is no build step and no framework. These are plain files, served as they are:

- `index.html`: all the markup, plus the SVG icon sprite (`<symbol id="i-…">`).
- `style.css`: all the styles. Colors are CSS variables at the top (`--forest`, `--sage`, `--bronze`, `--surface-2`…). Dark mode is `:root[data-theme="dark"]`.
- `script.js`: the whole app. It is split into numbered sections (`// ---------- 6. Drawing the page ----------`, etc.). `renderTasks()` redraws everything, and `showView(view)` switches pages.
- `sync.js`: accounts + sync with Supabase. It loads **after** `script.js` and wraps `saveTasks`, `saveNotes` and `saveChecklist`.
- `supabase.js`: the Supabase JS library (UMD, v2), **bundled on purpose** so the app opens offline. Don't swap it for a CDN link.
- `sw.js`: the service worker (offline cache + server-sent reminders).
- `manifest.webmanifest`, icons: PWA install.
- `supabase/`: SQL and the Edge Function. These are for Supabase, not for the app (see below).

Scripts load in this order with `defer`: `script.js` → `supabase.js` → `sync.js`. `script.js` declares the globals with `let` (`tasks`, `notes`, `checklist`, `profile`, `currentView`…). `sync.js` reads and reassigns them.

## Rules when changing the app

1. **Bump `CACHE_NAME` in `sw.js`** (`ayyel-v28` → `ayyel-v29`…) on every release. Without that, phones keep showing the old version.
2. Any **new file** the app needs must be added to `APP_FILES` in `sw.js`, so it works offline.
3. The app is **local-first**: it always saves to `localStorage` / IndexedDB first, and the sync happens in the background. It must keep working with no internet.
4. UI text: the page labels are English (Today, All Tasks, Notes, Day Checklist…). The menu/account/toasts are Arabic. User text uses `dir="auto"`.
5. Never put secrets in the code. Only the Supabase URL and the **publishable** key are in `sync.js`, and they are meant to be public. The service role key, the database password and `VAPID_PRIVATE_KEY` must never be in the repo or in a chat.
6. Test in a browser before pushing: no console errors, on phone width (~390px) and desktop.

## Data on the device

| Key | What |
|---|---|
| `myday-tasks` | tasks array |
| `myday-notes` | notes array (note HTML refers to images by `data-img` id) |
| IndexedDB `ayyel-note-images` | note pictures (data URLs) by id |
| `ayyel-checklist` | Day Checklist items `{id, date: "YYYY-MM-DD", text, done}` |
| `myday-profile` | `{name, goal}` |
| `ayyel-sync` | sync bookkeeping (per-item fingerprints, last pull time, uploaded images) for the signed-in account |
| `myday-push`, `myday-push-user`, `myday-vapid` | server reminders on this device |
| `myday-theme`, `myday-view`, `myday-calmode`, `myday-sound`, `myday-ascent`, `myday-message` | settings |

## Accounts + sync (`sync.js`)

- Sign in / create an account with email + password from **ملفي الشخصي ← حسابي**. "Confirm email" is **off** in Supabase, because the built-in mailer only sends to team members. There is no "forgot password" yet (it needs a custom SMTP, e.g. Resend).
- Tables `tasks`, `notes`, `checklist` all have the same shape: `(user_id, id text)` primary key, `data jsonb` = the whole item as the app stores it, `deleted` (tombstone), `updated_at` (set by a trigger).
- How the sync works: it pulls rows with `updated_at >` the last pull (minus 5 s), then applies them to the **live** arrays, then upserts the items whose fingerprint changed and sends tombstones for deleted ones. If the same item changed on this device too, this device wins.
- It syncs after every save (1.5 s debounce), on sign-in, when the app comes back online or into view, and every 60 s.
- The checklist is synced in its own `try`, so a missing table doesn't break the rest.
- Note pictures go to the private Storage bucket `note-images`, at `<user_id>/<image id>.jpg`.
- The profile (name + goal) is kept in the account's `user_metadata`.
- The first sign-in uploads everything already on the device. Sign-out uploads the last changes, clears this device's reminders, and then clears tasks/notes/checklist/profile **from this device only**.
- **To add another synced list:** add a table like `supabase/4-day-checklist.sql`, then add it to `emptyState`/`loadState`, `live()`, the save wrappers, `syncNow()` and `clearThisDevice()` in `sync.js`.

## Reminders when the app is closed (Web Push)

- Section 12b of `script.js`: the bell button asks permission, subscribes, and saves the subscription (table `push_subscriptions`). It sends the upcoming dated+timed tasks with RPC `sync_reminders` (table `reminders`). It **requires the user to be signed in** and uses `window.ayyelSession()` from `sync.js` (there are no anonymous accounts).
- Edge Function `send-reminders` (`supabase/functions/send-reminders/index.ts`): `GET` returns the VAPID public key; `POST` sends the due reminders. **Verify JWT is OFF** for it. Its secrets are `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (Edge Functions → Secrets). `APP_URL` is the Vercel link.
- `pg_cron` job `ayyel-send-reminders` calls the function every minute (`supabase/3-reminders-schedule.sql`).
- `sw.js` shows the push and opens the app on click. On iPhone, this only works when the app is added to the Home Screen.

## `supabase/` folder (already applied, in this order)

1. `1-accounts-and-sync.sql`: profiles, tasks, notes, RLS, the `note-images` bucket
2. `2-reminders-setup.sql`: push_subscriptions, reminders, `sync_reminders`
3. `3-reminders-schedule.sql`: the every-minute cron job
4. `4-day-checklist.sql`: the checklist table
- `functions/send-reminders/index.ts`: deployed through the dashboard editor
- `make-vapid-keys.html`: makes a new VAPID key pair in the browser (keys already set; only use it to rotate them)

The owner runs SQL himself in Supabase → SQL Editor. Write SQL so it is safe to run twice (`if not exists`, `drop policy if exists`).

## Supabase free plan

If nobody opens the app for a week, Supabase pauses the project. To bring it back: dashboard → **Restore** (no data is lost).
