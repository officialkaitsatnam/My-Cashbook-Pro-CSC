# V112 test report — 23 December 2026
Base: supplied V111 source ZIP. Release version 112.0.0.

## Passed in local workspace
- Full original V101–V111 Node mock/static/UI regression suite, including old version checks and unchanged receipt renderer/print hashes, bank parser/Gmail helper, platform checks, account isolation, previous sync behavior.
- V112 backend and static tests: auth + workbook isolation; exact-row fingerprints; delete/archive/retry/restore; carry-forward guard; ledger links and unlinks; transfer alert direction/date/amount/account checks and replay protection; partial amount and retry; monthly due date; paise-based reports; opt-in backup mapping and throttling; conservative capture parser; native source generation and permission checks.
- Four V112 simulated UI interaction groups: bill draft/explicit confirmation; budget idempotent retry; stale response discarded on user change; archive deletion route and retry.
- Android web-asset and Windows web-asset preparation scripts run successfully. Source version alignment checked by npm test.
- V112 Code.gs parses in Node VM. No real user/account data used, copied, modified or logged.

## Not verified
- Actual Gradle/APK compilation/signing, merged APK permissions, installation, ML Kit OCR on a physical phone, biometric, voice service, local notifications, Windows Rust/MSI/EXE generation, and actual printing hardware.
- Real browser visual/rendering test, real Google Apps Script deployment, workbook mutation, trigger execution, Drive copies, existing Gmail live import and actual data/quotas. Mock tests simulate behavior, not a live guarantee.
- Manual testing on test account is required before upgrading production. Current native build gets dependency from Maven; external repository or provider outages may still affect build.

## Design boundaries
No unattended SMS access or notification interception. Gmail stays scheduled; SMS share/copy-paste is reviewed. Recurring rules create due drafts and require explicit confirmation; no autonomous posting. CSV rather than XLSX bank import. OCR Latin-script Android only; web/Windows manual text/dictation fallback. Backup and approximate reminders need explicit opt-in. New audit path protects historical carry-forward months and disables bulk clear to avoid unrecoverable accounting changes. Legacy clients and direct sheet edits aren't journaled. No schema migration, account credential or live deployment changed by this package.
