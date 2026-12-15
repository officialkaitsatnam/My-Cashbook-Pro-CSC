# My Cashbook Pro V97 — Release candidate
Base: supplied V96 CSC ZIP. No live data was accessed or changed.

## Changes
- Validate transaction date and positive single-sided amount; validate Udhaar amount and destructive ledger month.
- Serialize transaction deletion, month clearing and Udhaar deletion using existing script lock convention. Reject invalid delete row numbers.
- Round ledger, dashboard and Udhaar summary arithmetic to paise; use prototype-free category maps.
- Preserve Date objects and format repeated settlement responses in spreadsheet timezone.
- Back up legacy Udhaar sheet before migration; limit copied month template clearing to populated rows.
- Recheck account-to-spreadsheet mapping on session use; propagate bundle read errors instead of reporting success.
- Update visible version and APK workflows, add automated test gate. Preserve app ID, signing configuration, sheet columns and existing UI/handlers.

## Automated results
PASS Frontend syntax (34 inline blocks)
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

## Release blockers / residual risks
No browser, Apps Script deployment, Android compilation, physical printer or real two-account tests performed. No speed benchmark. Full offline replay, partial-payment redesign, stale row-index concurrency protection, atomic cross-sheet settlement recovery, authentication rate limiting and broad legacy code removal are not completed. Existing request-ID deduplication is retained, not proven end-to-end. Existing receipt cloud and printing paths are retained, not modified or verified. Currency rounding assumes INR two decimals; check legacy fractional-paise records. New validation rejects zero and simultaneous credit/debit writes; verify any legacy import workflow. Existing password storage and recovery require separate security review. Legacy migration backup is not a transactional rollback. Do not release until live checklist passes. No claim of full production readiness.
