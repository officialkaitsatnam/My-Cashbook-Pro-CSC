# V105 mobile ledger and entry chooser — change and test report

Base: V104.0.0 Mobile Professional Edition. Candidate: V105.0.0.

## Changes
- Android-only responsive layout for Udhaar ledger. The existing nine table cells remain in their original order: serial, entry date/time and age, party, note, amount, type, status, settlement/recovery date, actions. CSS grid places party and amount side by side; actions wrap. All original row handlers and existing filter logic remain attached. Blank settlement timestamps are omitted from Android screen presentation only.
- Android-only bottom Add button uses +/−. Selecting Credit or Debit opens the same existing entry form for that type; nothing is saved automatically. Cancel, backdrop and native Escape dismiss the chooser. A text prompt provides a fallback for older WebViews.
- Compact Udhaar heading, search, filters, quick tools and Udhaar home; short pages no longer center vertically.
- Recent transaction descriptions hide the internal UDH_SETTLE marker on Android only. Underlying transaction, settlement and recovery metadata remains unmodified.
- No changes to Code.gs or authentication, spreadsheet structures, sync/write algorithms, accounting logic, receipts, native printers, standard website/Windows UI or existing print/export implementation. Version metadata and workflow artifact names updated.

## Validation
64 automated test groups/accounting checks: 53 existing and 11 new.
- 43 inline JavaScript blocks parse; backend syntax and 7 accounting checks pass.
- Existing 10 baseline, 15 V102, 12 V103 and 9 V104 groups pass.
- 11 V105 test groups check platform scoping, chooser routing, cancellation/backdrop, lock gating, old-WebView fallback, preserved Udhaar row/action identities, refreshed row decoration, recent display cleanup, empty/filtered rows and print isolation.
- Compared source against V104: Code.gs byte-identical; previous HTML retained except version labels and new Android-only blocks.
- Android and Windows preparation scripts run locally; generated source platform flags checked. ZIP integrity checked.

## Limitations
No live account data read/written or Google Sheet modified. No physical Android device or usable local browser engine was available, so real rendering, touch, hardware back, printing, native compilation and GitHub Actions builds are not verified here. The existing filter logic and other features are preserved, rather than claiming complete end-to-end verification. The user should follow V105-UPDATE-GUIDE.md for real-device verification.
