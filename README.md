# My Cashbook Pro CSC — V103 Professional Update

Incremental update from V102, after review of the live website and source. Existing Android/Windows/Web layouts and accounting features are retained.

**Start with V103-UPDATE-GUIDE.md.** Earlier guide files are historical. V103 uses your existing V102 Apps Script deployment unchanged.

- New: compact web dashboard, recent transactions, category summary search/sort/CSV export, local CSV review for Bank/UPI reconciliation.
- Website: update root index.html and manifest.json first.
- Android/Windows: build from the updated files and GitHub workflows after browser testing.
- Tests: npm test (mock/static). See V103-AUDIT-TEST-REPORT.md.

This is a source release candidate, not built APK/EXE. Keep the old source, Google Sheet backup and signing keys.
