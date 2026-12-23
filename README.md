# My Cashbook Pro CSC V112.0.0
Smart Business & Accounting — Web, Android and Windows.

Built on V111. Existing login/user workbook mapping, app identifiers, Gmail importer, monthly ledger columns, receipt designs and previous tools remain compatible.

- Smart Tools: advanced ledger search, budgets, business/personal cash-flow, bank/cash account links, transfer alert matching, partial Udhaar/due dates, recurring review drafts, CSC customer work, day-end/daily/weekly/annual reports, Recycle Bin/edit audit, reminders, backup and system status.
- Android bill photo OCR (Latin text, bundled ML Kit, API 23+) and explicit device speech input open reviewed normal entry drafts. Windows/web use manually entered/pasted text or keyboard dictation.
- Gmail importer stays automatic on its existing schedule. Bank SMS remains explicit Share/copy-paste and review, NOT automatic direct SMS reading. Pending exact-matched transfers are excluded from new income/expense posting.
- Android reminder scheduling is optional and approximate; generic notification text. Weekly private workbook backup is optional and requires owner setup.
- Existing 80/85mm, Half Page and statement print layouts retained. V112 blocks bulk clearing and changes to closed/carry-forward months from the new audit path.
- Update root Code.gs in your existing main deployment; leave private Gmail project unchanged. See V112-UPDATE-GUIDE.md and V112-TEST-REPORT.md.
- Run npm test. Android/Windows source build preparation tested; physical device, Apps Script live data and actual native installer builds still need verification.
