# V109 local verification — 21 December 2026
Targeted upgrade from V108. Existing Gmail helper is identical to the final V108 read fix used in the user's successful live SBI import.

## Passed
- npm test: 132 reported test groups, including 46 inline script syntax checks inside the existing frontend/build verification group, accounting tests, existing V101–V108 regressions, new v109 server filter and review tests, a mock UI interaction harness (3 groups) and 15 Gmail decoder/parser/fallback groups. Some areas overlap across groups.
- Full-account filtering before pagination; review-state counts; masked search; account isolation of enhanced list; legacy list compatibility; same amount/reference duplicate flags across hidden pages; adjacent month lookup within ±1 day.
- UI harness: filter request coalescing and stale-response suppression, offline posting guard, old-account response discarded, legacy V108 backend fallback and disabled unsupported status filters.
- Gmail: tested signed/unsigned byte array and CSV/base64url representations, synthetic HDFC debit/credit and SBI credit/debit templates, rejection of failed/multi-alert/ambiguous formats and normalized-only payloads. Existing project key and trigger not changed; helper matches last delivered read fix byte-for-byte.
- Android asset preparation and Windows asset preparation executed successfully; workflows retain packaged APK permission gates.
- App ID com.mycashbook.pro, existing Sheets/API names and all V108 source paths retained. No new sheet or data migration.

## Limitations
No actual Gradle APK compilation, EXE compilation, physical-device install, screenshot-rendered UI, new production Gmail authorization, production ledger write, or end-to-end live V109 test here. The UI tests are mocked DOM and backend tests are mock/static. V108 SBI live import was reported by user; live HDFC recognition on a recent completed alert is not yet confirmed. V109 speed work is targeted to the inbox and one Main Statement filter DOM lookup, not a measured network/Google Sheets acceleration. No broad changes to offline ledger queue or production authentication. V108 Play Protect risk reduction retained; actual install outcome not guaranteed.
