# V113 update guide — My Cashbook Pro CSC
## Update
1. Back up your V112 source, existing main Apps Script Code.gs, Google Sheets, local pending entries and signing key. Start with a test account.
2. Replace ROOT Code.gs in the **existing main CSC Master Apps Script**, save and Deploy → Manage deployments → pencil → New version → Deploy. Keep same /exec URL and settings. Approve only trusted project permissions if requested.
3. Do NOT replace the working private Gmail importer, its appsscript.json, key, URL, senders or trigger. No new Gmail setup is required. Do not upload actual keys or other private data.
4. Extract ZIP and upload all files/folders to the existing GitHub repository preserving paths, especially index.html, main Code.gs, package.json, manifest.json, all tests, native/, scripts/, desktop/, .github/workflows/. Version expectations are updated together.
5. Use existing Actions test APK and Windows workflows. For signed updates use same original signing key and package identity. Do not uninstall, clear local storage or disable Play Protect to force install. Verify web deployment after refresh.
6. Home retains green Total Credit, red Total Debit and Closing Balance (selected month). Pending offline entries are separate from confirmed totals.

## CSC Desk
Open Home → CSC Desk. Create customer with name and optional 10-digit mobile; do not store Aadhaar/OTP/passwords or documents in notes. A phone is not automatic identity proof; shared number may be left blank on another profile. Edit/archive customer, don't delete old history. Records are scoped by the authenticated workbook in a hidden CSC_V113 tab created on first write. No new user sheet or migration on update; existing V96 work/receipt/Udhaar records unchanged.
- Open customer: use Find records to explicitly link existing Work Tracker, cloud-saved Receipt or Udhaar record by ID/date/name. Verify identity; no automatic merging on name or phone. Local-only receipts need existing receipt sync first. Source edits/deletes remain original workflow. Unlink removes relationship only; original remains intact. Up to 100 links per customer; lists 40/page, detail last 40 appointments/tokens, journal maximum 5,000 changes / 1,000 customer profiles.
- Appointment: choose date and time in IST. One active appointment per exact minute slot. Completed/cancelled free slot.
- Token: issue today's numbered token; update waiting/serving/completed/cancelled. Separate account/day sequence, numbers not reused. No physical token print.
- Scheme deadlines: enter and update dates manually; dashboard counts open items due or overdue. Not a live government scheme feed or automatic background reminder.
- Fee tracking: after linking Work, optionally record actual money collected, government paid and direct cost manually, and compare resulting cash margin. This is not profit/accounting recognition and posts nothing into Statement. Existing receipt and work flows untouched.
- WhatsApp: review message in prompt and open customer conversation by explicit confirmation, then manually send. Nothing is automatically messaged.

## Sync Center
When a new main entry is saved while offline, queue it locally and close form. Do not create a second copy. Home → Sync Center shows pending and offline queued.
- Check all IDs checks in batches without writing. Retry same ID confirms existing same row or attempts the original exact main transaction under lock. Similar payment requires manual verification and distinct confirmation. Old/closed accounting months with later carry-forward are not replayed automatically. Archived entries protected. Udhaar stays check-only because replay could overwrite edited or settled amounts. If still uncertain, verify Google Sheet before submitting another transaction.
- Optional auto-retry is OFF by default. Turn on explicitly per account/backend. Only NEW V113 main entries deliberately queued offline are considered. App must be open, visible, signed in, unlocked and online. No background service when app closed. Automatic duplicate guard or failed attempt moves to manual review; never auto-post possible duplicates. Pending local storage isn't cloud backup; do not clear browser/app data with pending entries. Existing cashbook history remains compatible.
- Old local journal and existing review functions remain; only remove local warnings after verified Sheet record.
- New statement refresh coalesces ordinary duplicate inflight requests; forced refresh after write still runs. Actual speed depends on workbook and network.

## Security and backup
Profile → Security → Check backend version and Sign out other sessions. This invalidates other cached session tokens for the same account; current token is reissued in cache. A request already in progress may finish; other devices may continue displaying previously cached offline data until next successful authentication check. Password recovery also invalidates earlier sessions after valid OTP. This is not remote wipe, active-device fingerprint tracking or staff permissions. Existing PIN/biometric unchanged. V112 optional owner-managed full workbook copy includes CSC journal. JSON snapshot includes CSC journal but is not automatic overwrite/restore. Never share customer data or keys publicly. Existing backups/Gmail setup remain unchanged.

## Test
Use a test account first; check both Home total cards vs Sheet, online and offline main entry (including reconnect, retry after lost response and possible duplicate), separate users, old statement printing/receipts 80/85mm/Half Page, token day sequence, appointment collision, deadline status, customer link/unlink, job fee not affecting Statement, security logout other client. Live storage, actual build, notification/OCR/printing hardware still need verification. Keep all earlier instructions in V112-UPDATE-GUIDE.md. Stock, staff permissions, full invoice system and language switch are future releases.
