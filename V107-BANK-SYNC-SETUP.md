# My Cashbook Pro CSC V107 — Bank Sync setup (Hindi / English)

## IMPORTANT — पहले V106 का backup
- ZIP extract करें. पुराने GitHub repository पर files उनके original paths पर replace करें. New main Code.gs requires redeployment. अपना पुराना Google Sheet, account mapping, Apps Script project and deployment URL नहीं बदलना है.
- Google Sheet का backup, पुराना Code.gs, existing APK signing key और repository source सुरक्षित रखें. APK uninstall / clear storage न करें.
- V107 adds new account-specific sheet `Bank_Sync_V107` automatically on first valid import. No migration or overwrite of previous sheets. Main Statement uses the existing CB Sync ID in column I.
- Existing Apps Script deployment should continue to execute as its existing owner. The new shared backend never calls Gmail and does not need Gmail read permission.

## Step 1: main Apps Script Code.gs update — REQUIRED
1. अपने पहले से चल रहे Apps Script project में जाएँ. Existing Code.gs का अलग backup रखें.
2. ZIP का root `Code.gs` पूरा copy करके main existing Code.gs में replace करें. Save.
3. Deploy → Manage deployments → active Web app → Edit (pencil) → Version: New version → Deploy. अपने पुराने execute-as / access settings और /exec URL को बनाए रखें. New deployment URL बनाने की जरूरत नहीं.
4. Existing account से app में sign in करें. Home → Bank Sync खोलें → Refresh inbox. Pending 0 / History 0 initially expected. अगर Unknown action मिले तो old backend deployment अभी चल रहा है.
5. `bank-sync/GmailBankSync.gs` को इस main project में बिल्कुल न जोड़ें. उसका काम अलग है.

## Step 2: upload website / APK / EXE
Upload the extracted files (not the ZIP) to the existing repository, preserving folders, including hidden .github/workflows, native, scripts, desktop and all tests.
- Website: existing GitHub Pages deploy, refresh to V107.
- Android: Actions → Build installable test APK → Run workflow → latest green run → Artifacts → MyCashbook-Pro-V107-Test-APK. Extract APK. Test APK is not a production signing certificate.
- Signed: Actions → Build signed release APK → Run workflow. Use original signing key and same secrets (ANDROID_KEYSTORE_BASE64, ANDROID_STORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD). Do not create a replacement key for an existing signed installation.
- Windows: Actions → Build Windows installer → Run workflow → latest green run → artifact My-Cashbook-Pro-V107-Windows-Setup; extract setup EXE. Google Pages and APK/EXE all use the same per-user ledger endpoint.

## Step 3: Android SMS (no Gmail needed)
1. V107 APK open → sign in/unlock → Home → Bank Sync → Android SMS connection.
2. अपना actual bank message खोलकर sender ID देखें (example only: XX-EXBANK-S). Enter one line per sender: `ACTUAL-SENDER=YOURBANK`. Use exact sender as shown, not the bank's name alone. EXBANK is only a fictional label. For different sender IDs of the same bank give the SAME bank label, e.g. SBI.
3. Save SMS settings → Allow SMS → grant permission if Android offers it.
4. Choose 1 / 7 / 30 days → Scan SMS now → confirm. Only exact allowed sender IDs are queried. Native scanner returns normalized transaction data, never raw message text.
5. To import new alerts automatically while the app is open and unlocked, tick automatic scan, then Save SMS settings. Scans are attempted about every 2 minutes (1-day window), when app is foreground and network available. No scan when app is closed/logged out/locked. Android installation can restrict access; if denied use Gmail or Paste alert manually. No guarantee on every device.
6. Disable by unticking; Android Settings → Apps → My Cashbook Pro → Permissions → SMS → Don't allow if desired.
7. Up to 300 matching SMS per scan. If capped, choose shorter date range. Unsupported or ambiguous formats are skipped. Keep old SMS for manual reference. Bank labels and sender choices are saved per Cashbook account on the device.

## Step 4: Gmail auto import — separate personal private project, one per user
**This is a personal pilot setup, not a centrally hosted Google OAuth app. Never add your Gmail password/key to public GitHub, never give it to another user and never run the private importer in the shared main project. Each user must authorize their own private project.**

A. In My Cashbook Pro, sign in to the account you want to receive alerts. Home → Bank Sync → Gmail connection → Create / rotate private key. Copy displayed key immediately (prefix v107.USR-...). This key can only queue Gmail alerts into the chosen account; it cannot read or approve the ledger. Rotating/revoking invalidates earlier keys.
B. Sign in to your own Gmail account, then open https://script.google.com/home/projects/create to create a **new, standalone** personal Apps Script project named "My Cashbook Bank Gmail Sync". (Not the existing web app project.) No deployment is needed.
C. Replace its default Code.gs with `bank-sync/GmailBankSync.gs` from ZIP. Save.
D. Project Settings (gear) → Show "appsscript.json" manifest file in editor. Open appsscript.json and replace with `bank-sync/appsscript.json` from ZIP. Save. This requests Gmail read-only, UrlFetch and trigger scopes. If Gmail advanced service is not visible, Editor → Services + → Gmail API v1 → Add. If using a standard Cloud project, enable Gmail API in that project as well.
E. Project Settings → Script Properties → Add script property. Add these exact names:
   - BANK_SYNC_URL : your existing main Apps Script web app /exec URL from the working Cashbook app.
   - BANK_SYNC_KEY : the private key from Step A.
   - BANK_SYNC_SENDERS : JSON object of exact lowercase bank sender email → uppercase bank label. Example with fictional sender: {"alerts@example.invalid":"EXBANK"}. Replace with the ACTUAL From email visible in your bank alert and the SAME bank label used for SMS. Multiple banks: {"alerts1@example.invalid":"BANK1","alerts2@example.invalid":"BANK2"}. Do not use example addresses in production.
   - BANK_SYNC_LOOKBACK_DAYS : 7 (or an integer 1–30; optional).
F. Editor function selector → `enableBankGmail` → Run. Google permissions prompt: review the scopes and authorize ONLY your own private project if you trust the copied code. Do not bypass unexpected security warnings or untrusted apps. If Google blocks authorization, check test/verification requirements. Successful initial sync then installs time-driven trigger every 15 minutes.
G. View Executions in the private project. Only counts are logged. Bank Sync → Refresh inbox any platform. No Gmail password, raw message, full account number, or Gmail access token is sent to the shared backend. The importer transmits transaction direction, amount, bank label, alert date, masked last four digits, reference, and opaque source ID; server hashes reference/source IDs and stores only reference suffix and normalized financial metadata. This data is private but still sensitive. Keep access to the account spreadsheet restricted.
H. Manually run `syncBankGmail` for an immediate check. Automatic schedule is approximate; Apps Script quotas/network delays may apply. Plain text preferred; common HTML emails are converted locally to text without rendering or downloading external resources. Complex layouts and uncertain alerts may be skipped. Search limited to allowlisted senders, no spam/trash, up to 1,000 emails per run. Scan looks back up to configured days and overlaps 1 day; failures do not advance cursor. To rescan lookback, run `resetBankGmailCursor` then `syncBankGmail`.
I. To stop: in app Gmail connection → Disconnect Gmail (revokes key); then private script function `disableBankGmail` → Run (removes its trigger). Revoke project Gmail permission from your Google Account security settings if no longer needed. No existing ledger entries are deleted.
J. For public multi-user distribution, a centrally managed Gmail integration may require Google OAuth restricted-scope verification and a security assessment if restricted data is processed or transmitted. This private setup is for testing your own account; don't advertise universal authorization/Play Store eligibility.

## Step 5: Pending review → Main Statement
- Review Mode is default. In Bank Sync review the alert date (received date, not guaranteed transaction date), amount/type, bank, masked account and reference suffix. Change posting date/category as appropriate. Confirm actual transaction is completed; check your existing manual entries, transfers between your own accounts, refunds and reversals. Bank alert detection is not a bank statement or proof of settlement.
- Post entry → Main Statement / Google Sheet. Ignore records kept in history to prevent reimport. You can edit actual ledger entries using existing forms. Posting historical transaction into a month with later-month sheets is blocked, to avoid silently changing carried-forward opening balance. Reconcile those manually first.
- Exact SMS/Gmail matches merge by bank, direction, amount, reference hash, date within one day and compatible account suffix. If both have same date and matching masked account, a two-source match can qualify for optional automatic posting.
- Missing/conflicting refs or similar amounts may require manual review; same amount/date alone is NOT conclusive duplicate proof. Existing ledger is checked for amount/direction near the posting date. Possible duplicate requires extra confirmation; do not confirm if already posted. Cross-source alerts with different bank labels or reference formats may remain separate. Never count both.
- If confident after testing, enable "Auto-add matched SMS + Gmail alerts while app is open". This is separate from SMS scan automation and OFF by default. Auto-add runs only while authenticated/unlocked/foreground, current month, both sources matching, same account suffix/reference, no nearby possible duplicate. It won't auto-post uncertain or one-source alerts. Gmail scanning itself runs with its private trigger while app closed, but posting is not server-background automatic. If an internal transfer is not detected by the similarity check it may still be queued/posted; check before enabling automatic posting. Disable at any time by unticking.
- Summary pending/history count, source, posted date, last successful import and 40-alert page; filters apply to the current page. Use regular Main Statement for actual accounts.
- If Android permission or Gmail authorization is unavailable, use Paste alert manually with actual bank label and alert date; source text is parsed locally and not stored or sent. Unsupported alert → normal Credit/Debit entry.

## Official references
- Android READ_SMS restricted permission: https://developer.android.com/reference/android/Manifest.permission#READ_SMS
- Google Play SMS policy: https://support.google.com/googleplay/android-developer/answer/10208820
- Gmail API scopes: https://developers.google.com/workspace/gmail/api/auth/scopes
- Apps Script advanced Gmail service: https://developers.google.com/apps-script/advanced/gmail
- Apps Script OAuth scopes: https://developers.google.com/apps-script/concepts/scopes
