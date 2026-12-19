# My Cashbook Pro CSC V107.0.0
Web (GitHub Pages), Android (Capacitor), Windows (Tauri). V106 features retained.

New: Bank Sync review inbox, optional foreground SMS scanning, personal scheduled Gmail importer, cross-source deduplication, and explicitly optional two-source automatic posting. Setup requires replacing and redeploying **root Code.gs** in the existing main Apps Script deployment. Gmail helper must be installed in a **separate private** Apps Script project; it is not configured by a ZIP upload alone.

Read **V107-BANK-SYNC-SETUP.md** for exact steps and limitations. Never store actual credentials, personal sender data, signing keys, or import keys in this repository. Run `npm test`; Actions builds APK and EXE. No physical device or live bank-account test is included.
