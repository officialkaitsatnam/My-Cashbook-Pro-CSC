# V114.0.0 test report
Base: delivered V113.1.0 login release.

## Passed
- All previous automated mock/static and simulated UI tests (V101–V113, V113.1). Version expectations updated to V114; older login auth script and receipt renderer/native print regression checks retained.
- 15 new business/reconciliation mock/static test groups, covering authenticated private storage, lazy sheet creation, stable-ID retries, duplicate checks, exact whole-unit FIFO costs and integer paise, date and amount validation, supplier balance and reversal, opening balances, monthly reporting, separate CSC fees, cross-account denial, exact bank candidate validation, legacy Bank Sync hold, transfer-match conflicts, stale reconciliation and revision-checked unlink.
- 5 new simulated UI interaction groups: explicit confirmation, same-ID retry and duplicate confirmation, correct paise and supplier selection, bank match without a post, account-switch isolation including stale Home stock value, and offline guard.
- Source preparation for Android and Windows; package/signature identities retained.
- Private Gmail helper, its appsscript.json manifest, its parser and the existing Android native sources are byte-identical to the V113.1 source ZIP. Original login JavaScript and receipt renderer are validated by regression hashes.
- ZIP extraction, CRC check, entire npm test suite and Android/Windows frontend preparation from delivered source.

## Pending / scope
No live user account, Google Sheets or Apps Script deployment was accessed. No compiled APK/EXE or actual device visual testing in this workspace. Back up the current workbook and test in a test account before production. No automatic posting by the new stock/supplier journal. Gross margin is not net profit. All quantities are whole units. Older data, printing, bank helper, existing features and login remain; backend change requires redeployment.
