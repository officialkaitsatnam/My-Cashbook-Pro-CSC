# V107 Bank Sync — verification report

Base: exact V106 release source. App identity com.mycashbook.pro and desktop identifier unchanged. Web/APK/EXE version 107.0.0. V106 app data and ledger column layout retained. Root Code.gs adds account-scoped Bank Sync inbox and scoped import key routes; uses existing transaction function and atomic lock with stable CB80-B107 markers. No shared Gmail access.

## Completed checks
- npm test: 99 test groups / accounting assertions across verify.cjs, V101–V107; includes 20 V107 groups. All passed.
- Frontend: syntax of 46 inline script blocks. Existing V102–V106 regression group checks passed.
- New V107 checks: clear INR credit/debit, balance amount exclusion, Indian grouping, reject OTP/pending/failure/reversal/mixed/malformed, no raw messages in normalized record, parser identity across web/private script, own-account key binding/rotation/revoke/blocked/reassigned workbook, cross-source repeat and exact match, strict schema/date, ledger duplicate matching, stable posting ID and lock, separate no-ref review, historical posting protection, manual duplicate confirmation, failed posting remains pending, OAuth scope / Gmail action / Android permission / account guard static checks.
- Native parser Java source compiled against minimal mocked Android/Capacitor interfaces with Java 21; 13 representative parser fixtures passed. This is not a full Android Gradle or Android SDK build.
- npm run build and node desktop/prepare.cjs: asset/source preparation completed. No full Android or Windows native packaging was performed in this environment.
- No live Gmail account, Google Sheet data, public website deployment, OAuth flow or physical phone was accessed/tested. No actual financial transaction written. Device permission, Apps Script authorization, quotas, and sender-specific templates need user testing.
- Bank Sync defaults to review; auto-add only if separately enabled on a device, qualified same date/ref/suffix/two-source match in current month and no known duplicate. No guarantee all banks/formats or transfers are detected; user must reconcile before enabling.
- Historical transactions when a later sheet exists are deliberately held for manual reconciliation to preserve carried-forward balances.

## Recommended live verification after installation
1. Backup; deploy new Code.gs at same /exec; log in to own account; check V106 normal manual ledger/udhaar/receipt/profile flows.
2. Paste a fictional completed credit and debit on a test account; check no ledger entries before decision; ignore test records or post only on a test ledger.
3. Grant SMS permission, set real exact sender on personal account; scan; verify parsed amount and direction against real bank statement. No OTP or raw body should appear.
4. Configure private Gmail script and trigger; verify same reference joins SMS in one inbox item. Verify separate account sees none of these records.
5. Use manual review before auto-add. Test duplicate/manual transfers and unknown formats. If any wrong classification, leave auto-add OFF and share redacted sample alerts.
6. Verify Revoke Key blocks private Gmail ingress, SMS auto OFF stops foreground scan. Test build workflow and APK upgrade retaining app storage with original signing key.
