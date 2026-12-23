# My Cashbook Pro V112 — Update guide

## Step 1 — Backup
- Keep your V111 ZIP, main Code.gs, user sheets, local data, and existing Android signing key safe.
- Use a test account and a separate test copy of your workbook for the first run. Do not clear app data, uninstall an existing app, or replace any existing Google Sheet simply to update.
- File is source ZIP, NOT a precompiled APK/EXE. Build with the existing GitHub workflows.

## Step 2 — REQUIRED: Update the main Apps Script Code.gs
1. Open your existing **My Cashbook Pro CSC Master** Apps Script (the backend that holds the registered-user and workbook mappings), NOT the private My Cashbook Bank Gmail Sync helper.
2. Replace the complete current Code.gs with ROOT Code.gs from this ZIP. Save.
3. Deploy → Manage deployments → edit the existing web app → New version → Deploy. Preserve old execution/access settings and existing /exec URL. If Google asks for additional authorization, review permissions and approve only for your trusted own project. No new master Google Sheet, login or user data migration is required.
4. Do not modify your existing private Gmail project, appsscript.json, sender list, BANK_SYNC_KEY, existing URL or 15-minute trigger. No Gmail redeployment needed. Do not publish any real key or private data on GitHub.

The authenticated V112 route creates a separate hidden Smart_V112 tab only when saving a Smart feature. Accounts_V111, bank sheet, monthly sheets and Udhaar schema are kept. Existing months acquire no new data field solely by opening the app. Account links and audit records are scoped to the authenticated workbook. Make backups before modifying any existing records.

## Step 3 — GitHub (same repository)
Extract ZIP and upload **all files/folders preserving paths** to the existing repo. Especially root Code.gs, index.html, manifest.json, package.json, verify.cjs, all test-v*.cjs, scripts/, native/, desktop/, .github/workflows/. bank-sync/ is the unchanged source reference; your working private project is not replaced. Do not upload extracted files from different directories at the root. Version expectations in historical test files are updated together to V112. Wait for Pages deployment; refresh browser.

Android: Actions → Build unstable/test APK → Run workflow. For upgrading a signed release use the same signing certificate and existing signed workflow/secrets. Do not disable Play Protect. If debug and existing release have different certificates, test on a separate device/profile or build with the original signing key. Android OCR raises minimum Android API to 23 (Android 6). Windows: run Build Windows and install the generated compatible artifact, keeping the same app data. Web, APK, EXE use the same updated backend.

## Step 4 — New Smart Tools
Open Home → Smart Tools. Less-used old features are in More Tools; Logout moved to Profile/Account. Existing Home shortcuts for Credit, Debit, Add Udhaar, statements, Bank Sync, Accounts and CSC receipts remain.

- Overview & budgets: choose month; create category budget using exact category name; personal/business grouping uses category prefixes Personal - / Business -. Older categories stay unclassified. This is cash flow, not profit. Search by description, category, date, type and amount.
- Accounts: first configure existing bank/cash register with opening balance/date; bank labels HDFC/SBI and only last four digits. On Smart Tools link a specific statement transaction to the correct account; the combined tracked amount includes the existing register and linked entries. This is not live bank balance. Avoid double-entering historical amounts as opening/movement and also linking them. Review stale links.
- Transfers: record movement via Accounts / Transfer. In Smart Tools explicitly match one or both **pending** bank alerts to an own-account transfer; date, amount, direction and bank/account suffix must match. Matched alerts appear ignored rather than creating income/expense. Do not match an already posted entry. Review carefully; no automatic undo. Existing read-only bank reconciliation uses CSV (export Excel as CSV first).
- Udhaar: choose pending party, enter due date or a payment smaller than remaining amount. Payment is recorded in statement as Udhaar Settlement, residual updated. Final amount uses old Settle. After partial payments, direct edit/delete of underlying Udhaar is guarded. Old rows without durable IDs are not eligible for partial until corrected via existing workflow. If a payment is not confirmed, retry using original details / pending payment action; do not create a second manual entry.
- Recurring rules: set category, date/day, direction, amount, payment mode. Due drafts appear for review; click Post only once checked. Month end is clamped for day 29–31. No unattended financial posting.
- Work: use existing CSC Work Tracker with contact, due/delivery, government and service fee, note, Delivered status; existing customer module remains. The fee totals are quoted amounts, not profit or confirmed payments.
- Day-End: enter opening cash and physical count, compare explicitly tagged [Cash] entries; reconcile other amounts yourself. No automatic balance adjustment. Monthly day/week and yearly cash-flow reports exclude opening balance from income.
- Bill/Voice: choose photo and tap Read bill photo on Android. Latin OCR locally extracts text; manually verify any suggested total. Android voice opens the device's speech service (may process audio online based on system settings). Web/Windows paste or type text or use keyboard microphone. Nothing posts until normal entry form is reviewed and saved. No bank passwords/OTP/full account number in description.
- Recycle Bin & audit: V112 normal statement deletes archive originals; restore only once with existing month recalculated. Edits archive old values. Entries linked to accounts must be unlinked first; system-managed settlements/receipts and bank rows handled separately. Cannot modify or restore month if later month exists (protect carried balances). Bulk clear disabled in the V112 UI. Legacy clients/manual edits in Sheets do not produce V112 audit history; update all clients. Journal/active-link/list limits are shown in the app; maintain backups.
- Reminders: save reminder/due date; Android schedule approximate local 9 AM IST notifications by explicit button/permission (only generic notification text), in-app reminder on Web/Windows. No exact alarm guarantee. WhatsApp sending remains explicit.
- Backup: export selected month + Udhaar/account/smart data JSON and store privately. Not a complete automatic restore of a live workbook. Existing backup/restore tools remain available subject to their original format. For full recovery ask owner to restore from a private workbook copy; never overwrite live data without verification.
- System status: read existing sync statuses and admin dashboard aggregate data. Not a cloud storage quota meter.

## Step 5 — Optional full weekly backup (one time, owner only)
1. In MAIN Apps Script (after code update), select function enableSmartAutoBackup → Run. Authorize only as the legitimate script owner. This creates a daily check trigger; opt-in mapped workbooks are copied about weekly.
2. In app Smart Tools → Backup & recovery → enable weekly backup for each consenting user. Use Back up whole workbook now to request a private copy. Files are named Cashbook Private Backup - USR-... under executing script owner's Google Drive. No automatic sharing, public links, deletion or overwrite. Trigger checks a maximum of three due workbooks/day; Google quotas may delay/fail attempts. Copies consume Drive storage; owner manages retention and recovery. Do not enable if unwilling to store private workbook copies. Never share these copies publicly.
3. To stop automatic backup, disable in each account or run disableSmartAutoBackup as owner. Prior copies are not removed. Leave private Gmail trigger unchanged.

## Step 6 — Test after update
- Verify live data, old statements, previous data and user separation. Begin with test data. Confirm V112 version and current period.
- Try one credit/debit, one matching bank alert, transfer between two test accounts, retry network response, partial Udhaar and final settle, edit/delete/restore, budget, draft, report, and backup. Verify Sheet manually. Confirm same existing receipt print at 80/85mm and Half Page and statement print.
- Check Gmail trigger and real HDFC/SBI format independently. Android SMS share/copy-paste, not background inbox reading. Do not disable Play Protect.
- Verify one OCR bill, voice draft, notification permission/timing and real Android/Windows build artifact. All native and live checks are pending.
- Contact support with screenshot of any error; hide keys, account numbers, customer details and email body. Never create another payment if the first is unconfirmed.
