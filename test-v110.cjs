const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),gs=fs.readFileSync('Code.gs','utf8');
const c=vm.createContext({});vm.runInContext(gs,c);
// Canonicalize CRLF only; all other bytes remain protected by the baseline hashes.
const digest=x=>crypto.createHash('sha256').update((Buffer.isBuffer(x)?x.toString('utf8'):x).replace(/\r\n/g,'\n'),'utf8').digest('hex');
const slice=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert.ok(start>=0&&end>start);return s.slice(start,end)};
let count=0;const t=(label,fn)=>{fn();count++;console.log('V110 PASS '+label)};
t('V109 receipt modal, thermal 80/85/A5 renderer, print function and native printing content unchanged (LF-normalized)',()=>{
 const parts=[
 [slice(html,'<div class="modal fade" id="cbV55ReceiptModal"','<!-- v56 Feature 1'),'4fb63b5adc2a3ce6755af6f1c6db34a6b7581030f54992d08f7e8b4f8fdf7a15'],
 [slice(html,'  window.cbV55PrintReceipt = function(mode) {','  window.cbV55OpenPartySummary = function() {'),'95faa14efea1da3a19df063a20d8303e7fcd9790c1436d81efd3836c25e230d1'],
 [html.match(/<script id="cb87-print">([\s\S]*?)<\/script>/)[1],'ecaf9b04b22f6be45f2d3abfe546ccfe3a83ae169511c0265be449bb72f76896'],
 [html.match(/window\.v92Receipt=function\(r,size\)[^\n]+/)[0],'85f4df0fda032fde488dc4eb19aff6d28d56719f44bfc72f258c6cc8156d4c07'],
 [fs.readFileSync('native/DeviceTools.java'),'385d6efc7d9b0da44928aef207ab7c0cb240a4469ef75544fb786517337afe2d']];
 for(const [part,expected] of parts)assert.equal(digest(part),expected);
});
t('Private Gmail helper with V115 summary (LF-normalized)',()=>assert.equal(digest(fs.readFileSync('bank-sync/GmailBankSync.gs')),'78467aed3ba01f70aa577f8863a4a1fb119e70783ab0116389b7874ccf9188a8'));
const records=Array.from({length:840},(_,i)=>({row:i+2,data:{id:'B107-'+i.toString(16).padStart(64,'0'),bank:i%2?'HDFC':'SBI',direction:i%3?'CREDIT':'DEBIT',paise:5000+(i%31),date:'2026-12-'+String(1+(i%28)).padStart(2,'0'),last4:i%5?'1234':'',refHash:i%7===0?'shared-ref':'',refEnd:'',status:i%7===1?'ignored':i%5?'pending':'posted',created:i,origins:[{type:'gmail'}]}}));
t('Indexed duplicate candidates exactly match the original full scan, including reference and ignored cases',()=>{
 const candidates=c.v110BankCandidates_(records);
 for(const x of records)assert.equal(c.v107Public_(x,candidates(x)).possibleDuplicate,c.v107Public_(x,records).possibleDuplicate);
});
t('Multiple bank filters keep original page and duplicate rules',()=>{
 for(const status of ['pending','posted','ignored','all','history']){
  const result=c.v109BankList_(records,{status,offset:40});
  for(const item of result.items){const a=records.find(x=>x.data.id===item.id);assert.equal(item.possibleDuplicate,c.v107Public_(a,records).possibleDuplicate);}
 }
});
t('Only read-only bank list has shorter lock wait; mutations retain full original lock',()=>{
 let waits=[];c.LockService={getScriptLock:()=>({waitLock:n=>{waits.push(n);throw Error('busy')}})};
 for(const action of ['v107List','v107Review','v107GmailIngest','v107Key'])assert.throws(()=>c.v107Bank_({},action),/busy/);
 assert.deepEqual(waits,[6000,20000,20000,20000]);
});
t('No new sensitive Android permissions, package identity and web/Windows versions match with Android held at V119',()=>{
 assert.equal(require('./package.json').version,'120.0.0');
 assert.equal(require('./manifest.json').version,'120.0.0');
 assert.equal(require('./capacitor.config.json').appId,'com.mycashbook.pro');
 assert.equal(require('./desktop/src-tauri/tauri.conf.json').version,'120.0.0');
 assert.equal(require('./desktop/src-tauri/tauri.conf.json').identifier,'com.mycashbookpro.csc.desktop');
 assert.match(fs.readFileSync('.github/workflows/build-test-apk.yml','utf8'),/versionCode 120/);
 assert.doesNotMatch(fs.readFileSync('native/BankSms.java','utf8'),/READ_SMS|RECEIVE_SMS|PluginMethod/);
});
t('Payment QR saved explicitly in the original account-scoped settings; invalid link blocked',()=>{
 assert.match(html,/window\.cbV110SaveUpi = function/);
 assert.match(html,/confirm\("Save "\+upi/);
 assert.match(html,/cb83Storage\.setItem\(UPI_KEY,upi\)/);
 assert.match(html,/if \(!\/\^\[A-Za-z0-9\._-\]/);
 assert.match(html,/await navigator\.clipboard\.writeText\(uri\)/);
});
t('Navigation suppresses duplicate reads only; manual/write refresh paths unchanged',()=>{
 assert.match(html,/!v110StatementLoading\(\) && \(statementLoadedKey/);
 assert.match(html,/navigationOnly && \(v110UdhaarFlight/);
 assert.match(html,/function syncUdhaarFromCloud\(toast, navigationOnly\)/);
 assert.match(html,/loadData\(\);syncUdhaarFromCloud\(true\)/);
});
t('Login gate inert background and screen-only layout updates with no receipt-print rules',()=>{
 const style=html.match(/<style id="v110-screen">([\s\S]*?)<\/style>/)[1];
 assert.match(style,/@media screen/);
 assert.doesNotMatch(style,/cbV55ReceiptModal|v92Receipt|@media print/);
 assert.match(html,/shell\.inert=locked/);
 assert.match(html,/shell\.setAttribute\('aria-hidden','true'\)/);
 assert.match(html,/grid\.insertBefore\(action,grid\.children\[5\]/);
});
console.log(count+' V110 test groups passed.');
