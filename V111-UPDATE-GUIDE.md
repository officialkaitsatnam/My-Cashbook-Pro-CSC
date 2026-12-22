# My Cashbook Pro V111 — Smart Banking & Account Register

## 1. Backup first
Back up your V110 source, main Code.gs, Google Sheets, locally stored data and signing key. Do not uninstall or clear app data to force an update. Existing app IDs, storage keys and monthly sheet fields are untouched.

## 2. Main Apps Script — update required
1. Open the EXISTING main Cashbook Apps Script (the CSC Master project, not the private Gmail script).
2. Copy the entire ROOT Code.gs from this ZIP over the main script and save.
3. Deploy → Manage deployments → edit the existing web app → New version → Deploy. Keep the existing /exec URL and existing execution/access settings.
4. The new Accounts feature creates a separate hidden Accounts_V111 tab in the signed-in user's existing workbook only after the first account is saved. It does not edit monthly ledger entries.
5. With an older backend, the new account register reports an update requirement. Existing ledger and Bank Sync routes remain compatible.

## 3. Private Gmail importer — no update
Your already-working private My Cashbook Bank Gmail Sync project, appsscript.json, BANK_SYNC_KEY, BANK_SYNC_URL, sender addresses and existing approximately 15-minute trigger stay unchanged. Do not redeploy or recreate it. The source in bank-sync/ is unchanged; do not overwrite a working customized private project. Never put actual keys, customer info, or raw bank messages in GitHub.
The app's Refresh inbox reads imported alerts. It does not invoke the private script directly. Check your existing trigger if imports stop. Continue to review each detected transaction before posting.

## 4. GitHub upload
Extract the ZIP and upload it to your EXISTING repository, keeping the paths. If coming from V110, update at least:
- Root: index.html, Code.gs, manifest.json, package.json, README.md, verify.cjs, test-v104.cjs, test-v106.cjs, test-v108.cjs, test-v109.cjs, test-v110.cjs, test-v111.cjs, test-v111-ui.cjs, V111-UPDATE-GUIDE.md, V111-TEST-REPORT.md.
- native/: BankShare.java and MainActivity.java (new). Keep DeviceTools.java unchanged.
- scripts/: native.cjs.
- .github/workflows/: build-test-apk.yml, build-signed-apk.yml, build-windows.yml.
- desktop/src-tauri/: Cargo.toml and tauri.conf.json.
Upload the complete ZIP contents if in doubt; do not flatten folders. Keep bank-sync/ as a folder. Old tests have updated expected version numbers; uploading only index.html can cause npm test to fail.

## 5. Build installable APK / Windows
- Website: wait for GitHub Pages to deploy; refresh and confirm V111.
- Android: Actions → Build installable test APK → Run workflow. Wait for green test/build/permission-audit steps. Download the V111 test APK artifact and extract app-debug.apk. For updating an existing install, prefer the release APK signed with your original key. Debug certificates may differ across runners. Do not disable Play Protect, uninstall, or clear data just to force installation.
- Windows: Actions → Build Windows installer → Run workflow. Download the V111 Windows Setup artifact.
- No compiled APK or EXE is bundled; builds occur in GitHub Actions.

## 6. SMS Share, Android only
1. Open your Messages app and select an actual completed HDFC/SBI transaction SMS.
2. Use Share (if supported by your Messages app) → My Cashbook Pro. If Share is unavailable, copy only the transaction text and open Home → Bank Sync → Share or paste bank SMS / alert.
3. Unlock and sign in first if needed. Shared text is held briefly in memory (up to two minutes), consumed once, and is cleared without being saved to storage.
4. Verify bank label and transaction date. Date is prefilled only when one unambiguous supported date is found; otherwise choose it yourself.
5. Tap Detect & queue → review amount, direction and masked account → Post entry if it is a genuine new income/expense. If already recorded or an internal transfer, Ignore it rather than counting twice. Matching reference alerts may merge with Gmail; without a reliable reference, review possible duplicates manually.
6. OTPs, passwords, failed and ambiguous alerts are rejected. Some bank formats or messages with a complex security footer may not parse; use the normal manual entry form. Do not paste OTPs or full account details.
**This is not background automatic SMS reading.** V107's restricted SMS permissions previously caused Play Protect to block the sideloaded APK. This normal edition keeps the existing restricted-permission audit intact. Direct automatic inbox access would need a separate, consent-based distribution and Google Play policy/permission review; approval is not guaranteed. Gmail remains the automatic source.

## 7. Accounts / Transfer (new)
From Home → Accounts / Transfer:
- Add bank or cash/Galla account, entering a display name, opening balance and date. For bank account use the same HDFC/SBI label as Bank Sync and only the last four digits.
- Record internal transfer: choose source, destination, date, amount and note. The amount is deducted from one tracked account and added to the other; no Main Statement income/expense is created.
- If bank debit/credit alerts arrive for the same transfer, manually verify and Ignore those alerts in Bank Sync. The feature does not automatically link them or undo already-posted entries.
- Record adjustment (+ or −) with a reason when reconciling this register to verified cash/bank statements. Opening balances and movements here are separate from historical Main Statement, Udhaar, receipt and Bank Sync balances. This is not a live bank balance.
- On a lost response, refresh history and retry the same request/details. The same request ID is idempotent within the open form; identical movements are flagged for confirmation on subsequent submissions. No direct edit/delete of historical movements; use an explicit compensating adjustment if necessary.

## 8. Physical-device checks after install
- Confirm existing sign-in, balances, data, history, Udhaar, receipt printing (80/85mm and Half Page), PIN and biometric.
- Share a non-sensitive sample bank message, confirm only the preview appears, then run one real bank alert through review. Check duplicates against Gmail.
- Test account register on a test account: create two tracked accounts, transfer a small amount, verify equal total and no Main Statement entry, then check separate login isolation.
- Test offline/online and delayed requests; refresh history before retrying a save.
- In a screenshot of an error hide import keys, customer details and sensitive bank data.
