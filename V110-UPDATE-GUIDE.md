# My Cashbook Pro CSC V110 — Update instructions

## 1. Backup before update
Keep a backup of your V109 source, main Apps Script Code.gs, Google Sheets, locally stored data and the original Android signing key.
Do not uninstall the app or clear its storage to make an update install. The package identifiers, existing storage keys and Google Sheet schema are unchanged.

## 2. Main Cashbook Apps Script (Code.gs update)
**YES — update the main backend Code.gs for V110's backend Bank Sync improvements.**
This is the existing main Cashbook project (e.g. My Cashbook Pro - CSC Master), not the private Gmail importer.
1. In the existing main Apps Script, back up its current Code.gs.
2. Copy the complete ROOT Code.gs from this ZIP into the existing Code.gs and Save.
3. Deploy → Manage deployments → existing Web app → Edit (pencil) → New version → Deploy.
4. Keep the same /exec URL, execution/access settings, account mapping and existing Google Sheets.
5. Do not create a new deployment URL, new Sheet, or reset keys for this update.
V109 clients retain the same list API contract; V110 also works with V109's main backend but does not get the optimized server-side read/lock behavior until Code.gs is updated.

## 3. Existing private Gmail Bank Sync — NO CHANGES
Your working private My Cashbook Bank Gmail Sync project is unchanged. Do NOT replace its Code.gs, appsscript.json, BANK_SYNC_KEY, URL, senders, lookback or scheduled trigger.
The included bank-sync/GmailBankSync.gs is identical to V109 and the working V108 read fix.
Automatic Gmail polling remains on the existing approximately 15-minute schedule. Bank Sync Refresh inbox reads already imported alerts; it does not run the private Gmail trigger.
Continue reviewing before posting to the main ledger. This avoids counting manual entries, transfers or duplicate alerts twice.
Do not upload private keys or bank email data to GitHub. HDFC/SBI source configuration is not changed in this update.

## 4. GitHub files
Extract the whole ZIP. Upload the extracted files to your existing repository, retaining paths.
If updating from exactly V109, the changed/new files are:
- Root: Code.gs, index.html, manifest.json, package.json, README.md, verify.cjs, test-v104.cjs, test-v106.cjs, test-v108.cjs, test-v109.cjs, test-v109-ui.cjs, test-v110.cjs, V110-UPDATE-GUIDE.md, V110-TEST-REPORT.md.
- .github/workflows/: build-test-apk.yml, build-signed-apk.yml, build-windows.yml.
- scripts/: build.cjs
- desktop/: prepare.cjs
- desktop/src-tauri/: Cargo.toml, tauri.conf.json
Other source files are included for completeness. Keep bank-sync, native, desktop, scripts and .github/workflows as folders, not loose files in the root.
No generated APK or EXE is included; use the existing GitHub Actions workflows.

## 5. Build and install
- Website: wait for GitHub Pages deployment, refresh and confirm V110.
- Android: Actions → Build installable test APK → Run workflow. Wait for green tests, build and permissions check. Download MyCashbook-Pro-V110-Test-APK and extract app-debug.apk.
- Prefer the signed release for a durable in-place update using your original signing certificate. Run Build signed release APK only with the existing signing secrets. Debug APKs produced on different runners may use different certificates; they may not update an earlier install. Do not uninstall to force the update. Keep Play Protect enabled.
- Windows: Actions → Build Windows installer → Run workflow → My-Cashbook-Pro-V110-Windows-Setup. Use the same desktop identifier.

## 6. Test checklist (real device)
- Sign in to your existing account and confirm month balance, receipt history, categories and Udhaar data remain.
- Bank Sync is now beside the Statement/Udhaar shortcuts. Refresh; confirm counts, recent import, filters, posting once and retry on a slow connection. On a failed read, previous alerts are read-only until successfully refreshed.
- Confirm local UPI ID is saved only after explicitly confirming Save UPI ID; verify recipient in payment app before paying. QR generation still uses the existing provider; offline QR generation is not introduced.
- Open Credit/Debit and Udhaar screens. Check keyboard, compact layout, and all current actions. The existing +/- chooser remains unchanged.
- Existing 80mm, 85mm and Half-Page receipt layouts are deliberately unchanged, including print functions, native printing, margins, fonts and stamp rendering in the receipt. Check physical printing only if desired.
- Statement/Udhaar screen: a configured valid stamp shows; no broken placeholder appears when not configured. Existing receipt print stamp is untouched.
- Receipt cloud sync: network failure keeps local data and retries once when online; if it still fails use Sync receipts.
- Test fingerprint/PIN on your device; V110 adjusts which controls appear, not the biometric authentication implementation.
- Check another account separately; data isolation/storage compatibility remains.
- If an error occurs, provide a screenshot with private details, credentials and bank import keys hidden.
