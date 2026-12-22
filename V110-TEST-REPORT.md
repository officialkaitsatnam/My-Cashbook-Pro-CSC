# V110 test report — 22 December 2026

Base: V109 source from the previous successful release package. V110 code and packaging prepared locally.

## Verified results
- npm test: 142 mock/static/accounting/UI interaction test groups passed (including older regression tests and 10 additional V110 groups).
- Receipt modal and original V109 thermal/half-page renderer, print function, print script and native DeviceTools.java verified SHA-256 byte-identical. Existing 58/80/85mm and half-page printing code remains unchanged. No replacement stamp or receipt design.
- Private GmailBankSync.gs SHA-256 identical to V109; no trigger/property/key changes.
- Indexed duplicate-candidate matching equivalent to the full original scan across 840 synthetic alerts, including ignored status, same reference, date, bank, amount, direction and account suffix logic.
- Bank UI mock: repeated refresh suppressed, stale response discarded, offline/failed reads cannot post, successful retry re-enables review, V108 fallback still supported.
- Only read-only list lock wait is shortened. Import/key/review retain original locking; posting still rechecks full ledger/inbox.
- Navigation-only coalescing does not change explicit saves, data schema, account storage keys or ledger calculations.
- Android package identifier, Windows identifier and existing permission checks retained; versions synchronized to V110.
- Test code includes protected receipt renderer hashes so future accidental print changes are detected.

## Limitations
- These are simulated/static tests, not a live Gmail/Google Sheet test or physical device test. Real server loading times were not measured; the improvements reduce duplicate work, shorten read waiting and improve status handling, not a guaranteed speed target.
- Full local browser rendering could not be run because the Chromium executable was unavailable. UI interaction harness tests did run. Visual and keyboard behavior should be checked on the user device.
- Android/Windows source build preparation validated by the regression suite. No signed APK or EXE compiled here: build through GitHub Actions, with the existing certificate for signed Android release.
- Physical printing, fingerprint hardware, live multi-user operations, and new live SBI/HDFC alerts must be tested on the user's device/account. No credentials, transaction data or live settings were modified.
