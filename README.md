# ShiftSnap

An offline shift planner built with React Native, Expo SDK 57 and TypeScript. The Android APK runs independently of Metro, Expo Go and Docker. No account is required to import a roster or schedule reminders.

![ShiftSnap home, calendar and earnings with sample data](artifacts/ShiftSnap-preview.png)

[Try the web demo](https://jatinpatilrl.vercel.app/shiftsnap-app/) · [View the project showcase](https://jatinpatilrl.vercel.app/projects/shiftsnap)

Choose **Try a sample roster**, select a name, review the shifts and save the week. The demo keeps changes in the current browser tab. Android adds on-device screenshot and PDF reading, camera capture and scheduled reminders.

## First run

1. Follow [Development](#development) to build `artifacts/ShiftSnap.apk` and install it on a 64-bit Android device or emulator running Android 7 or later. This local test build uses the Expo Android template's debug signing key. Use your own signing credentials before store distribution.
2. Go to **More → Shift templates** and match your workplace codes and hours. Set your name, travel time, preparation time and optional cab reminder in **More → Your profile**.
3. Choose **Try a sample roster** or tap the center scan button. Select the right row and first date. Tap individual cells to correct them or skip an entry. Confirm only after comparing against the original.
4. Tap a date to add or edit a shift. Enter local times using a 24-hour clock. An end time earlier than the start means the following day. A booked pickup can be on the day before the shift. Only the plan changes here. Contact your transport provider separately to change a booking.
5. Turn on reminders using the bell. This queues the next 60 local notifications and refreshes them on launch, foreground and save. Phone power settings, focus modes and permission settings can delay delivery. Use a dedicated wake-up alarm when needed.
6. **More → Change history** shows the last 100 edit groups. Undo is available when the affected entries still match the saved revision.

## Roster formats

- Native screenshot, camera and PDF reading uses bundled ML Kit on Android and Vision on iOS. Use clear, upright images of a grid, with consecutive date headings across the top and one person per row. Include the header in a crop. Multi-page PDFs are reviewed one page at a time.
- CSV, TSV, pasted tables and XLSX use the same review step. XLSX reads the first worksheet. Prefer plain shift codes. Export formulas, merged layouts or legacy XLS files to a simple CSV first.
- Accepted headings include ISO dates, day/month dates, day numbers and consecutive English weekdays. Check the first date when the month or year is missing. A plain row of space-separated codes starts on the current day. The original roster does not stay in app records.
- Recognized cells include configured codes, off-day aliases and explicit ranges like `08:30-17:00`. Empty cells leave existing dates unchanged. Unknown codes require correction or an explicit skip. You can also save a new template and reload the document.
- Sample inputs are in [samples](samples). The sample Excel file contains an intentional gap. Do not import the sample into a real calendar unless you intend to save test entries.
- The calendar accepts one entry per start date. Add to device calendar opens the OS form for a single event. External events and original documents do not update automatically.
- Schedule times follow the device's local time zone. Pay uses nominal scheduled hours plus separately entered overtime and configured allowances. Monthly and hourly rates add together. Set one to zero if only the other applies. The estimate is in whole rupees and does not model payroll taxes.

## Offline files and partner schedules

**More → Backup & restore** exports a plain JSON snapshot including pay, notes and history. Store it privately. Restore replaces local records only after confirmation and leaves reminders disabled. There is no remote recovery without an explicit backup.

**More → Time together** exports a separate file containing the profile name and working hours for the selected month plus the previous day. Share it through the system share menu. The recipient can import the file to compare availability. Pay, notes, cab bookings and history stay out of this file. Shared windows are at least an hour long between 06:00 and 22:00, on dates present in both rosters. Send a new file when either schedule changes.

## Sample month

In the import screen, paste the following codes and choose 2027-01-01 as the first date to reproduce the sample calendar above. With a ₹32,000 monthly base, ₹450 per night and ₹500 per weekend shift, the 22 shifts add up to 176 hours and ₹35,800 estimated gross. This example uses fictional rates.

~~~text
M M OFF D D E E N OFF OFF N N OFF M M E OFF M D OFF E E N OFF OFF M M D D OFF E
~~~

## Project structure

| Path | Responsibility |
| --- | --- |
| `App.tsx` and `src/ui/` | Navigation, reusable controls, screens and the illustrated commute view |
| `src/model.ts` and `src/import.ts` | Roster parsing, scheduling rules, pay calculations and availability |
| `src/store.ts` | State, validated saves, revision history and notification updates |
| `src/device.ts`, `src/device.web.ts` and `src/files.ts` | Platform storage, file access, calendar and reminders |
| `modules/roster-reader/` | Native Android and iOS text recognition |
| `supabase/migrations/` | Optional local database tables and access policies |
| `tests/`, `samples/` and `scripts/` | Verification, fixtures and build helpers |

## Development

Use Node 24, npm, JDK 17 and an Android SDK with API 36, CMake 3.22.1 and NDK 27.1.12297006. The native project is generated from app.json, scripts/localhost.cjs and modules/roster-reader. Do not put persistent edits in the generated android or ios folders.

~~~sh
nvm use
npm ci
npm run android
npm run apk
~~~

The APK script builds arm64-v8a and x86_64 together. Run `npx expo prebuild --platform android --no-install` when native plugin configuration changes. Use `npm run ios` on macOS with Xcode. The custom reader requires a native build. For a web preview run `npm run web`. Web uses browser storage, manual and spreadsheet import and calendar file downloads. Camera OCR, PDF recognition and scheduled notifications require the native app.

Run `npm run build:portfolio` to create the browser demo in `web-build/` for hosting at `/shiftsnap-app/`. The export disables local Docker sync and ignores the local environment file. Copy its contents into the portfolio's `public/shiftsnap-app/` when updating the embedded app.

## Optional local Docker service

The server uses local Supabase Auth and Postgres. There is no hosted project. File exchange works without any server. Keep the local development stack on a trusted computer with loopback bindings. Its development credentials are unsuitable for public deployments.

~~~sh
npm run db:start
adb reverse tcp:56721 tcp:56721
~~~

Use the Supabase CLI with Docker. The startup script creates a private bridge, runs the migration, and writes the local public client key into `.env.local`. Run it before bundling if building a new APK with this option. Only a publishable client credential belongs in the Expo environment. The app connects to 127.0.0.1 on port 56721. For a USB-connected Android phone, enable debugging and run adb reverse again after reconnecting. A web client running on the same computer can use loopback directly.

Open **Backup & restore → Local Docker sync** to create a local account or sign in. Transfer a single personal snapshot manually in either direction. In **Time together**, copy your ID, exchange it privately with your partner, then send or refresh a month. One recipient can read the last month you sent. Stop sharing removes the server copy, but cannot recall a downloaded file. Auth sessions are held in memory only. The server is not contacted on offline data edits.

To stop just this project's server while retaining its volumes, run `supabase stop --project-id shiftsnaplocal`.

## Verification

~~~sh
npm run typecheck
npm test
npx expo-doctor
npm audit
npm run test:local
npm run build:web
python3 -m http.server 18746 --directory dist --bind 127.0.0.1
~~~

In a separate terminal run `npm run test:ui` and `npm run test:validation` with a Playwright Chromium installation, or set BROWSER_BIN to your Chromium-compatible binary. Set `TEST_DOCKER=1` for the optional server tests in the validation suite. With Docker running, use `npm run test:partners` to exercise sharing and revocation between two isolated browser clients. The local database suite creates two disposable local test identities and verifies access boundaries. It requires the Docker services. To run the native smoke test, start an empty Pixel 7 emulator in portrait with API 35 on port 5580, then run `npm run test:android`. It uses only a disposable emulator and the sample files. It tests PDF, Excel and image import, SQLite persistence, undo and registering local notifications. System document picker layouts vary by image. Run `node tests/preview.mjs` against the web preview to regenerate the sample screenshot.


To view the checks completed during development, see [VERIFICATION.md](VERIFICATION.md).
