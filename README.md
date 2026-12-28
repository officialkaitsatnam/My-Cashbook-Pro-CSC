# My Cashbook Pro CSC · V116.0.0

**Bank Alerts** को V115 की मौजूदा Cashbook में जोड़ा गया है। Android APK, Windows और वेब के लिए एक ही UI है। पहले [V116 लगाने की गाइड](V116-UPDATE-GUIDE.md) देखें।

- Home → Bank Alerts में HDFC, SBI, Today, Pending, Failed sync, History और Possible duplicates मिलेंगे।
- Import alert से एक SMS या ईमेल की जानकारी जाँचकर Pending में सेव करें। Confirm करने के बाद ही नई Main Statement एंट्री बनती है। पहले से दर्ज UPI पेमेंट को Find existing entry से मिलाएँ।
- My alerts में अपने खाते का डेटा दिखता है। Demo data में केवल प्रैक्टिस होती है।
- मुख्य Code.gs का नया संस्करण उसी मौजूदा Web App पर तैनात करें। V115 का निजी Gmail helper, trigger और manifest वैसे ही रखें। SMS के लिए Share या Paste इस्तेमाल करें।

GitHub पर पूरा प्रोजेक्ट रखें। अपनी key, पासवर्ड, वास्तविक SMS, ईमेल, बैंक स्टेटमेंट या Android signing files अपलोड न करें। GitHub Actions से APK और Windows installer बनते हैं। यह सोर्स पैकेज है।

[टेस्ट और सीमाएँ](V116-TEST-REPORT.md) देखें। V115 की गाइड पुराने वर्जन के संदर्भ के लिए रखी गई है।
