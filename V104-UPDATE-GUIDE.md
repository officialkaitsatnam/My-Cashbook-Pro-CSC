# V104 Mobile Professional Edition — update guide

## GitHub update (V103 → V104)

1. Download a backup of the current repository and app data. Keep existing signing key and credentials safe.
2. Extract this ZIP. Keep the folder structure intact. Do not upload the ZIP itself into the repository.
3. In the existing repository officialkaitsatnam/My-Cashbook-Pro-CSC, replace these root files together in one commit if possible:
   - index.html
   - manifest.json
   - package.json
   - verify.cjs
   - test-v104.cjs (new)
   - README.md
   - V104-UPDATE-GUIDE.md
   - V104-MOBILE-TEST-REPORT.md

   Previous test files test-v101.cjs, test-v102.cjs and test-v103.cjs are still needed. They are included in this complete package.
4. Update these existing paths (retain the directories):
   - .github/workflows/build-test-apk.yml
   - .github/workflows/build-signed-apk.yml
   - .github/workflows/build-windows.yml
   - desktop/src-tauri/Cargo.toml
   - desktop/src-tauri/tauri.conf.json

   Other files are included for a complete source ZIP and can be uploaded unchanged. Never commit a signing .jks/.keystore or password.
5. GitHub Actions → Build installable test APK → Run workflow → download successful Artifact (MyCashbook-Pro-V104-Test-APK). If production signing is ready, use Build signed release APK with exactly the existing production key. Existing Test APK may have a different signature; do not uninstall an older app before backup and sync verification.
6. V104 retains separate Web and Windows layouts. Website and desktop version metadata now say V104.0.0; no redesign on those platforms.
7. No need to edit Code.gs, re-deploy Apps Script or create a new spreadsheet.

## Mobile release checks on phone

- Home: title, month picker, PIN, theme, closing balance/credit/debit, 20 Quick Actions, recent transactions, summary search/export. Test at normal and large system font size.
- Bottom dock: use Home, Statement, Udhaar, Add (Credit), Charts, Profile, Logout. Check active selection, especially Profile and Udhaar.
- Entry: full category dropdown, Add Category, cash/UPI/bank, credit/debit amount labels, repeat last entry, cancel/save. Use a test account only.
- Statement: each card shows description, date/time, category, credit, debit, balance, and original edit/delete/recover controls. Verify All/Latest rows and all filters, including Print, export & category sync collapsible section. Check narrow screen and long categories/amounts.
- Profile/Admin: only admin should see Admin. Verify account identity wrapping, block/activate controls, metrics and tabs.
- CSC receipt entry: fields and service add, preview/share, existing thermal sizes and Half Page. Check actual print using test entries. Print functions and print design have not changed.
- Compare all balances and Google Sheet behavior on a separate test account. Physical phone testing is mandatory before broadly distributing this candidate.
- Native system status/navigation bar appearance depends on Android device and OS. V104 changes in-app layout, not Android system-bar policy.

## Rollback

Restore the V103 files and workflows. No data migration or Apps Script modification was introduced.
