# V102 Update Guide — Satnam Kait

## पहले Backup
1. Existing GitHub repo की ZIP download करके सुरक्षित रख लें (आपकी भेजी ZIP भी सुरक्षित रखें)।
2. जिस Google Sheet पर CSC setup चल रहा है, उसकी copy/backup लें। User files folder और Apps Script की current version सुरक्षित रखें।
3. अगर किसी device में pending/offline entries हैं तो existing Sync/Backup feature से पहले सुरक्षित करें। नया debug APK पुराने signed APK के ऊपर install न करें। पुराने app को uninstall न करें जब तक local data backup और sync verified न हो।

## Step 1: Apps Script
1. अपने existing CSC manager Google Sheet में Extensions → Apps Script खोलें (csc.kaitsatnam@gmail.com वाला project)। नई Sheet या नया Apps Script project नहीं बनाना है।
2. V102 ZIP से Code.gs खोलकर पूरा code copy करें। Apps Script में existing Code.gs की backup copy रखकर उसका पूरा code replace करें; Save करें।
3. Deploy → Manage deployments → existing Web app → Edit (pencil) → Version: New version → Deploy। Existing deployment URL, execute-as और access settings वही रखें। **नई deployment नहीं बनाएँ**, ताकि सभी पुराने clients का URL काम करे।
4. Website update के बाद नई category sync API जाँचें। यदि Unknown action: v102Categories आता है तो Apps Script की new version deploy नहीं हुई है।
5. ZIP में Google Sheet ID, existing user mappings, folder ID और frontend Apps Script endpoint मूल source से वही रखे गए हैं।

## Step 2: GitHub (website + Android + Windows source)
Repository: https://github.com/officialkaitsatnam/My-Cashbook-Pro-CSC

Recommended: GitHub Desktop का उपयोग करें ताकि nested folders और hidden .github workflow directory सही ढंग से upload हों।

1. ZIP extract करें; इसके अंदर index.html सीधे root में होगा।
2. GitHub Desktop → File → Clone repository → officialkaitsatnam/My-Cashbook-Pro-CSC → Clone. यदि पहले से cloned है तो Fetch origin / Pull origin करें।
3. Existing cloned repository folder खोलें। ZIP के अंदर की **सभी files और folders** उस folder के अंदर copy करें और Replace existing files चुनें। .github, desktop, scripts, native folders भी आवश्यक हैं। .git folder को कभी delete नहीं करें। ZIP file स्वयं repository में नहीं डालनी है।
4. GitHub Desktop Changes में देखें कि index.html, Code.gs, package.json, manifest.json, scripts/build.cjs, desktop/prepare.cjs, desktop/src-tauri files, .github/workflows तीनों और नए test files update दिख रहे हैं।
5. Summary: V102 Multi-platform update → Commit to main → Push origin.
6. GitHub Pages refresh/deployment पूरा होने के बाद website खोलें: https://officialkaitsatnam.github.io/My-Cashbook-Pro-CSC/
   Ctrl+F5 करें। Header/profile में V102 दिखना चाहिए।
7. यदि GitHub Desktop नहीं है तो website पर Add file → Upload files से root files और nested folder contents correct paths में upload करें; existing workflows को भी सही path में replace करें। GitHub Desktop आसान और कम error वाला तरीका है।

## Step 3: Website परीक्षण — APK/EXE बनाने से पहले
1. Test account से login करें। पुरानी monthly statement, Udhaar और profile settings जाँचें।
2. Credit (+) → Category dropdown → + Add → उदाहरण CSC Application → OK. Category select होनी चाहिए।
3. Debit और Edit Transaction में वही category देखें। Main Statement category filter और Tools list में भी दिखाई देनी चाहिए।
4. Status में **Categories synced.** होने तक रुकें। यदि offline/error हो तो category local device में retained होगी; Main Statement → Sync categories दबाकर retry करें।
5. Logout/login या दूसरी browser/device session में same user से login करके नई category देखें। अलग test user में वह custom category नहीं होनी चाहिए।
6. Category cash flow report में credit/debit/net values और statement filter पर click करके मिलान करें। Export filtered CSV को Excel में खोलकर selected rows देखें। Cash flow report accounting profit/loss नहीं है।
7. Half-page (A5 content on A4), 58mm, 85mm thermal, statement और Udhaar print preview पहले जैसे होने चाहिए। अपने real printer पर test print लें। User profile और stamp अलग-अलग test accounts में देखें।
8. Test entries backup के बाद ही delete करें। Actual customer records/test production data का उपयोग न करें।

## Step 4: Android APK
1. GitHub repo → Actions → **Build installable test APK** → Run workflow → main → Run workflow.
2. Green successful run → Artifacts → MyCashbook-Pro-V102-Test-APK. ZIP extract करें; app-debug.apk test device में install करें।
3. Signed production update के लिए Actions → **Build signed release APK**. पुरानी signing key secrets (ANDROID_KEYSTORE_BASE64, ANDROID_STORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD) वही होने चाहिए। इन secrets को public repository में upload न करें।
4. Successful run → MyCashbook-Pro-V102-Signed-APK → app-release.apk.
5. Existing installed APK पर update के लिए signing certificate same होना ज़रूरी है। Test/debug build और production signed build को interchangeable न समझें। Package ID com.mycashbook.pro unchanged है।
6. APK का UI phone-specific है: balance hero, bottom navigation, touch buttons; website अलग दिखेगी।

## Step 5: Windows EXE
1. GitHub Actions → **Build Windows installer** → Run workflow → main.
2. Successful run के Artifacts में My-Cashbook-Pro-V102-Windows-Setup download करें।
3. Extract करें और NSIS setup .exe install करें। Existing identifier com.mycashbookpro.csc.desktop वही है; installer version 102.0.0 है।
4. Desktop में permanent left navigation, compact dashboard, side-by-side category insights (wide window) और keyboard shortcuts: Alt+H Home, Alt+C Credit, Alt+D Debit, Alt+S Statement, Alt+R Receipt. Modal, text field या locked/login screen पर shortcuts intentionally disabled हैं।
5. Existing app का backup पहले रखें। Native printer और WebView behavior machine पर verify करें।

## Rollback
If category cloud sync or a core feature fails, do not overwrite or delete any user sheet. Revert the website commit to your saved V101 source and select the older Apps Script deployment version (same URL). Google Sheet content does not need a destructive migration. Older installed native programs are not downgraded automatically; preserve the working installer and data. New custom categories are stored using the existing V93 per-account property key, so the old backend can still read them.

## Scope notes
Three interfaces share one source and account database rather than maintaining three copies of the transaction engine. Category additions are additive across devices; they never rewrite old transaction categories. A maximum of 100 stored custom categories/3000 serialized characters is inherited from the existing V93 server. Browser uses existing CDN dependencies; APK and Windows builds bundle UI packages locally when installed by npm. Internet is still needed for Google sign-in and cloud sync. The older offline/save journal remains, not a new fully offline accounting database.
