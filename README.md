# My Cashbook Pro CSC V113.1.0
Professional login refresh — Web, Android and Windows.

V113.1 redesigns only the login, signup and OTP password-reset screens. Existing authentication, data and print functions are retained. See V113.1-LOGIN-UPDATE.md.

Built on the delivered V112 source. Home shows Total Credit, Total Debit and Closing Balance for the selected accounting month, using existing confirmed Statement values. Pending entries are shown separately.

- CSC Desk: customer profile, explicit links to existing Work Tracker, cloud-saved Receipt and Udhaar records, scheduled appointments, per-day customer token numbering, manually managed scheme deadlines, job cost/collection tracking and reviewed WhatsApp messages. Does not create any accounting entries.
- Sync Center: check existing pending IDs in batches, retry new main entries with original ID, optional auto-retry of new intentionally offline-queued entries when app is open, online, authenticated and unlocked. Similar/closed-month entries are held for review; Udhaar remains confirmation-only. Old pending journal preserved.
- Performance: ordinary duplicated in-flight statement loads coalesced, stale login responses rejected, no new Desk read or financial polling on Home. CSC lists paginated to 40. Existing V96 list avoids creating missing sheets just for viewing.
- Security: invalidate other account sessions explicitly from Profile → Security; OTP-based password reset invalidates earlier sessions. Private per-account journal. No new sensitive Android permissions.
- V112 Smart Tools and prior receipts/statement print layouts, existing user workbooks, package IDs, and private Gmail helper retained. If upgrading from V113.0.0 with its backend already deployed, Code.gs is unchanged. Earlier versions still require the V113 backend update. Do not change the working Gmail script.
- Source ZIP, not compiled APK/EXE. See V113-UPDATE-GUIDE.md and V113-TEST-REPORT.md. Run npm test. Live Apps Script, actual device/installer build testing pending.
