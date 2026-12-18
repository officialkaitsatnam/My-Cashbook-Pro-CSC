# My Cashbook Pro CSC — V102 (Multi-Platform Edition)

Updated from the supplied GitHub source snapshot, commit ef512ea456d22e19fe92cf6ecf5b5ed3c94ce293 (V101 package). The root index.html is the website. Android and Windows build scripts prepare platform-specific copies with shared accounting, user accounts, and backend.

**Start with V102-UPDATE-GUIDE.md.** Historical V83–V97 instructions are retained for reference only; don't use their old version numbers or endpoints.

- Website: root index.html, manifest and icons.
- Android: Build installable test APK / Build signed release APK GitHub Actions.
- Windows: Build Windows installer GitHub Action.
- Backend: same Code.gs project and Google Sheet, redeploy a new version of the existing Web App deployment.
- Tests: npm test (mock/static); V102-TEST-REPORT.md gives coverage and release checks.

The archive is a source release candidate, not precompiled APK/EXE. No live user data was modified. Keep existing production backups and signing keys.
