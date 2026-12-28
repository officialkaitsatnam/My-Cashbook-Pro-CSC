// Isolated Apps Script fixtures. Use the production Bank Alerts, ledger and reconciliation functions.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c=vm.createContext({Date});
vm.runInContext(fs.readFileSync('Code.gs','utf8'),c);
const books=new Map(),props=new Map();let lock=0,count=0;
function t(name,fn){fn();assert.equal(lock,0);console.log('PASS V116 '+name);count++;}
function sheet(name){
 const rows=[];return {rows,getName:()=>name,getLastRow:()=>rows.length,getMaxColumns:()=>9,getLastColumn:()=>9,hideSheet(){},
 getRange(r,k,n=1,m=1){let range={getValue:()=>rows[r-1]?.[k-1]??'',getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>rows[r+i-1]?.[k+j-1]??'')),
 setValue(v){(rows[r-1]??=[])[k-1]=v;return range},setValues(vals){vals.forEach((a,i)=>a.forEach((x,j)=>(rows[r+i-1]??=[])[k+j-1]=x));return range},
 createTextFinder(s){return {matchEntireCell(){return this},findNext(){let i=range.getValues().findIndex(a=>a[0]===s);return i<0?null:{getRow:()=>r+i}}}}};return range}};
}
function book(id){if(!books.has(id)){const map=new Map();books.set(id,{getSheetByName:n=>map.get(n)||null,getSheets:()=>[...map.values()],insertSheet(n){assert(!map.has(n));let a=sheet(n);map.set(n,a);return a;},getSpreadsheetTimeZone:()=> 'Asia/Kolkata'});}return books.get(id);}
c.SpreadsheetApp={openById:book,flush(){}};
c.Utilities={getUuid:()=>crypto.randomUUID(),formatDate:(x,t,f)=>f==='HH:mm:ss'?'13:00:00':f==='yyyy-MM-dd'?x.toISOString().slice(0,10):'26/12/2026 01:00 PM'};
c.Session={getScriptTimeZone:()=> 'Asia/Kolkata'};
c.PropertiesService={getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})};
c.LockService={getScriptLock:()=>({waitLock(){assert.equal(lock++,0)},hasLock(){return lock===1},releaseLock(){assert.equal(--lock,0)}})};
c.findHeaderRow_=()=>5;c.recalculateMonthSheet_=()=>{};c.cbCacheBustAll_=()=>{};c.formatUdhaarSheetRows_=()=>{};
c.v113Today_=()=> '2026-12-28';
c.getOrCreateMonthSheet_=(ss,m)=>{let n=c.monthKeyToTabName_(m);let sh=ss.getSheetByName(n)||ss.insertSheet(n);sh.getRange(5,9).setValue('CB Sync ID');return sh;};
c.ensureUdhaarSheet_=ss=>ss.getSheetByName(c.UDHAAR_SHEET_NAME)||ss.insertSheet(c.UDHAAR_SHEET_NAME);
const crypto=require('node:crypto');
const iso='2026-12-28';
Object.assign(c.Utilities,{computeDigest:(algo,s)=>[...crypto.createHash('sha256').update(s).digest()],Charset:{UTF_8:'utf8'},DigestAlgorithm:{SHA_256:'sha256'},formatDate:(v,z,f)=>f==='yyyy-MM-dd'?(v.getTime()>=Date.now()-1000?iso:new Date(+v+19800000).toISOString().slice(0,10)):f==='HH:mm:ss'?'13:00:00':'28/12/2026'});
const auth=n=>c.cb83Account_={id:'USR-'+n,book:n},A=book('A'),ledger=()=>c.v112LedgerRows_(A,'2026-12').rows;
const run=(op,p={})=>c.v116Banking_({op,...p}),list=(filter={},p)=>run('list',{filter,...p});
const h=fs.readFileSync('index.html','utf8'),s=vm.createContext({});
for(const id of ['v107-alert-parser','v111-bank-parser','v116-model']){
 const src=h.split('<script id="'+id+'">')[1];if(src)vm.runInContext(src.split('</script>')[0],s);
}
if(!s.v107ParseAlert)vm.runInContext(h.slice(h.indexOf('function v107ParseAlert(')).split('</script>')[0],s);
const sample='HDFC Bank INR 2,450.00 credited from Ravi Kumar on 2026-12-28 at 11:32 AM. UPI Ref No. 808943210675';
const fields={...s.v116ReadText(sample),channel:'sms'};
const imp=(extra={})=>run('import',{fields:{...fields,...extra}});
const decision=(x,op='post',extra={})=>run(op,{confirmed:true,id:x.id,revision:x.revision,category:'Shop',...extra});
let first,rev;
t('Video example parses amount, time, direction, date, name and UTR',()=>{
 assert.deepEqual(fields,{bank:'HDFC',date:iso,time:'11:32',party:'Ravi Kumar',paise:245000,direction:'CREDIT',last4:'',reference:'808943210675',channel:'sms'});
 assert.equal(s.v116ReadText(sample.replace('11:32 AM','12:32 AM')).time,'00:32');
 assert.equal(s.v116ReadText(sample.replace('11:32 AM','4:09 PM')).time,'16:09');
});
t('SBI bilingual transaction and HDFC debit with masked account',()=>{
 const sb=s.v116ReadText('Your A/C XXXXX882233 has credit for RICBC 121212 212121 of Rs 1,119.15 on 08/12/26. Avl Bal Rs 55,558.00. -SBI खाते में ₹1,119.15 जमा');
 assert.equal(sb.paise,111915);assert.equal(sb.last4,'2233');assert.equal(sb.bank,'SBI');assert.equal(sb.time,'');assert.equal(sb.date,'2026-12-08');assert.equal(sb.reference,'');
 const hd=s.v116ReadText('HDFC Rs.355.01 is debited from your account ending 2345 towards VPA **** on 26-10-26. UPI transaction reference no.: 111199992222.');
 assert.equal(hd.paise,35501);assert.equal(hd.direction,'DEBIT');assert.equal(hd.reference,'111199992222');
});
t('Private codes, declines, bad dates and ambiguous money are blocked',()=>{
 for(const bad of ['OTP 123456 '+sample,'payment failed '+sample,sample+' INR 20 debited',sample.replace('12-28','02-30'),sample+' account 9997776655',sample+' INR 17','Rs.2.222 debited'])assert.throws(()=>s.v116ReadText(bad));
});
t('Authentication, input validation and blank source inbox',()=>{
 assert.throws(()=>list(),/Authentication/);auth('A');
 for(const change of [{paise:0},{party:'=FORMULA()'},{party:'name@upi'},{party:'9876543210'},{paise:2.5},{reference:'invalid'},{channel:'gmail'},{last4:'00000'},{time:'24:00'},{date:'2026-02-30'}])assert.throws(()=>imp(change));
 assert.equal(list().total,0);assert.equal(A.getSheets().length,0);
});
t('Pending import saves only masked fields and no Main entry',()=>{
 first=imp().item;assert.equal(first.status,'pending');assert.equal(first.refEnd,'0675');assert.equal(ledger().length,0);
 assert.ok(!JSON.stringify(A.getSheets()[0].rows).includes(fields.reference));assert.ok(!JSON.stringify(first).includes('refHash'));
 assert.equal(imp().already,true);assert.equal(imp({channel:'email'}).already,true);
 assert.equal(list().total,1);assert.equal(list().totals.credit,245000);
 assert.throws(()=>imp({paise:5000}),/Conflicting/);
});
t('Same Gmail alert merges. Data isolated from another signed-in book',()=>{
 c.v107Import_({items:[{...fields,source:'gmail',sourceId:'example-899888'}]},'gmail');
 const page=list({source:'email'});assert.equal(page.total,1);assert.ok(page.items[0].viaGmail);assert.ok(page.items[0].sources.includes('sms'));
 auth('B');assert.equal(list().total,0);assert.throws(()=>decision(first),/missing/);auth('A');
});
t('Edit pending only, reject stale confirmation and protect saved references',()=>{
 rev=run('edit',{id:first.id,revision:0,fields:{...fields,party:'Shop customer',reference:'',time:'00:10'}}).item;
 assert.equal(rev.refEnd,first.refEnd);assert.equal(rev.revision,1);
 assert.throws(()=>decision(first),/changed/);assert.throws(()=>decision(rev,'post',{confirmed:false}),/confirmation/);
 assert.throws(()=>run('edit',{id:rev.id,revision:1,fields:{...fields,reference:'000011112222'}}),/protected/);
 assert.equal(ledger().length,0);
});
t('Exact-once post under replay with entered IST time and original marker',()=>{
 assert.equal(decision(rev).item.status,'posted');assert.equal(decision(rev).item.status,'posted');
 const a=ledger();assert.equal(a.length,1);assert.equal(a[0].r[8],'CB80-'+first.id);
 assert.equal(a[0].r[3],2450);assert.equal(a[0].r[4],0);assert.match(a[0].r[2],/Shop customer/);
 assert.equal(a[0].r[1].toISOString(),'2026-12-27T18:40:00.000Z');
 assert.throws(()=>run('edit',{id:rev.id,revision:1,fields}),/unposted/);
});
t('Lost acknowledgement after ledger write creates only one debit on retry',()=>{
 const x=imp({bank:'SBI',direction:'DEBIT',reference:'TEST928388',paise:20805}).item;
 const write=c.v107Write_;
 c.v107Write_=(sh,a)=>{if(a.data.status==='posted')throw Error('Response interrupted');write(sh,a);};
 assert.throws(()=>decision(x),/interrupted/);c.v107Write_=write;
 assert.equal(ledger().length,2);assert.equal(list({view:'failed'}).total,1);
 assert.throws(()=>run('edit',{id:x.id,revision:0,fields}),/unposted/);
 const r=decision(x);assert.equal(r.item.status,'posted');assert.equal(ledger().length,2);assert.equal(ledger()[1].r[4],208.05);
 assert.equal(list({view:'failed'}).total,0);
});
t('Failure before ledger write preserves category and permits stable ID retry',()=>{
 const x=imp({reference:'TEST0008',paise:31000}).item,save=c.saveTransaction_;
 c.saveTransaction_=()=>({ok:false,error:'Timeout'});assert.equal(decision(x).ok,false);c.saveTransaction_=save;
 assert.equal(list({view:'failed'}).items[0].category,'Shop');assert.throws(()=>decision(x,'ignore'),/incomplete/);
 assert.equal(decision(x,'post',{category:'Other'}).item.category,'Shop');assert.equal(ledger().length,3);
});
t('Near match requests confirmation. Ignore changes no cashbook totals',()=>{
 const x=imp({reference:'TEST0009'}).item;
 assert.ok(x.possibleDuplicate);assert.equal(decision(x).code,'POSSIBLE_DUPLICATE');
 assert.equal(decision(x,'ignore').item.status,'ignored');assert.equal(list({status:'ignored'}).totals.credit,0);
 assert.equal(ledger().length,3);
});
t('Match existing UPI, never add the same receipt again',()=>{
 const sh=A.getSheetByName('December-2026'),n=sh.getLastRow()+1;
 sh.getRange(n,1,1,9).setValues([[4,iso,'CSC receipt [UPI]',120,0,0,'Shop','CREDIT','CB80-C115-U-test']]);
 const x=imp({reference:'TEST1111',paise:12000}).item;
 const match=c.v114Reconcile_({op:'candidates',alert:x.id}).items[0];assert.ok(match);
 const p={op:'match',confirmed:true,id:'J114-'+crypto.randomUUID(),key:match.key,month:match.month,alert:x.id,bankRevision:0};
 assert.ok(c.v114Reconcile_(p).ok);assert.equal(decision(x).item.status,'matched');
 assert.equal(list({status:'matched'}).total,1);assert.equal(ledger().length,4);
});
t('Inbox search, amount, dates, bank and source apply across all pages',()=>{
 for(let i=0;i<13;i++)imp({date:'2026-12-25',channel:'email',bank:'SBI',party:'Example '+i,reference:'UNIQ'+(4000+i),paise:1100+i});
 const filter={bank:'SBI',source:'email',min:1100,max:1112,from:'2026-12-25',to:'2026-12-25',sort:'high'};
 const r=list(filter);assert.equal(r.total,13);assert.equal(r.totals.credit,14378);assert.equal(r.items.length,10);assert.equal(r.items[0].paise,1112);
 assert.equal(list(filter,{offset:10}).items.length,3);assert.equal(list({q:'4012'}).total,1);assert.equal(list({q:'Customer'}).total,1);
 assert.equal(list({view:'today'}).total,5);
 const id=r.items[0].id;assert.equal(list({view:'failed'},{uncertain:[id]}).total,1);assert.equal(list({view:'failed'}).total,0);
});
t('Dashboard renderer and Apps Script share identical filters. No raw HTML sink or direct SMS permission',()=>{
 assert.equal(String(s.v116Page_),String(c.v116Page_));
 const ui=h.split('<script id="v116-ui">')[1].split('</script>')[0];
 assert.doesNotMatch(ui,/innerHTML|READ_SMS|RECEIVE_SMS|localStorage|console\.log/);
 assert.match(ui,/demo\(\)/);assert.match(ui,/v114Reconcile/);assert.match(ui,/v116Banking/);
 assert.equal(require('./package.json').version,'116.0.0');
});
console.log(count+' V116 groups passed. Isolated fixtures only.');
