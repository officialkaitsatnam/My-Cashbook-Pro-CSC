# My Cashbook Pro CSC V109 — Smart Banking & Performance Update

## Before updating
Back up the original GitHub source, Google Sheet(s), main Apps Script Code.gs and Android signing key. Keep the same GitHub repository, Apps Script web app URL, account mapping and signing certificate. Never uninstall or clear app storage merely to force an update.

## 1. Existing working V108 Gmail Sync (your current setup)
If your private Gmail project already uses the final GmailBankSync-V108-Read-Fix.gs and has the existing time-based syncBankGmail trigger, **do not change that project**. The included bank-sync/GmailBankSync.gs is byte-for-byte the final working V108 read fix.
- The same BANK_SYNC_KEY, BANK_SYNC_URL, BANK_SYNC_SENDERS and lookback settings continue to work.
- Do not rotate/generate a new key or create a duplicate trigger.
- New users can use the private-project setup in V108-BANK-SYNC-SETUP.md, substituting this V109 ZIP's bank-sync/GmailBankSync.gs.
- HDFC/SBI template handling, signed-byte and Base64URL decoding, read-only Gmail API and private fallback reader are included. Live SBI recognition/import was confirmed during V108 setup by the user; HDFC variants still require a recent real transaction test.
- Only normalized financial alert fields are sent to the existing account-scoped inbox. Raw email text and Gmail OAuth token are not sent to the Cashbook backend. No Android direct SMS permission or scan.
- Existing Gmail schedule is approximate (15 minutes); check the private project's Executions/Triggers if new alerts do not appear. Last import in the app is the last successfully received import, not proof that every scheduled run occurred.

## 2. Main Apps Script Code.gs — one-time update for full V109 bank filters
This is the ORIGINAL main Cashbook backend (e.g. My Cashbook Pro - CSC Master), not the separate private My Cashbook Bank Gmail Sync project.
1. Backup existing main Code.gs.
2. Copy the entire ROOT Code.gs from V109 ZIP into that existing main project and Save.
3. Deploy → Manage deployments → existing active Web app → Edit (pencil) → New version → Deploy. Keep the existing /exec URL and existing access/execute-as settings.
4. Keep the same Google Sheet(s). No new table or migration, no resetting sessions/keys. Do not copy the private Gmail helper into the main project.
5. V108 and older supported clients retain their existing V107 list response contract. The V109 app also works with the old V108 backend in a clearly labeled page-only filter fallback; to get full account-wide controls and the new month-boundary duplicate check, perform this main Code.gs update.
6. If a new main deployment URL unexpectedly appears, stop; do not replace your working URL or key until checked.

## 3. GitHub update
Extract the ZIP. Upload the extracted files, preserving the directory structure and filenames. Existing V108 users only need these changed/new paths:
- Root: Code.gs, index.html, manifest.json, package.json, README.md, verify.cjs, test-v104.cjs, test-v106.cjs, test-v107.cjs, test-v108.cjs, test-v109.cjs, test-v109-ui.cjs, test-v109-gmail.cjs, V109-UPDATE-GUIDE.md, V109-TEST-REPORT.md.
- bank-sync/: GmailBankSync.gs (other two helper files unchanged, retain them in this folder).
- .github/workflows/: build-test-apk.yml, build-signed-apk.yml, build-windows.yml.
- desktop/src-tauri/: Cargo.toml, tauri.conf.json.
Other paths unchanged. Never flatten bank-sync, desktop, scripts, native or .github/workflows. No credentials, live sender mappings, OAuth token, bank alert data or signing keys in GitHub.

## 4. GitHub Actions
- Website deploy: refresh and confirm V109.0.0.
- APK: Actions → Build installable test APK → Run workflow → green success, including Verify APK permissions → Artifacts → MyCashbook-Pro-V109-Test-APK. Extract app-debug.apk. Keep Play Protect enabled.
- Signed release: existing signing key and four secrets are still required: ANDROID_KEYSTORE_BASE64, ANDROID_STORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD. Do not replace your signing key. Test APK certificates from different runners may differ; never uninstall to force update without verified backups.
- Windows: Actions → Build Windows installer → Run workflow → My-Cashbook-Pro-V109-Windows-Setup. No built APK or EXE is included here; workflows produce them.

## 5. New Bank Sync dashboard
Home → Bank Sync:
- Pending / Posted / Ignored totals, real last-import timestamp and last inbox refresh.
- Choose Bank, Credit/Debit and review state. Search bank, masked account suffix, reference suffix or alert date. With V109 backend the filters apply to the entire account inbox before 40-item pagination.
- Amounts in this dashboard are FILTERED BANK ALERT totals, not account balance. All alerts also includes ignored alerts. Review each transaction before posting.
- Duplicate alerts and matching statement entries require extra review. Month-boundary check covers the adjacent month within the same ±1-day date window. Different alerts with same amount are not always duplicates.
- Offline status does not submit bank postings. On reconnect the open inbox refreshes; if previous posting was uncertain check the inbox/Statement and retry the same alert if pending. Stable ledger ID/old backend retry logic retained. No automatic posting, batch posting, automatic SMS access, or broad notification permissions.
- Connection and manual Paste Alert are collapsed below review list to focus on incoming transactions.
- Existing Main Statement category filtering reads selected category once rather than querying the DOM per row. No change to ledger calculation, existing sync queue or data schema; no real-world loading-speed benchmark yet.

## 6. Post-update check
1. Sign in to the same Cashbook account and compare existing month balances/entries/Udhaar/receipts.
2. Open Bank Sync; pending/posted/ignored counts and bank filters should work. If "Upgrade main Code.gs" displays, the old backend is still deployed.
3. Check a genuinely new bank alert after the scheduled private Gmail run. Do not create a real bank transfer just for a test. Review before posting and check that entry appears once.
4. Verify another user cannot see your inbox in their account.
5. If anything fails, send screenshot of the error/log with secrets and private bank details hidden.
