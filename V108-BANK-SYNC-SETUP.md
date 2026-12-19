# My Cashbook Pro CSC V108.0.0 — Bank Sync privacy update

## क्या बदला है
- Android SMS inbox scanner and its permission retired. No notification-reading or accessibility workaround.
- Bank Sync: scheduled Gmail import after private-project setup, and local parsing of a manually pasted SMS. Review every entry before posting. V107 two-source auto-posting UI is retired.
- Existing ledger, account isolation, credit/debit, Udhaar, CSC receipts, work tracker, desktop, exports and other features are retained.
- APK builds now check the final packaged manifest for unexpected SMS, call-log, notification-listener and accessibility permissions/services. This is not a guarantee of Play Protect acceptance.
- Back up the Google Sheet, old source and signing key before updating. Never uninstall the old app or clear its storage just to resolve an installation warning. Keep Play Protect enabled.

## 1. GitHub update (same repository)
Extract the ZIP (not upload ZIP itself). Replace existing files in their original paths. The full source includes .github/workflows (hidden directory), assets, bank-sync, desktop, native and scripts. Do not flatten directories. If V107 is already correctly uploaded, only the following files changed/are new:
- Root: index.html, manifest.json, package.json, README.md, verify.cjs, test-v104.cjs, test-v106.cjs, test-v107.cjs, test-v108.cjs, V108-BANK-SYNC-SETUP.md, V108-TEST-REPORT.md.
- .github/workflows/: build-test-apk.yml, build-signed-apk.yml, build-windows.yml.
- scripts/: native.cjs, check-apk-permissions.sh.
- native/: BankSms.java (inert replacement for the old scanner; not compiled or installed).
- desktop/src-tauri/: Cargo.toml, tauri.conf.json.

The unchanged bank-sync folder contains GmailBankSync.gs, appsscript.json, parser.js. Keep all three in that folder, not in repository root.
Root Code.gs is also unchanged. Do not replace your live script or redeploy if V107 is already deployed and Bank Sync works. If you still run a pre-V107 server, back up and update the existing main Code.gs using the included root Code.gs, then Deploy → Manage deployments → edit the existing active web app → New version → Deploy, preserving the existing /exec URL and access settings. Never add GmailBankSync.gs to that shared backend. No new Google Sheet or data migration necessary.

## 2. APK / EXE
1. GitHub repository → Actions → Build installable test APK → Run workflow (main branch).
2. Wait for green success, including Verify APK permissions. Open the completed run → Artifacts → MyCashbook-Pro-V108-Test-APK.
3. Extract the artifact ZIP and install app-debug.apk. Keep Play Protect enabled. If the app is still blocked, stop and share the exact warning/build details. Debug APKs signed on different runners may have different certificates, so a previous build may not accept the update. Do not uninstall solely to force an update.
4. For production use the existing signing certificate: Build signed release APK → Run workflow. Existing four repository secrets ANDROID_KEYSTORE_BASE64, ANDROID_STORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD are still required. Do not commit a keystore or passwords. A release with a new key cannot update an old differently signed app.
5. Windows: Build Windows installer → Run workflow → Artifacts → My-Cashbook-Pro-V108-Windows-Setup.
6. Verify V108.0.0 in the app and test using a non-production ledger first.

## 3. SMS manual import
Home → Bank Sync → Paste bank alert manually. Copy a completed debit/credit message from the bank SMS in your messaging app; paste it in Cashbook. Enter the bank label (use the same label as Gmail) and alert date. Import and review. The parser works locally; the raw text is not saved or sent to the backend. Never paste OTPs, passwords, PINs or card details. Ambiguous alerts should be entered through the normal Credit/Debit form.

## 4. Gmail auto import (already configured? nothing to redo)
If V107 Gmail setup already works, keep the same key, private script and 15-minute trigger. Do not rotate the key unnecessarily.
For first-time setup:

**This is a personal pilot setup, not a centrally hosted Google OAuth app. Never add your Gmail password/key to public GitHub, never give it to another user and never run the private importer in the shared main project. Each user must authorize their own private project.**

A. In My Cashbook Pro, sign in to the account you want to receive alerts. Home → Bank Sync → Gmail connection → Create / rotate private key. Copy displayed key immediately (prefix v107.USR-...). This key can only queue Gmail alerts into the chosen account; it cannot read or approve the ledger. Rotating/revoking invalidates earlier keys.
B. Sign in to your own Gmail account, then open https://script.google.com/home/projects/create to create a **new, standalone** personal Apps Script project named "My Cashbook Bank Gmail Sync". (Not the existing web app project.) No deployment is needed.
C. Replace its default Code.gs with `bank-sync/GmailBankSync.gs` from ZIP. Save.
D. Project Settings (gear) → Show "appsscript.json" manifest file in editor. Open appsscript.json and replace with `bank-sync/appsscript.json` from ZIP. Save. This requests Gmail read-only, UrlFetch and trigger scopes. If Gmail advanced service is not visible, Editor → Services + → Gmail API v1 → Add. If using a standard Cloud project, enable Gmail API in that project as well.
E. Project Settings → Script Properties → Add script property. Add these exact names:
   - BANK_SYNC_URL : your existing main Apps Script web app /exec URL from the working Cashbook app.
   - BANK_SYNC_KEY : the private key from Step A.
   - BANK_SYNC_SENDERS : JSON object of exact lowercase bank sender email → uppercase bank label. Example with fictional sender: {"alerts@example.invalid":"EXBANK"}. Replace with the ACTUAL From email visible in your bank alert and the SAME bank label used for manually pasted alerts. Multiple banks: {"alerts1@example.invalid":"BANK1","alerts2@example.invalid":"BANK2"}. Do not use example addresses in production.
   - BANK_SYNC_LOOKBACK_DAYS : 7 (or an integer 1–30; optional).
F. Editor function selector → `enableBankGmail` → Run. Google permissions prompt: review the scopes and authorize ONLY your own private project if you trust the copied code. Do not bypass unexpected security warnings or untrusted apps. If Google blocks authorization, check test/verification requirements. Successful initial sync then installs time-driven trigger every 15 minutes.
G. View Executions in the private project. Only counts are logged. Bank Sync → Refresh inbox any platform. No Gmail password, raw message, full account number, or Gmail access token is sent to the shared backend. The importer transmits transaction direction, amount, bank label, alert date, masked last four digits, reference, and opaque source ID; server hashes reference/source IDs and stores only reference suffix and normalized financial metadata. This data is private but still sensitive. Keep access to the account spreadsheet restricted.
H. Manually run `syncBankGmail` for an immediate check. Automatic schedule is approximate; Apps Script quotas/network delays may apply. Plain text preferred; common HTML emails are converted locally to text without rendering or downloading external resources. Complex layouts and uncertain alerts may be skipped. Search limited to allowlisted senders, no spam/trash, up to 1,000 emails per run. Scan looks back up to configured days and overlaps 1 day; failures do not advance cursor. To rescan lookback, run `resetBankGmailCursor` then `syncBankGmail`.
I. To stop: in app Gmail connection → Disconnect Gmail (revokes key); then private script function `disableBankGmail` → Run (removes its trigger). Revoke project Gmail permission from your Google Account security settings if no longer needed. No existing ledger entries are deleted.
J. For public multi-user distribution, a centrally managed Gmail integration may require Google OAuth restricted-scope verification and a security assessment if restricted data is processed or transmitted. This private setup is for testing your own account; don't advertise universal authorization/Play Store eligibility.

## 5. Review → Main Statement
- Every imported alert first appears in the account-specific Bank Sync pending inbox. There is no automatic ledger posting in the V108 interface.
- Review date, amount/direction, bank, account suffix and possible duplicates. Choose a posting date and category, then Post entry. If it is an internal transfer or already recorded, do not post again. Ignore retains the record in history to avoid repeat imports.
- Matching bank, reference, direction, amount and compatible account suffix/date can merge Gmail and pasted alerts. No reference or conflicting details may require manual review. Same amount alone is not proof of duplication. Historical periods with later-month sheets still require reconciliation before posting.
- Existing account-scoped backend behavior and old V107 SMS history are preserved. V107-specific API identifiers and storage names stay unchanged for compatibility. If older V107 clients are still in use, retire them to avoid their former automatic-posting behavior.
- Gmail scheduled imports work independently of app being open, subject to authorization, quotas, configuration and service availability. They cannot guarantee every alert will be detected. Follow the posted statement against actual bank records.

See V108-TEST-REPORT.md. Older release guides are historical, not instructions for V108 SMS permissions.
