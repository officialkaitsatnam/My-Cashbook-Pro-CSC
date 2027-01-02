# My Cashbook Pro CSC · V120.0.0

[अपडेट का तरीका](V120-UPDATE-HI.md) · [टेस्ट और सीमाएँ](V120-TEST-REPORT.md)

Windows EXE और GitHub Pages के वेब ऐप का नया वर्ज़न V120 है। दोनों में एक ही हल्की नीली थीम, बाईं ओर मेन्यू और कॉम्पैक्ट स्क्रीन हैं। पहले से चुनी हुई थीम बदलने के लिए Home → Custom Home → Theme colour खोलें।

| प्लेटफ़ॉर्म | वर्ज़न | क्या करना है |
| --- | --- | --- |
| वेब URL | V120 | मौजूदा Pages साइट की फाइलें अपडेट करें |
| Windows | V120 | GitHub Actions में Build Windows installer चलाएँ |
| Android | V119 | मौजूदा APK रखें। नीचे का मेन्यू पहले जैसा है |
| मुख्य Apps Script | V119 | V119 पहले से लगा है तो उसे रहने दें |
| निजी Gmail Bank Sync | अपरिवर्तित | पुरानी सेटिंग और ट्रिगर रखें |

## इस्तेमाल

- Main menu से बाईं पट्टी छोटी या बड़ी करें। कम चौड़ाई पर ऊपर बाईं ओर ☰ दबाएँ।
- Home → Statement → Udhaar → +/− Add Entry → Bank Dashboard → Profile → Logout का क्रम रखा गया है। Add Entry से Credit, Debit या Udhaar चुनें।
- Home में आँख का बटन बैलेंस दिखाता या छिपाता है। Statement में कैटेगरी, प्रिंट लेआउट और सॉर्ट के विकल्प साथ हैं।
- V119 के प्रिंट प्रीव्यू, 80/85 mm और आधे पेज की रसीदें तथा खाते के अनुसार JSK नंबर बरकरार हैं।

## प्रोजेक्ट की जाँच

Node.js और npm के साथ प्रोजेक्ट की मूल डायरेक्टरी में `npm install` और `npm test` चलाएँ। `node desktop/prepare.cjs` Windows की वेब फाइलें और `npm run build` Android की वेब फाइलें तैयार करता है। मूल इंस्टॉलर अलग GitHub Actions वर्कफ़्लो से बनते हैं। वेब और Windows की रिलीज़ `package.json` के `version` से और Android व सर्वर की रिलीज़ `cashbook` से जाँची जाती हैं।

अपनी निजी बैंक कुंजी, साइनिंग कुंजी, पासवर्ड, ग्राहक रिकॉर्ड और व्यक्तिगत बैंक संदेश रिपॉजिटरी में अपलोड न करें।
