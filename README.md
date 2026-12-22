# My Cashbook Pro CSC V111.0.0
Smart Banking & Account Register — Web, Android and Windows.

Built on V110; all previous accounts, statements, Gmail settings, package IDs and receipt printing are retained.

- Android: select a bank transaction SMS in a messaging app and Share to My Cashbook Pro (when the messaging app supports text sharing), or copy/paste. Review the locally detected alert before posting.
- HDFC/SBI completed debit/credit template detection, masked suffixes and exact-date checking.
- Existing private Gmail polling remains automatic on its existing schedule. No direct/background SMS reading, notification reader or accessibility service. No new sensitive permissions.
- Bank Sync pending count shown on Home after a successful inbox refresh.
- Account register: add bank and cash accounts with opening balances, record internal transfers and explicit balance adjustments. Account register balances are tracked separately; no historical/automatic assignment from Main Statement or Bank Sync. Transfers never create income or expense.
- Existing receipt 80/85mm and Half-Page print code retained byte-for-byte. No printing changes.
- Update the ROOT Code.gs in your existing main script deployment. Leave the working private Gmail script and key unchanged.
- See V111-UPDATE-GUIDE.md and V111-TEST-REPORT.md. Run npm test.
