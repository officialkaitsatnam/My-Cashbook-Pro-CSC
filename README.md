# My Cashbook Pro CSC · V117.0.0

[हिंदी अपडेट गाइड](V117-UPDATE-GUIDE.md) · [वीडियो की समीक्षा और टेस्ट](V117-TEST-REPORT.md)

V117 वेब, Android और Windows का पूरा सोर्स पैकेज है। इसमें V116 का Bank Alerts और V115 का बिल, स्टॉक, उधार और पेमेंट का संयुक्त हिसाब शामिल है।

- Home पर महीने का Closing Balance, Total Credit और Total Debit दिखता है। आज के हिसाब में पिछले महीने से आगे आया Opening Balance नहीं जुड़ता।
- Main Statement में Credit और Debit पूरे लोड किए हुए महीने में खोजते हैं। Clear filters से सभी फ़िल्टर हटते हैं।
- Bank Alerts में My alerts और Demo data अलग हैं। पहले से दर्ज भुगतान के लिए Find existing entry इस्तेमाल करें। बैंक अलर्ट का कुल और Main Statement का कुल अलग हो सकता है।
- Customer Receipt History में खोजें और बिल पर टैप करके खोलें। Daily Receipts और Monthly Receipts बिल के समय का Cash, UPI और उधार दिखाते हैं।
- असली बैंक SMS, ईमेल, import key, पासवर्ड, keystore या ग्राहक की निजी फ़ाइलें सार्वजनिक रिपॉज़िटरी में न डालें।

## डेवलपर जाँच

प्रोजेक्ट के सबसे ऊपर वाले फ़ोल्डर में npm test चलाएँ। npm install के बाद npm run build से Android के वेब एसेट और node desktop/prepare.cjs से Windows के एसेट तैयार होते हैं। इनसे इंस्टॉलर बनाने के लिए .github/workflows में तीन मौजूदा GitHub Actions हैं। V115 और V116 की गाइड पिछले संस्करणों के संदर्भ के लिए हैं। नया अपडेट V117-UPDATE-GUIDE.md से शुरू करें।
