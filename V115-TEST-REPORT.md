# V115.0.0 verification

## Local tests

- npm test completed successfully. The log had 215 individual PASS lines, including 10 new V115 groups. This includes older version regression checks, static tests, service simulations and UI harnesses.
- The checkout tests run Code.gs against in-memory spreadsheets. The example uses two ₹255 services with a ₹10 discount. It yields ₹500 due, ₹100 Cash, ₹300 UPI, ₹100 receivable, one receipt and a cash drawer increase of ₹100. Separate cases cover full credit to Udhaar, cash only, exact paise, excess amounts and mismatched inputs.
- A simulated failure after the first credit leaves a pending journal entry. On retry, the original credit is reused. Replaying a completed request creates no additional receipt or ledger row. The tests also cover duplicate UTR, a similar sale warning, a different account, linked record restrictions, UPI reconciliation eligibility, larger sheets, date headings and Gmail counts.
- The private Gmail tests exercise fixture messages, validation and the aggregate POST. The app retains the existing permission guard. No new permission to read the phone SMS inbox was added.
- The new UI was exercised using a local Qt WebEngine harness with simulated authentication, service responses, styling and device bridges. Checked signed-out footer, Home, changing a theme and moving an action, notifications, record search, split payment, net estimate, cash count and the elapsed-time lock. The 360 × 740 notification dialog was checked for vertical fit. Desktop, mobile and Windows layouts were exercised.
- The protected V114 receipt rendering code passed the existing normalized checks. The harness intercepted print output for 80 mm, 85 mm and A5 using the same saved receipt. The checkout call count stayed at one. This verifies the generated document and ID path, not physical paper output.
- Android and Windows staging scripts were exercised locally. A separate dependency fixture checked the vendor paths, CSS, WOFF2 selection and notices. Production dependency installation and native compilation require the provided build workflows.

## What to verify on the intended devices

- Test a small bill on a separate test login, check the two statement credits, one outstanding balance and receipt, then reopen on another device. Check Bank Match before posting any matching bank alert. Test partial payment and settlement of the balance. Confirm a different user cannot see the records.
- On the installed app test resume, PIN and fingerprint, network reconnect and the real printer. Check the private Gmail trigger for a successful run and refresh the bell. A saved balance preview can be stale until the server responds. No speedup was measured against the live sheet.
- This package contains source and GitHub Actions. No live Google Sheets, Gmail or GitHub deployment was changed. The native APK and Windows installer were not built or signed in this environment. No physical device, bank, scanner or printer was used.
