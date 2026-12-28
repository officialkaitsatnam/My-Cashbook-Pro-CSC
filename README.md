# My Cashbook Pro CSC · V115.0.0

**पहले [V115-UPDATE-GUIDE.md](V115-UPDATE-GUIDE.md) पढ़ें।** इसमें पुराना डेटाबेस रखते हुए मुख्य Apps Script, Gmail sync और GitHub को अपडेट करने का क्रम दिया है। यह Web, Android और Windows का पूरा सोर्स पैकेज है। लॉगिन से पहले पुरानी कॉपीराइट लाइन जानबूझकर रखी गई है। ऐप के अंदर और बिल्ड में V115 दिखता है।

- CSC Receipt में एक बार कन्फर्म करने पर Cash और UPI पेमेंट Main Statement में और बाकी रकम Udhaar में जाती है। CSC ग्राहक लिंक करना वैकल्पिक है।
- Home पर Search records, Custom Home, पाँच थीम और Notification Center हैं। Total Credit, Total Debit और Closing Balance बने हुए हैं।
- Profile में ऑटो लॉक, Smart Tools में नोट गिनने की सुविधा और Profit Report में अनुमानित लाभ देखें।
- पुराने पेमेंट, प्रिंट और स्टेटमेंट का इस्तेमाल जारी रख सकते हैं। इस अपडेट में SMS पढ़ने की नई अनुमति नहीं जोड़ी गई है।

Run `npm test` to run the isolated checks. See [V115-TEST-REPORT.md](V115-TEST-REPORT.md) for coverage and limits. The GitHub Actions workflows build the Android APK and Windows installer. Never commit passwords, signing files, imports containing customer data, or private Gmail settings.
