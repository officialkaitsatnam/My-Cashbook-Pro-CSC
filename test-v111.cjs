const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'), os=require('node:os'), path=require('node:path'), cp=require('node:child_process');
const html=fs.readFileSync('index.html','utf8'),gs=fs.readFileSync('Code.gs','utf8');
const script=id=>html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const parse=vm.createContext({});vm.runInContext(script('v107-bank-parser'),parse);
vm.runInContext(script('v111-bank-parser'),parse);
let count=0;const t=(name,fn)=>{fn();count++;console.log('V111 PASS '+name);};
const norm=x=>JSON.parse(JSON.stringify(x));
const meta=bank=>({bank,date:'2026-12-12',source:'manual',sourceId:'s'.repeat(64)});
t('HDFC and SBI template SMS recognition, exact date and amount, no full account number',()=>{
 let h=parse.v111ParseBankText('Rs.345.67 is debited from your account ending 1234 towards VPA shop@upi on 12-12-26. UPI transaction reference no.: 123456789012.',meta('HDFC'));
 assert.equal(h.direction,'DEBIT');assert.equal(h.paise,34567);assert.equal(h.last4,'1234');assert.equal(h.reference,'123456789012');
 let s=parse.v111ParseBankText('Your A/C XXXXX987654 has credit for RICBC 1234567890 of Rs 1,100.00 on 12/12/26. Avl Bal Rs 22,329.55.-SBI',meta('SBI'));
 assert.equal(s.direction,'CREDIT');assert.equal(s.paise,110000);assert.equal(s.last4,'7654');assert.equal(s.date,'2026-12-12');assert.equal(s.reference,'');assert.doesNotMatch(JSON.stringify(s),/987654|22,329/);
});
t('Wrong user-selected date, ambiguous and failed/OTP messages rejected',()=>{
 assert.equal(parse.v111ParseBankText('Rs.100 is debited from your account ending 1234 on 11-12-26.',meta('HDFC')),null);
 assert.equal(parse.v111ParseBankText('Your OTP is 123456 for INR 100.',meta('SBI')),null);
 assert.equal(parse.v111ParseBankText('INR 100 not debited from A/c XX1234',meta('SBI')),null);
 assert.equal(parse.v111ParseBankText('Rs 100 debited from account ending 1234 and Rs 200 credited.',meta('HDFC')),null);
});
t('Share hints are optional; date is never guessed, ambiguous banks/dates blank',()=>{
 assert.deepEqual(norm(parse.v111ShareHints('HDFC: Rs 100 debited on 12-12-26')), {bank:'HDFC',date:'2026-12-12'});
 assert.equal(parse.v111ShareHints('SBI credit alert').date,'');
 assert.equal(parse.v111ShareHints('SBI HDFC on 12/12/26 on 13/12/26').date,'');
 assert.equal(parse.v111ShareHints('SBI HDFC on 12/12/26').bank,'');
});
t('Native share is explicit one-shot volatile text, no SMS or notification API',()=>{
 const native=fs.readFileSync('native/BankShare.java','utf8'),activity=fs.readFileSync('native/MainActivity.java','utf8'),ui=script('v111-share-ui');
 assert.match(native,/Intent.ACTION_SEND/);assert.match(native,/Intent.EXTRA_TEXT/);assert.match(native,/intent.removeExtra/);assert.match(native,/pending = null/);assert.match(native,/120000/);
 assert.doesNotMatch(native,/READ_SMS|RECEIVE_SMS|ContentResolver|SharedPreferences|NotificationListenerService|AccessibilityService|BroadcastReceiver/);
 assert.match(activity,/registerPlugin\(BankShare.class\)/);assert.match(activity,/onNewIntent/);assert.match(ui,/v111BankShareReady/);assert.match(ui,/v106ReceiptContext/);
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cashbook-v111-'));
 try{
  const main=path.join(tmp,'android/app/src/main'),java=path.join(main,'java/com/mycashbook/pro');
  fs.mkdirSync(java,{recursive:true});fs.cpSync('native',path.join(tmp,'native'),{recursive:true});
  const mf=path.join(main,'AndroidManifest.xml');fs.writeFileSync(mf,'<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application><activity android:name=".MainActivity" android:exported="true" android:launchMode="singleTask"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>');
  fs.writeFileSync(path.join(tmp,'android/app/build.gradle'),'android {}');
  for(let i=0;i<2;i++)cp.execFileSync(process.execPath,[path.resolve('scripts/native.cjs')],{cwd:tmp});
  const m=fs.readFileSync(mf,'utf8');assert.equal((m.match(/android.intent.action.SEND/g)||[]).length,1);assert.match(m,/android.intent.action.MAIN/);assert.match(m,/text\/plain/);assert.doesNotMatch(m,/READ_SMS|RECEIVE_SMS|BIND_NOTIFICATION|BIND_ACCESSIBILITY/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
const c=vm.createContext({});vm.runInContext(gs,c);
const books=new Map(),waits=[];let writes=0,flushes=0;
function sheet(){const data=[];return {data,getLastRow:()=>data.length,getRange:(r,col,n)=>({getValue:()=>data[r-1],getValues:()=>data.slice(r-1,r-1+n).map(x=>[x]),setValue:x=>{writes++;data[r-1]=x;}}),hideSheet(){}};}
function book(id){if(!books.has(id)){const sheets=new Map();books.set(id,{sheets,getSheetByName:n=>sheets.get(n)||null,insertSheet:n=>{assert.equal(n,'Accounts_V111');const sh=sheet();sheets.set(n,sh);return sh;}});}return books.get(id);}
c.SpreadsheetApp={openById:book,flush:()=>flushes++};c.Utilities={formatDate:()=> '2026-12-22'};
c.LockService={getScriptLock:()=>({waitLock:n=>waits.push(n),releaseLock(){}})};
c.saveTransaction_=()=>{throw Error('Main Statement must not be touched');};
const accountId=n=>'A111-00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const moveId=n=>'M111-00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const add=(id,name,kind,bank,last4,opening)=>({op:'add',id:accountId(id),name,kind,bank,last4,opening,date:'2026-12-01'});
const transfer=(id,from,to,paise)=>({op:'transfer',id:moveId(id),from:accountId(from),to:accountId(to),paise,date:'2026-12-12',note:'Own account transfer'});
function auth(book){c.cb83Account_={id:'USR-'+book,book};}
t('Accounts API denies no session and read-only list creates no sheet',()=>{
 c.cb83Account_=null;assert.throws(()=>c.v111Accounts_({op:'list'}),/Authentication required/);
 auth('A');assert.deepEqual(norm(c.v111Accounts_({op:'list'}).accounts),[]);assert.equal(book('A').sheets.size,0);assert.equal(waits.at(-1),6000);
});
t('Account creation is exact-paise, idempotent and only masked bank identity',()=>{
 let a=add(1,'HDFC savings','bank','HDFC','1234',100000);
 c.v111Accounts_(a);let w=writes;c.v111Accounts_(a);assert.equal(w,writes);
 assert.throws(()=>c.v111Accounts_({...a,name:'Different'}),/different details/);
 c.v111Accounts_(add(2,'Galla','cash','','',50000));
 assert.throws(()=>c.v111Accounts_(add(3,'HDFC duplicate','bank','HDFC','1234',0)),/already exists/);
 assert.throws(()=>c.v111Accounts_(add(4,'Bad','bank','SBI','123456789',0)),/four digits/);
});
t('Transfer conserves total, exact amount, retry does not double-post, same-account and bad date rejected',()=>{
 const p=transfer(1,1,2,12345);let r=c.v111Accounts_(p);assert.deepEqual(norm(r.accounts.map(a=>a.balance)),[87655,62345]);assert.equal(r.accounts.reduce((a,x)=>a+x.balance,0),150000);
 let w=writes;c.v111Accounts_(p);assert.equal(w,writes);assert.equal(waits.at(-1),20000);
 assert.equal(c.v111Accounts_(transfer(2,1,2,12345)).code,'POSSIBLE_DUPLICATE');
 assert.throws(()=>c.v111Accounts_(transfer(3,1,1,100)),/different accounts/);
 assert.throws(()=>c.v111Accounts_({...transfer(3,1,2,100),date:'2026-11-30'}),/start date/);
 assert.throws(()=>c.v111Accounts_(transfer(3,1,2,-100)),/Invalid amount/);
 assert.throws(()=>c.v111Accounts_(transfer(3,1,2,100.5)),/Invalid amount/);
});
t('Explicit signed reconciliation adjustment does not affect ledger; requires reason',()=>{
 const p={op:'adjustment',id:moveId(4),account:accountId(1),date:'2026-12-12',paise:-123,note:'Reconcile bank'};
 let r=c.v111Accounts_(p);assert.equal(r.accounts[0].balance,87532);
 let w=writes;c.v111Accounts_(p);assert.equal(w,writes);
 assert.throws(()=>c.v111Accounts_({...p,id:moveId(5),note:'',paise:1}),/Invalid account text/);
});
t('Users cannot access other books, even with known account IDs; list on second user is empty',()=>{
 auth('B');assert.equal(c.v111Accounts_({op:'list'}).accounts.length,0);
 assert.throws(()=>c.v111Accounts_(transfer(9,1,2,100)),/Account or start date/);
 assert.equal(book('B').sheets.size,0);c.v111Accounts_(add(1,'Second user','cash','','',100));
 assert.equal(c.v111Accounts_({op:'list'}).accounts[0].balance,100);
 auth('A');assert.equal(c.v111Accounts_({op:'list'}).accounts[0].balance,87532);
 assert.ok(flushes>0);
});
t('New register route is authenticated and writes no monthly ledger; UI requires explicit review and confirmation',()=>{
 assert.ok(gs.indexOf('cb83Account_ = cb83Session_(params.sessionToken)')<gs.indexOf('action === "v111Accounts"'));
 assert.doesNotMatch(gs.slice(gs.indexOf('function v111Accounts_(p)')),/saveTransaction_|getDashboardData_|deleteTransaction_/);
 assert.match(script('v107-bank-ui'),/Confirm bank and transaction date, then Detect & queue/);
 assert.match(script('v107-bank-ui'),/Post entry/);assert.match(script('v111-accounts-ui'),/not bank-verified/);
 assert.match(script('v111-accounts-ui'),/not Post/);assert.match(script('v111-accounts-ui'),/attempt.fingerprint/);
});
console.log(count+' V111 test groups passed.');
