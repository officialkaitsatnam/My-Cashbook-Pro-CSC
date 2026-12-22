# V111 automated test report — 22 December 2026

## Result
PASS: 155 test groups/checks (142 pre-existing + 13 new); 50 inline frontend blocks and backend syntax checked. Local web preparation, Android web asset preparation and Windows web asset preparation completed.

### New V111 coverage
1. Exact HDFC and SBI debit/credit template parsing, masked suffix and reference handling.
2. Reject inconsistent date, ambiguous direction, OTP and failed alerts.
3. Share preview hints never guess absent/ambiguous bank or date.
4. Explicit Android SEND text/plain handoff, expiry, one-shot consumption, manifest idempotence, launcher preservation and absence of restricted permissions in generated manifest.
5. Account API denies unauthenticated access and performs read-only empty list without creating sheets.
6. Masked-only bank identity and duplicate account prevention; repeat identical request does not write twice.
7. Integer-paise transfer conservation, date bounds, same account and invalid amount checks; no monthly ledger writes.
8. Explicit signed balance adjustment with required reason and idempotence.
9. User/workbook isolation.
10. Authenticated route, explicit review/confirmation, no monthly ledger changes.
11. UI mock: shared text previews locally and requires explicit normalized import; prevents overwriting an existing preview and rejects OTP.
12. UI mock: transfer confirmation; stale/failed write blocks new saves until refresh; identical request ID on retry.
13. UI mock: old context discarded on account change.

### Existing regression gates
- All previous V101–V110 test scripts executed, including accounting, categories, bank deduplication, various Gmail MIME decoding formats, stale UI handling and offline guards.
- Existing receipt modal, 80/85mm/Half-Page renderer, print entry point and native DeviceTools code retained byte-for-byte, asserted using V110 hash tests.
- Existing private Gmail helper byte-identical, asserted using regression hash tests.
- Original Android and Windows package identifiers retained.
- Android workflow continues to audit the final APK for restricted SMS/call permissions and notification/accessibility services before artifact upload.
- APK and Windows asset generation completed. Source package does not include native binary artifacts.

## Limits / real-device testing still needed
Tests are mock/static plus source build preparation; no real Google account, bank inbox, user's Google Sheets, live GitHub deployment, Android Java/Gradle build, physical APK install, Windows native compilation or physical printing was performed. The Android share handoff needs device validation on the installed Messages app and WebView, and Play Protect acceptance is not guaranteed. SMS import in this edition requires the explicit Share/Paste action; no background reading or automatic SMS posting. Existing Gmail automation is preserved, not newly connected or live-tested. Tracked account balances are a separate register rather than bank-verified or automatically assigned ledger balances. Transfers are separate from Main Statement and matching alerts must be manually ignored after verification.

Use V111-UPDATE-GUIDE.md for device and deployment checks.
