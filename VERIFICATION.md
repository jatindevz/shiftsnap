# ShiftSnap 1.0 verification

These are development checks with sample data. The Android checks used an isolated Android 15 (API 35) x86-64 emulator. Release builds include x86-64 and ARM64. The local signing key is for testing.

| Area | What was checked |
| --- | --- |
| Native import | With Wi-Fi and mobile data off, selected the sample PDF, Excel workbook and PNG from Downloads. The review showed Asha's overnight shift from 22:00 to 06:00. The workbook's blank second day remained in place. |
| Persistence | Confirmed seven changes from the PNG. Force-stopped and reopened the app, verified the saved week, then undid the import as a group. |
| Reminders | Accepted Android notification permission on the disposable emulator. Confirmed upcoming reminders in the app and pending wakeup entries in Android's alarm service. Disabling reminders removed those entries. |
| Calendar and pay | Entered a 31-day example in the browser. It produced 22 shifts, 176 regular hours and the expected ₹35,800 gross. The example and rates are in README.md. |
| Validation | Checked invalid times, cab conflicts, midnight changes, shift overlap, year boundaries, long overtime, gaps, unknown codes and malformed restores. |
| File exchange | Downloaded and restored a personal JSON backup. Shared a separate availability file and compared free time. |
| Local Docker | Verified login, private backup access, recipient read-only access, blocked anonymous access and revocation. Used separate browser sessions for the two partners. |
| Tooling | TypeScript checking, 15 unit tests, 21 Expo Doctor checks, production web export, iOS JavaScript export, Android release lint, APK signature verification and ZIP alignment. |

## Scope

Native import, persistence and notification checks were run in stages on this app during development. The reference images are simple, upright grids. Always review real rosters, especially photos, dates, codes and gaps. The checks confirm that notifications were scheduled. Delivery time depends on OS power and notification settings.

Physical Android hardware, a live camera capture, a native iOS build and external calendar apps were outside the available test environment. Docker transfers were exercised from local browser clients. Production signing and store submission are separate steps.

See README.md for the commands and requirements to repeat the checks.
