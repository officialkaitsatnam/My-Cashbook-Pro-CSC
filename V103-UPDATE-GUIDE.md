# V103 — Update guide (18 December 2026)

## पहले वेबसाइट टेस्ट करें

1. V102 repository की backup ZIP बनाकर सुरक्षित रखें।
2. इस ZIP को Extract All करें। अपने मौजूदा repository officialkaitsatnam/My-Cashbook-Pro-CSC में जाएँ।
3. Website testing के लिए सिर्फ root index.html और manifest.json replace करें (Add file → Upload files में दोनों फाइलें डालें → Commit changes)। कोई नया repository या Google Sheet न बनाएँ।
4. मौजूदा GitHub Pages URL खोलें। Ctrl + F5 दबाएँ। नीचे V103.0.0 दिखाई देना चाहिए।
5. अपना account login कर balance, credit/debit, category dropdown और dashboard test करें। दूसरे test account से user isolation जाँचें। असली business ledger में dummy entry न डालें।
6. Tools → Bank / UPI reconciliation → CSV template डाउनलोड करें। किसी test account में ज्ञात transactions से matching करें।

## Apps Script

यदि V102 Code.gs पहले से deploy किया है, **कुछ भी बदलने की आवश्यकता नहीं**। ZIP का Code.gs, V102 के Code.gs से byte-for-byte समान है। Backend, Google Sheet IDs, folder, existing users, credentials और data layout में कोई बदलाव नहीं किया गया। V102 code deploy न होने पर पहले V102 guide की backend instructions follow करें; नया deployment URL बनाने की जरूरत नहीं।

## Android / Windows (website testing के बाद)

- Root package.json, manifest.json, README, verify.cjs, test-v101.cjs, test-v102.cjs, test-v103.cjs, scripts/, desktop/, native/, capacitor.config.json, icons और .github/workflows/ की files को repository में उनके सही स्थान पर update करें। ZIP के अंदर की files repository root में होनी चाहिए, ZIP को सीधे upload न करें।
- GitHub web interface में hidden .github folder के लिए workflow files का पूरा path ध्यान से रखें। Existing signing secrets या keystore न हटाएँ।
- Actions → Build installable test APK → Run workflow; सफल run के Artifacts डाउनलोड करें।
- Actions → Build Windows installer → Run workflow; installer artifact डाउनलोड करें।
- पहले signed APK वाले device में पहले जैसी signing key का उपयोग करें; debug APK को production APK पर overwrite न करें।
- Old installed app को uninstall न करें जब तक local-only data का backup नहीं है। APK/EXE hardware tests इस package में शामिल नहीं हैं।

## Bank / UPI reconciliation

Tools page पर payment channel चुनें। Template के चार columns: Date, Description, Credit, Debit. CSV में एक ही channel/account के transactions रखें; date YYYY-MM-DD या DD-MM-YYYY (DD/MM/YYYY भी supported)। Credit और Debit में से सिर्फ एक positive, दूसरा zero/blank। INR amounts without thousands separators. Excel में CSV UTF-8 के रूप में save करें। 2 MB और 5,000 records तक।
Selected month की सफल Google Sheet sync ज़रूरी है। Opening balance और बिना explicit [Bank]/[UPI] tag वाले entries comparison में शामिल नहीं हैं। Date + direction + amount से potential match, duplicate ambiguous, CSV-only and ledger-only अलग दिखते हैं। Bank reference manually verify करें; यह verified bank reconciliation नहीं है, automatic posting नहीं है। Raw CSV किसी server पर upload/save नहीं होता। Mode, month, ledger refresh, account और lock/privacy change पर review clear हो जाता है।

## Rollback

यदि समस्या आए तो V102 का index.html एवं manifest.json restore करें, Ctrl+F5 करें। V103 ने backend/data schema नहीं बदला, इसलिए migration या reset की जरूरत नहीं।
