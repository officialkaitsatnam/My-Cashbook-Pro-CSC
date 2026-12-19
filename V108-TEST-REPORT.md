# V108.0.0 test report
Date: 19 December 2026
Scope: targeted permission/privacy change from V107, not a rewrite.

## Passed locally
- Full `npm test`: 103 reported test groups (10 frontend/build/identity/accounting groups + 7 backend/accounting + 15 V102 + 12 V103 + 9 V104 + 12 V105 + 14 V106 + 20 V107 + 4 V108). Includes syntax of all 46 inline JavaScript blocks and mock/static regressions for prior features.
- V108 native generation tests use fresh and deliberately stale Android manifests, including READ_SMS and RECEIVE_SMS declarations. The old scanner file is removed, not registered, and biometric/Bluetooth permissions and DeviceTools remain. Re-running generation is idempotent.
- Bank Sync UI test verifies local paste/parser, Gmail key and inbox, explicit posting and duplicate-confirmation actions. No scanner or auto-post loop.
- Both APK workflows run packaged permission verification before upload. A mocked aapt test accepted an ordinary Internet permission; rejected READ_SMS and notification-listener service permissions; and failed closed when aapt returned an error.
- Android web asset preparation (`npm run build`) and Windows web asset preparation (`node desktop/prepare.cjs`) executed successfully.
- Root Code.gs and all three bank-sync helper files compared byte-for-byte with V107, unchanged.
- APK identity com.mycashbook.pro retained; package, manifest, UI and workflow version metadata advanced.

## Not tested
No real Android Gradle/SDK package, signed APK, Windows installer compilation, physical installation, Play Protect verdict, live Gmail account grant, or live Google Sheet writes were tested here. Local checks cannot guarantee Play Protect acceptance. The GitHub final APK permission step will inspect the actual built artifact. Keep Play Protect enabled and use the existing trusted signing key for release updates. A different certificate may prevent installing over an earlier app.

## Expected behavior change
V108 no longer directly reads Android SMS or automatically posts matched alerts in its UI. Gmail import can run on the already-configured private trigger; each imported alert must be reviewed and posted manually. The V107 backend retains its old API for compatibility, including the old auto-review endpoint; retire any old V107 clients if you want all clients to require human review. Old bank history remains. No live account or production data was accessed.
