# My Cashbook Pro CSC V110.0.0
Performance & Stability Update — Web, Android and Windows.

Built on V109. Existing accounts, ledger data, package IDs, receipt print layouts and the working private Gmail helper are retained.
- Faster read handling: suppress redundant navigation fetches and optimize bank inbox duplicate candidate matching.
- Bank Sync moved upwards; bounded list refresh, stale rows read-only, explicit retry and status.
- Compact Android Udhaar cards and keyboard-friendly entry form, genuine queue labels, account-local UPI ID saving, statement stamp display, contextual security controls.
- Existing CSC receipt 58/80/85mm and Half-Page printing code preserved byte-for-byte; one bounded cloud receipt retry for transient network failures only.
- Root Code.gs update recommended for backend improvements. Do not change your private Gmail Apps Script.
- See V110-UPDATE-GUIDE.md and V110-TEST-REPORT.md. Run npm test.
