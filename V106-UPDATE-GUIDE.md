# V106.0.0 — Update guide

## पहले backup रखें
- Current repository and ledger backup सुरक्षित रखें; receipt/work data का backup भी लें।
- Existing app को uninstall या app data clear न करें। Signing certificate mismatch की स्थिति में रुकें और उसी signing key का उपयोग करें।
- V106 में Code.gs V105 जैसा ही है। नया Google Sheet, Apps Script redeploy या data migration जरूरी नहीं है।

## GitHub update
1. ZIP extract करें। Existing My-Cashbook-Pro-CSC repository में extracted files उनके exact paths पर replace करें, ZIP को repository में upload न करें।
2. Main branch में root files सहित all tests upload करें. Hidden .github/workflows folder के modified files भी overwrite करें.
3. Changed files: index.html, manifest.json, package.json, verify.cjs, test-v104.cjs, test-v105.cjs, new test-v106.cjs, README.md, V106-UPDATE-GUIDE.md, V106-TEST-REPORT.md; .github/workflows/build-test-apk.yml, build-signed-apk.yml, build-windows.yml; desktop/src-tauri/Cargo.toml, tauri.conf.json.
4. Existing Code.gs and all previously included assets/tests remain in the archive for completeness. Do not remove repository settings/secrets or change the deployment URL.
5. GitHub Pages deployment green होने के बाद website खोलकर footer/header V106 check करें. Refresh करें if old page remains.

## Android test APK
Actions → Build installable test APK → Run workflow → main → Run workflow → successful run → Artifacts → MyCashbook-Pro-V106-Test-APK → extract app-debug.apk.
Version code 106; version name 106.0.0. Test APK is for verification, not a production distribution certificate. If package/signature mismatch stops the installation, do not uninstall the old application; keep data safe and use the existing release certificate.

## Signed APK
V106 makes release signing manual, so a normal upload no longer automatically starts a signed APK build with missing secrets.
Settings → Secrets and variables → Actions → Repository secrets.
Required exact names:
- ANDROID_KEYSTORE_BASE64
- ANDROID_STORE_PASSWORD
- ANDROID_KEY_ALIAS
- ANDROID_KEY_PASSWORD

Use the original release key / alias / password from the previous release. Never upload the private key or password into public source, commits, chat or logs. The secrets must be configured by the repository owner. Then Actions → Build signed release APK → Run workflow → MyCashbook-Pro-V106-Signed-APK. Missing secrets cause an early explanatory failure before Gradle. No release certificate is generated or replaced by V106.

## Windows EXE
Actions → Build Windows installer → Run workflow → main → successful run → Artifacts → My-Cashbook-Pro-V106-Windows-Setup → extract installer .exe. Keep the existing Windows installation identity and backup data before updating.

## Test on a non-production account
- Open Home, bottom +/- → Credit, Debit and Udhaar; cancel, back, dark mode and PIN lock. Verify form opens exactly once, check required fields and Save/Cancel while keyboard open.
- Search categories from add/edit and main statement. Select exact historical categories, see correct selection; no automatic renaming/merge.
- Udhaar: use Search, Lena/Dena, high amount, overdue and period filters; expand More Udhaar tools to access every original shortcut. Confirm partial settlement, WhatsApp, edit, delete and print.
- Main statement: check visible row filter details and current totals. Main category filter applies to loaded records; visible row filters are still separate and affect displayed rows only.
- Analytics: compare loaded ledger total, signed daily/weekly/monthly net and all-dates Lena/Dena/net. Verify negative values in chart.
- Profile security: badge should reflect current saved biometric setting, test actual fingerprint and PIN. No authentication was simulated or bypassed.
- Receipt: create paid and pending test receipts; verify pending print status and paid-only posting. Sync receipts after sign-in or using Sync receipts, then confirm the same account sees new receipts on another device. Old device-only records remain local. No automatic payment posting or historical migration.
- Repeated paid post and timeout retry should use the same immutable ID; existing server idempotency handles retry. For a manual ledger entry that was already posted separately, do not use receipt posting.
- Check backup export and restore on an empty test store, verify original files and record counts before production.
- Test Bluetooth printing, PDF share, export, actual fingerprint, full APK and EXE on device.

## Rollback
Restore original V105 source and workflows if a regression appears. Do not force an APK downgrade or uninstall the old app. Preserve all backups and signing material; ensure compatible version code/certificate.
