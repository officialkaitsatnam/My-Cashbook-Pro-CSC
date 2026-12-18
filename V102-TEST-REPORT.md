# V102 Source Release Candidate — Test Report
Date: 18 December 2026
Baseline: supplied V101 GitHub archive (commit ef512ea456d22e19fe92cf6ecf5b5ed3c94ce293).

## Implemented changes
- Web: horizontal navigation, centered browser workspace, grid of quick actions.
- Android: platform-tagged APK assets, balance-first dashboard and bottom navigation, touch-oriented layout.
- Windows: platform-tagged local assets, compact permanent left navigation, dual-pane dashboard at wide widths and guarded Alt shortcuts.
- True category selects in new/edit transaction, immediate Add and selection, same category available in statement filter and category tools; existing names from loaded data retained. Category sync independent from receipt write success using existing per-user V93 category property.
- User-scoped category persistence and additive merge; device storage errors reported, offline/online status, retry.
- Category cash flow breakdown (loaded month), clickable category filters, Excel-readable filtered CSV with spreadsheet formula escaping. Not a formal P&L statement.
- Two-decimal ledger balance arithmetic (credit/debit inputs remain in existing sheet columns); initial bundle propagates server failures.
- Valid session checks against current user-sheet mapping; cache namespaces include both user ID and linked sheet ID.
- Version corrected to V102 for web/profile, Android workflow artifact and versionName, Windows installer and manifest. Native app identifiers retained. Android/Windows builds locally bundle existing UI dependencies and copy stamp asset. No new dependencies.
- New automated checks in GitHub workflows.

## Automated verification
Executed successfully:
- node verify.cjs: 10 test groups passed (frontend & backend syntax, app identity, money rounding, month rollover, sheet recalculation mock, unauthenticated access denied, stale mapping rejected, bundle error propagation).
- node test-v101.cjs: 7 pre-existing filter/accounting tests passed; 40 inline scripts and Code.gs parse.
- node test-v102.cjs: 15 new groups passed, including category validation, additive persistence, isolation between two mock users and devices, option rebuild/selection preservation, offline-independent local add logic, refusal when signed out, category arithmetic, CSV escaping, build platform marker and asset checks.
- npm run build and node desktop/prepare.cjs: asset preparation scripts passed. Web marker is web, Android marker android, Windows marker windows.
- Parsed all 3 GitHub Actions YAML files successfully.
- Compared locked print code against provided V101: v92-print script, cb73-native script, v97-tools, v98-tools, cb87Bluetooth, printSection and modalPrint function sources byte-for-byte unchanged. Original print stylesheet retained. Old printed version text may update to V102. New UI CSS is screen-only.
- ZIP retains original project tree including .github workflows, Code.gs, native Java, icons and Tauri source. Generated build folders excluded.

## Limitations and release gates
- Source and mocked tests, not full end-to-end browser/device tests. Chromium launcher existed but browser executable was absent, so real screenshots/browser layout testing could not be completed here.
- No remote Apps Script deployment, live login, sheet write, printer, Android compile/signing or Windows installer compilation performed. All live tests and actual device builds remain necessary (V102-UPDATE-GUIDE.md).
- Existing V101 modules were kept, not individually re-certified. Existing CSC application tracker, receipts, backup, PIN/biometric and admin modules are not new V102 implementations. Native Windows Hello, signed automatic updates, full accounting with separate bank ledger and offline database, full Excel import, and native USB/Bluetooth hardware certification remain separate future milestones. V102 does not claim to implement them fully.
- Custom category cloud operation is additive, not a destructive global delete. Historical categories and older data maintained. On legacy backend, changes stay local until redeployment supports v102Categories; old receipt sync remains.
- New rounding applies to calculated totals at 2 decimals; historical raw transaction values are not rewritten by this update. Old stored balances are recalculated by existing app on normal ledger writes.
- No production data, GitHub repo or Google Drive files were modified remotely.
