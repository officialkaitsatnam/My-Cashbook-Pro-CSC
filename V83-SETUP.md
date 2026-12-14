# V83 isolation pilot — do not deploy over production before testing
- Separate private Google spreadsheet per authenticated user, with monthly tabs and Udhaar tab. The original spreadsheet remains the identity registry and historical ledger. No automatic migration or deletion.
- Existing shared historical entries cannot be attributed automatically. Administrator must verify ownership and copy only verified rows into the appropriate new workbook. New workbooks are empty. Script Properties CB83_BOOK_<user ID> maps each account to its workbook ID; never map multiple users to one workbook. Keep all spreadsheets private.
- Deploy a separate test Apps Script project with a COPY of the original spreadsheet (change SPREADSHEET_ID in test Code.gs). Authorize spreadsheet creation. Test using two dummy accounts and test APK configured to the test endpoint. POST/CORS, Google login, expiry, export, profile, fingerprint, pending entries and charts require live tests. Old APK clients will not work against the new POST-only API. Do not change production deployment until migration and tests complete.
- Local storage is newly namespaced; old device data remains untouched but is not automatically imported. Receipts, work tracker and other device-local features do not sync across devices. Old biometric enrollment requires reconfiguration; password login first. Existing branded stamp and print text remain unchanged.
- Cache-backed sessions can expire or be evicted; password reset revocation and full security hardening remain pending. Excel export links require appropriate Google permissions; never make workbooks public.

## Configured test deployment
Frontend default: https://script.google.com/macros/s/AKfycbw6nInoUE873S78kyQ7o7rpra1iPz2rCNMWpBTdZpA_z2M3acnhKWuqnnrVmjuGhRJ9rA/exec
Test spreadsheet ID: 1B2yBEui-_-ZxQKHq_7DFij6vttaSXAjueYS9sMFSAcI
Use a separate GitHub repository and dummy accounts only.

## V83.1 naming update
Replace Code.gs in the existing V83 test Apps Script project. Save, then Deploy > Manage deployments > Edit > New version > Deploy. Keep the existing URL. Authorize Drive access if prompted. New user workbooks use My Cashbook - <registered name>; duplicate names receive a user ID suffix. Existing workbook IDs and names remain unchanged. Frontend and APK build files are unchanged. Live naming and security testing remain pending. Do not deploy to production.

## CSC fresh setup
New private master under csc.kaitsatnam@gmail.com. No migration. New endpoint and separate local storage/session keys. Use a separate test repository; rebuild APK after testing. Existing local data is not imported or deleted by this code. Back up before changing installed APK.
