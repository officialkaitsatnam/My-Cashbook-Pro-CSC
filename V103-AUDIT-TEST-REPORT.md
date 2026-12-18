# My Cashbook Pro CSC — V103 audit and test report
Review date: 18 December 2026.

## Live review

The published V102 GitHub Pages website was inspected. Its public/login-gated page exposed V102 navigation and dashboard structure, with all 20 Quick Actions and existing category cash-flow panel. The user supplied screenshots of the signed-in dashboard showing successful category addition and synced balance/statement data. Access to private ledger screens was not attempted; no test entry, registration or live data write was performed.

## Existing features found and retained
- Credit/debit, main statement, Udhaar and settlement, QR, balance sheet, payment-mode and category filtering, filtered CSV.
- Custom category manager with dropdown updates and additive per-user cloud preference sync.
- Customer management, work tracker, CSC service/rate list, receipt history/search, receipt preview/duplicate, partial payment, receipts and native printing, WhatsApp functionality, service income reports.
- Analytics charts, budget, day-end, backup/restore, recurring templates, export, admin panel, announcements, tickets and profile.
- Platform-specific UI markers and Android/Windows build workflow files.

This is source/UI presence, not certification that every older feature works end-to-end on every device.

## Incremental changes
- Browser-only dashboard density: smaller quick-action/card heights, reduced redundant brand heading and spacing. Android and Windows retain existing platform-specific layouts.
- Latest five loaded-month transactions excluding opening balances; privacy/lock/account gating. Uses existing in-memory statement, no additional backend call.
- Search/sort and category-level CSV export for existing category cash-flow summary. Categories include opening balance if present, as in V102; cash flow is not profit. CSV formula-prefix escaping retained.
- New local Bank/UPI CSV reconciliation review: strict CSV, date and paise parsing; explicit channel tags; selected month; no opening balances; duplicates flagged as ambiguous; potential match vs bank-only and ledger-only. No network or write calls. CSV input max 2 MB and 5,000 rows; paginated review. Does not support arbitrary bank export layouts, XLSX upload, actual bank connectivity or automatic posting. Matched pairs require manual reference verification.
- V103 version metadata and the three GitHub workflows updated. Existing Apps Script exactly unchanged. Existing print layout/function source unchanged, apart from the release version text in one report footer. No Google data migration.

## Automated verification
44 automated test groups passed: 10 general/static, 7 accounting, 15 V102 and 12 new V103. Frontend 41 inline JavaScript blocks compile, Code.gs syntax passes, mock ledger/session/category checks pass. Build scripts generated WebView platform copies for Android and Windows; this was not a native compile.


```text
PASS Frontend syntax (41 inline blocks)
PASS Build scripts syntax
PASS Version and application identity
PASS Money rounding
PASS Month rollover
PASS Legacy money format
PASS Ledger recalculation with mock sheet
PASS Unauthenticated storage denied
PASS Session mapping isolation
PASS Bundle propagates backend failure
10 test groups passed. Mock/static only; no live service.
41 inline scripts and backend syntax passed; 7 accounting tests passed.
PASS Unauthenticated categories rejected
PASS Existing V93 categories preserved, new addition permanent and idempotent
PASS Multi-device additive merge and user isolation
PASS Malformed and oversized additions cannot overwrite saved categories
PASS Cache is isolated by account AND linked book
PASS New/edit/filter dropdowns retain legacy and stored values
PASS Input validation prevents unsafe formula prefixes and duplicate blanks
PASS Dropdown selection survives subsequent refresh
PASS Account switch does not include other account categories
PASS Add category writes per-user preferences and selects immediately
PASS Signed-out add is denied and does not save
PASS Category accounting uses integer paise
PASS Filtered CSV escapes formula and quote injection
PASS Platform entry markers, build copies and app identities
PASS Credit and edit have real required select controls
15 V102 mock/static test groups passed. No live Google Sheets changes.
PASS Date validation and accepted formats
PASS Exact monetary parsing
PASS Quoted comma, newline, escaped quotes, BOM and header ordering
PASS Malformed CSV rejected without partial imports
PASS CSV row boundary
PASS Unique match, statement-only and ledger-only; exact payment direction
PASS Ambiguous duplicates not silently matched
PASS Monthly and mode isolation, opening exclusion, no implied bank from free text
PASS Category search & sort never mutate source
PASS Export formula protection and numeric negative values
PASS Read-only reconciliation script does not use network, storage or write APIs
PASS Security guard and lifecycle hooks present
```

## Remaining release checks
- V103 has not been deployed to GitHub Pages; no visual end-to-end or authenticated live sync test of V103 was performed. Native APK and EXE compilation, installation, real printer dimensions, PIN/biometrics and sharing require physical device/build-run verification.
- Test V103 with a separate test account: sign in, select month, verify balances against existing V102; add one category and a test entry, refresh and verify data isolation; test category search/CSV, matched and ambiguous CSV examples; log out, privacy/lock and switch accounts; inspect all existing receipt print formats without modifying print design.
- No full security certification. Keep V102 backup and run the user-side checklist before production rollout.
