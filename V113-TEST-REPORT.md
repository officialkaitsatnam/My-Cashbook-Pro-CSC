# V113 test report — 23 December 2026
Base: previously delivered V112 ZIP. Version 113.0.0.

## Local code tests
- Existing V101–V112 mock/static/UI suites retained with release-version assertions updated. Old receipt-modal, 80/85mm/A5 renderer, print helper, native printing and private Gmail helper byte checks unchanged.
- New backend/static cases: authenticated read without CSC tab creation; duplicate customer and stale revision; appointment slot conflicts; token per-day numbering/idempotence; manually entered deadline validation; exact links to work/cloud receipt/Udhaar and cost tracking, no cross-account data or financial posting; revoking other sessions only; same-ID sync confirmation/retry; duplicate and input guards; closed-month and revoked token protection; Home confirmed balance cards and offline queue guard.
- New simulated UI: confirmation and stable request ID on customer retry, stale customer profile response discarded after account switch, explicit duplicate sync confirmation and removing only confirmed ID, opt-in per-account automatic offline replay. Tests rely on fixtures/mocks, not live Apps Script.
- Android and Windows web asset preparation run as part of local final verification; source only.

## Not verified
No live Apps Script deployment, Google Sheets data changes, real user credentials, browser rendering on actual device, real native APK Gradle/signing/permission merge, EXE installer, physical printing or actual network performance benchmark. Test on separate account before update. Prior print layouts and bank Gmail script remain unchanged; no request to read direct SMS.
