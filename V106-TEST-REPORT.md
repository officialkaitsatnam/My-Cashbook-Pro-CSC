# V106 — test and changes
Base: original V105 Mobile CSC source. Release candidate 106.0.0.

## Implemented
- Added Udhaar to the Android +/- entry chooser; existing modal functions reused. Back/Escape, cancel and lock gating preserved. No automatic entry saves.
- Search category with exact original values for new entry, edit and statement; options preserved including historical spelling variants. No data or category migration.
- Android secondary filters and Udhaar shortcuts collapsed into expandable controls, preserving all actual handlers. Sticky entry actions and viewport adjustment for keyboard; dark-theme action contrast.
- Analytics labels now distinguish loaded ledger net, daily/weekly/monthly signed period flow, and loaded ledger closing. Weekly excludes future dates. Negative values shown in the chart. All-dates Udhaar distinguishes Lena, Dena, gross pending and net.
- Profile security badge refreshes when panel/profile opened using existing persisted setting; neither hardware capability nor actual fingerprint verification is assumed. Removed old Smart Business version label.
- Existing V93 receipt cloud API reused; sync on sign-in, offline/error/confirmed counts, explicit sync, in-flight coalescing, account+session/backend callback scope, cooldown for repeated modal openings; local copies and legacy records retained. Acknowledgments are scoped to receipt storage context. Receipt reports distinguish device work records from receipt history available locally/cloud-synced.
- Paid-only receipt posting: block pending/unknown, one request in flight, existing server stable CB80 receipt ID unchanged, local confirmation suppresses repeat. Server still handles cross-device idempotent retries; manual or deliberately edited entries require review. Pending print status/amount-due text corrected in HTML and Bluetooth status. Business backup validation now recognizes current R93 and legacy JSK IDs.
- Version bumped 106.0.0 across website, manifest, Android test/release and Windows; debug versionCode 106. Signed workflow manual with early check for original four repository secrets, not a new key or bypass.
- Code.gs, application identifiers, native Java, existing API contracts and sheet format unchanged.

## Automated checks
79 groups/accounting checks (10 verify, 7 baseline accounting, 15 V102, 12 V103, 9 V104, 12 V105 including third choice, 14 V106). 44 inline scripts and Apps Script parsed. V106 tests exercise signed analytics, pending amount semantics, receipt layout, cloud merge/retry/offline/session isolation, posting guard/ID and control preservation; navigation/category UI scoping and signing assertions. Android and Windows web preparation scripts run and generated platform markers checked. Source ZIP checked for integrity and original source includes.

## Limitations
These are static and mock checks, not full production validation. Local Chromium launch failed; no real screen rendering verified in this turn. No physical Android or Windows installation, printer, live fingerprint, production session, Google Sheets write/read, GitHub build, actual signing or native installer was tested. Existing live cloud APIs must be deployed already (as in V105); no new backend required. Old categories and device-local legacy receipts are intentionally not merged/deleted. Work Tracker remains device-local. Receipt sync uses the existing API and cannot guarantee speed on a slow connection. The ZIP is source, not APK or EXE. No repository or real account changed.
