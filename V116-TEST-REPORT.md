# My Cashbook Pro CSC V116.0.0

## Scope

V115 source with the Bank Alerts dashboard, shared Android, web and Windows interface, authenticated Apps Script operations and a separate in-memory practice mode. No production data was used.

## Checks completed

- The complete npm test suite passed on Node 24. It printed 229 PASS lines including 14 V116 groups. Syntax checks covered 65 inline script blocks and the Apps Script backend.
- Synthetic alerts covered the ₹2,450 example in the video, Hindi and English SBI messages, HDFC debit, a masked account, amount in paise, date, IST time, reference, ambiguous amounts, failed payments and private verification codes.
- Isolated Apps Script fixtures exercised authentication, switching accounts, search and server pagination, duplicate alert handling across Gmail and SMS, private storage of reference hashes, edits, stale revisions, ignore, explicit posting and matching a recorded UPI payment.
- Tests simulated a failed write before posting and a lost response after writing. Retrying the original alert preserved one debit and its original ID. An incomplete attempt blocked editing and ignoring.
- Local Qt WebEngine sessions exercised the app with sample data, an authenticated test fixture and simulated server callbacks. Checks included narrow screens, desktop navigation, light and blue themes, shared SMS, preview, edit, demo confirmation, status check after a simulated timeout, filter, Android back handler and privacy closure. The standalone offline demo was exercised with its sample and local confirmation.
- The shared Android and Windows web assets were generated with npm run build and node desktop/prepare.cjs. A separate fixture checked the local CSS, JS, font and license copying paths. V115 Gmail helper and receipt print regression checks passed, including thermal 80/85 and half-page rendering.
- The distribution was checked for complete paths, archive integrity and matching extracted files. Tests were also run from the extracted package.

## Limits

These are local tests using mocks and fixtures. No real Gmail account, Google Sheet, cloud deployment, bank transaction, Android phone, Windows installation or physical printer was used. This distribution contains source. Native APK and EXE compilation, signing and installation require the build workflows. No signing materials are included.

The main Code.gs deployment must be updated before using My alerts. The V115 Gmail helper is unchanged. If an alert has no supplied transaction time, the inbox leaves it empty and a new Statement entry uses the existing posting time convention. Verify ambiguous entries from the original record. No background SMS reading or direct access to a bank account was added.
