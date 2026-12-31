const fs=require('fs');const p='android/app/src/main/';const j=p+'java/com/mycashbook/pro/';fs.copyFileSync('native/DeviceTools.java',j+'DeviceTools.java');fs.rmSync(j+'BankSms.java',{force:true});fs.copyFileSync('native/MainActivity.java',j+'MainActivity.java');fs.copyFileSync('native/BankShare.java',j+'BankShare.java');fs.copyFileSync('native/SmartCapture.java',j+'SmartCapture.java');let m=fs.readFileSync(p+'AndroidManifest.xml','utf8');if(!m.includes('android.permission.USE_BIOMETRIC')) m=m.replace('</manifest>',`<uses-permission android:name="android.permission.USE_BIOMETRIC"/><uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30"/><uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30"/><uses-permission android:name="android.permission.BLUETOOTH_CONNECT"/></manifest>`);m=m.replace(/<uses-permission(?:-sdk-23)?\b[^>]*android:name\s*=\s*["']android\.permission\.(?:READ_SMS|RECEIVE_SMS|SEND_SMS|RECEIVE_MMS|RECEIVE_WAP_PUSH|READ_CALL_LOG|WRITE_CALL_LOG|PROCESS_OUTGOING_CALLS)["'][^>]*\/\s*>/gi,'');const share='<intent-filter><action android:name="android.intent.action.SEND"/><category android:name="android.intent.category.DEFAULT"/><data android:mimeType="text/plain"/></intent-filter>';
let found=false;
m=m.replace(/<activity\b[^>]*android:name\s*=\s*["'](?:\.MainActivity|com\.mycashbook\.pro\.MainActivity)["'][^>]*>[\s\S]*?<\/activity>/,a=>{found=true;return a.includes('android.intent.action.SEND')?a:a.replace('</activity>',share+'</activity>');});
if(!found)throw Error('MainActivity manifest entry missing; cannot install share filter');
fs.writeFileSync(p+'AndroidManifest.xml',m);if(!fs.readFileSync('android/app/build.gradle','utf8').includes('androidx.biometric:biometric')) fs.appendFileSync('android/app/build.gradle',"\ndependencies { implementation 'androidx.biometric:biometric:1.1.0' }\n");

// Keep Android 6 support. The newer Play services OCR manifest requires API 24.
// Gradle's strict version notation prevents a transitive upgrade on API 23.
const gradlePath = 'android/app/build.gradle';
const ocr = 'com.google.android.gms:play-services-mlkit-text-recognition:19.0.1!!';
let gradle = fs.readFileSync(gradlePath, 'utf8');
const previousOcr = /(\bimplementation[ \t]*\(?[ \t]*['"])(?:com\.google\.android\.gms:play-services-mlkit-text-recognition|com\.google\.mlkit:text-recognition):[^'"\r\n]+(?=['"])/g;
if (gradle.search(previousOcr) >= 0) {
  gradle = gradle.replace(previousOcr, (_, start) => start + ocr);
} else {
  gradle += "\ndependencies { implementation '" + ocr + "' }\n";
}
fs.writeFileSync(gradlePath, gradle);
// Let Play services download OCR and QR modules only when needed.
if(!fs.readFileSync('android/app/build.gradle','utf8').includes('com.google.android.gms:play-services-code-scanner'))fs.appendFileSync('android/app/build.gradle',"\ndependencies { implementation 'com.google.android.gms:play-services-code-scanner:16.1.0' }\n");
if(fs.existsSync('android/variables.gradle')){
 let v=fs.readFileSync('android/variables.gradle','utf8');
 v=v.replace(/(minSdkVersion\s*=\s*)(\d+)/,(m,p,n)=>p+Math.max(23,Number(n)));
 fs.writeFileSync('android/variables.gradle',v);
}
