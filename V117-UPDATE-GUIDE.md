# My Cashbook Pro V117 · अपडेट कैसे करें

## 1. पहले अपना डेटा जाँचें

- पुराने ऐप में Sync Center और Bank Alerts → Failed sync खोलें। जिन एंट्री की पुष्टि बाकी है उन्हें दोबारा डालने से पहले Main Statement से मिलाएँ।
- मौजूदा GitHub सोर्स, मुख्य Apps Script और Sheet का निजी बैकअप रखें। फोन से ऐप या उसका डेटा न हटाएँ।
- यह ZIP GitHub में डालने वाला पूरा सोर्स है। फोन में लगाने की APK GitHub Actions से बनेगी।

## 2. कौन सी Apps Script बदलें

| अभी कौन सा सेटअप चल रहा है | क्या करना है |
|---|---|
| V116 का मुख्य Code.gs पहले ही Deploy कर चुके हैं | मुख्य Code.gs पहले जैसा है। दोबारा Deploy करने की जरूरत नहीं है। |
| वीडियो वाले V115 से सीधे V117 पर आ रहे हैं और अभी V115 का मुख्य Code.gs चल रहा है | ZIP में सबसे ऊपर की Code.gs पुरानी **मुख्य Cashbook Web App** में अपडेट करें। नीचे दिए तरीके से उसी deployment का नया version बनाएँ। |
| V115 या V116 का निजी Gmail helper चल रहा है | bank-sync/GmailBankSync.gs, appsscript.json, Script Properties और पुराने syncBankGmail ट्रिगर को वैसे ही रखें। |

मुख्य स्क्रिप्ट अपडेट करते समय अपनी मौजूदा Sheet ID और निजी सेटिंग पहले जाँचें। यदि आपने कोड में कोई निजी बदलाव किए हैं तो उन्हें बनाए रखें। Save करें। Deploy → Manage deployments → मौजूदा Web App → पेंसिल → Version → New version → Deploy चुनें। पुरानी /exec URL रखें। मुख्य Code.gs को Gmail वाले प्रोजेक्ट में न डालें।

## 3. GitHub पर सही जगह अपलोड करें

1. ZIP को Extract करें। उसी फ़ोल्डर के अंदर index.html, Code.gs और package.json मिलेंगी। GitHub पर अपनी My-Cashbook-Pro-CSC रिपॉज़िटरी खोलें।
2. निकाली हुई फ़ाइलें और फ़ोल्डर उसी स्तर पर अपडेट करें जहाँ पुरानी index.html है। पूरी ZIP या उसके नाम वाला एक अतिरिक्त फ़ोल्डर अपलोड करने की जरूरत नहीं है।
3. .github/workflows, bank-sync, desktop, native और scripts की फ़ाइलें अपने सही फ़ोल्डर में रखें। छिपी हुई .github, .gitattributes और .gitignore भी जाँचें। खासकर GmailBankSync.gs, parser.js और appsscript.json सिर्फ bank-sync के अंदर हैं।
4. मोबाइल से अलग-अलग फ़ाइलें अपलोड करें तो पहले GitHub पर सही फ़ोल्डर खोलें। पुरानी test फ़ाइलों को भी नई ZIP से अपडेट करें। एक ही संस्करण की फ़ाइलें साथ में Commit करें।
5. GitHub Pages का deployment पूरा होने पर वेब पेज रिफ्रेश करें। लॉगिन के बाद Home या Profile में V117 जाँचें। आपके पहले से तय लॉगिन कॉपीराइट में V114.0. का टेक्स्ट जस का तस है।

## 4. APK या Windows EXE बनाएँ

GitHub → Actions में नीचे से सही workflow चुनें। Run workflow के बाद हरा टिक आने पर उसी रन में Artifacts खोलें और डाउनलोड की हुई फ़ाइल Extract करें।

| ज़रूरत | Workflow | मिलने वाला आर्टिफैक्ट |
|---|---|---|
| Android टेस्ट | Build installable test APK | MyCashbook-Pro-V117-Test-APK |
| पुरानी signed APK का अपडेट | Build signed release APK | MyCashbook-Pro-V117-Signed-APK |
| Windows इंस्टॉलर | Build Windows installer | My-Cashbook-Pro-V117-Windows-Setup |

पुरानी APK पर सीधे अपडेट के लिए वही package और वही signing key चाहिए। नए टेस्ट रन की debug key अलग हो सकती है। अगर फोन अपडेट रोकता है तो पहले signing और बैकअप जाँचें। Play Protect चालू रखें। निजी signing key सिर्फ GitHub Secrets में रखें।

## 5. बिना असली लेनदेन के जाँचें

1. Home → Bank Alerts में ऊपर **Demo data** चुनें। Import alert → Use sample message → Preview alert → Save pending & preview करके नमूने को देखें। Edit या Confirm locally से डेमो में ही जाँचें। बाहर आने पर My alerts चुनें।
2. Main Statement में माह चुनकर Debit, Credit और कोई कैटेगरी चुनें। Clear filters से सभी पंक्तियाँ वापस मिलनी चाहिए। शुरू में केवल कुछ पंक्तियाँ दिखें तो Show All खोलें। Last Month पिछला महीना लाता है। साल के लिए अलग वार्षिक रिपोर्ट खुलती है।
3. नई एंट्री में 240+59 लिखें। ₹299.00 दिखेगा। टेस्ट के बाद Cancel करें। अधूरी गणना सेव नहीं होनी चाहिए।
4. Customer Receipt History में ग्राहक या सेवा खोजें। पुराने बिल पर टैप करके जाँचें। पीरियड रिपोर्ट में बिल बनाते समय का बकाया दिखता है। बाद में वसूली की स्थिति के लिए Udhaar Statement देखें।
5. Profile → Security में Test fingerprint चलाएँ। फिंगरप्रिंट लॉगिन के लिए पहले से लिंक फोन पर मोबाइल नंबर खाली रखें या उसी खाते का पूरा नंबर डालें। जाँच पूरी होने तक टाइप करने का इंतज़ार करें।
6. WhatsApp रिमाइंडर के प्रीव्यू में UPI ID, रकम और ग्राहक जाँचें। Share QR + reminder से फोन का शेयर मेनू खुलेगा। अगर कैप्शन साथ न जाए तो Copy message इस्तेमाल करें। WhatsApp text केवल संदेश भेजने का विकल्प है।

## 6. असली Bank Alerts का उपयोग

- My alerts में ईमेल का स्कैन आपके निजी Gmail प्रोजेक्ट के टाइम ट्रिगर से होता है। आम सेटअप में लगभग हर 15 मिनट पर जाँच होती है। Refresh अभी तक मिले अलर्ट दिखाता है। हर ईमेल की पहचान की गारंटी नहीं है।
- SMS के लिए Messages → Share → My Cashbook Pro या Import alert इस्तेमाल करें। इस संस्करण में फोन का SMS इनबॉक्स बैकग्राउंड में पढ़ने की अनुमति नहीं जोड़ी गई है। OTP, PIN या पूरा खाता नंबर साझा न करें।
- Home पर “to review” में Pending और Failed sync दोनों शामिल हैं। बैंक अलर्ट का कुल अधूरी पुष्टि वाले अलर्ट भी गिनता है। इसे बैंक का वास्तविक बैलेंस न मानें।
- भुगतान Main Statement में पहले से है तो Review → Find existing entry → मिलान जाँचें → Confirm match करें। नई एंट्री केवल सही राशि, तारीख और दिशा जाँचकर Confirm करें।
- जवाब न मिलने पर पहले Check status चलाएँ। फिर भी पुष्टि न हो तो उसी रिकॉर्ड से Retry करें। अलग से नई एंट्री बनाने पर दोहरी गिनती हो सकती है।
