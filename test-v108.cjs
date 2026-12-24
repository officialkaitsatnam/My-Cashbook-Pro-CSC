const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
let n=0;
function t(name,f){f();console.log('V108 PASS '+name);n++;}
const html=fs.readFileSync('index.html','utf8');
const ui=html.match(/<script id="v107-bank-ui">([\s\S]*?)<\/script>/)[1];
const cfg=JSON.parse(fs.readFileSync('capacitor.config.json'));
const forbidden=/android\.permission\.(READ_SMS|RECEIVE_SMS|SEND_SMS|RECEIVE_MMS|RECEIVE_WAP_PUSH|READ_CALL_LOG|WRITE_CALL_LOG|PROCESS_OUTGOING_CALLS)/;
t('Same Android identity; V108 web/package manifest version',()=>{
 assert.equal(cfg.appId,'com.mycashbook.pro');
 assert.equal(require('./package.json').version,'114.0.0');
 assert.match(html,/V114\.0\.0/);
 assert.match(fs.readFileSync('manifest.json','utf8'),/114/);
});
t('Native generation has no scanner on fresh or legacy Android trees',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cashbook-v108-'));
 try{
  const main=path.join(tmp,'android/app/src/main'),java=path.join(main,'java/com/mycashbook/pro');
  fs.mkdirSync(java,{recursive:true});fs.mkdirSync(path.join(tmp,'native'));
  fs.copyFileSync('native/DeviceTools.java',path.join(tmp,'native/DeviceTools.java'));
  for(const f of ['MainActivity.java','BankShare.java','SmartCapture.java'])fs.copyFileSync('native/'+f,path.join(tmp,'native',f));
  fs.copyFileSync('native/BankSms.java',path.join(tmp,'native/BankSms.java'));
  const mf=path.join(main,'AndroidManifest.xml');
  const gf=path.join(tmp,'android/app/build.gradle');
  for(const legacy of [false,true]){
   fs.writeFileSync(mf,'<manifest xmlns:android="http://schemas.android.com/apk/res/android"><uses-permission android:name="android.permission.INTERNET"/>'+(legacy?'<uses-permission android:name="android.permission.READ_SMS" /><uses-permission-sdk-23 android:name="android.permission.RECEIVE_SMS"/><uses-permission android:name="android.permission.READ_CALL_LOG"/>':'')+'<application><activity android:name=".MainActivity" android:exported="true"></activity></application></manifest>');
   fs.writeFileSync(gf,'android {}');
   if(legacy)fs.writeFileSync(path.join(java,'BankSms.java'),'stale scanner');
   for(let i=0;i<2;i++)cp.execFileSync(process.execPath,[path.resolve('scripts/native.cjs')],{cwd:tmp});
   const manifest=fs.readFileSync(mf,'utf8');
   assert.doesNotMatch(manifest,forbidden);
   assert.match(manifest,/USE_BIOMETRIC/);assert.match(manifest,/BLUETOOTH_CONNECT/);
   assert.equal((manifest.match(/USE_BIOMETRIC/g)||[]).length,1);
   assert.ok(!fs.existsSync(path.join(java,'BankSms.java')));
   const activity=fs.readFileSync(path.join(java,'MainActivity.java'),'utf8');
   assert.match(activity,/registerPlugin\(DeviceTools.class\)/);assert.doesNotMatch(activity,/BankSms/);
   assert.equal((fs.readFileSync(gf,'utf8').match(/androidx.biometric:biometric/g)||[]).length,1);
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
t('Bank Sync remains manual paste plus Gmail connection and explicit approval',()=>{
 assert.match(ui,/manual\.open=false/);assert.match(ui,/source:'manual'/);assert.match(ui,/crypto\.subtle\.digest\('SHA-256'/);
 assert.match(ui,/upload\(who,'manual',\[x\]\)/);
 assert.match(ui,/v107Key/);assert.match(ui,/v107List/);assert.match(ui,/v107Review/);assert.match(ui,/confirmDistinct:true/);
 assert.doesNotMatch(ui,/BankSms|scanSms|autoCycle|autoPost|autoScan|auto:true|requestPermissions/);
 assert.match(ui,/All detected entries require your review/);
});
t('Both APK workflows gate upload on final artifact permission audit',()=>{
 const debug=fs.readFileSync('.github/workflows/build-test-apk.yml','utf8'),release=fs.readFileSync('.github/workflows/build-signed-apk.yml','utf8'),check=fs.readFileSync('scripts/check-apk-permissions.sh','utf8');
 for(const [wf,apk] of [[debug,'android/app/build/outputs/apk/debug/app-debug.apk'],[release,'app-release.apk']]){
  const gate=wf.indexOf('bash scripts/check-apk-permissions.sh '+apk);
  assert.ok(gate>0&&gate<wf.indexOf('actions/upload-artifact'));
 }
 assert.match(check,/dump permissions/);assert.match(check,/dump xmltree/);assert.match(check,/READ_SMS/);assert.match(check,/BIND_NOTIFICATION_LISTENER_SERVICE/);assert.match(check,/BIND_ACCESSIBILITY_SERVICE/);assert.match(check,/exit 1/);
});
console.log(n+' V108 test groups passed.');
