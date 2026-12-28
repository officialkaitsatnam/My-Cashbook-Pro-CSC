// Isolated Apps Script fixtures. Use the production checkout, ledger and reconciliation functions.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c=vm.createContext({Date});
vm.runInContext(fs.readFileSync('Code.gs','utf8'),c);
const books=new Map(),props=new Map();let lock=0,count=0;
function t(name,fn){fn();assert.equal(lock,0);console.log('PASS V115 '+name);count++;}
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
c.v113Today_=()=> '2026-12-26';
c.getOrCreateMonthSheet_=(ss,m)=>{let n=c.monthKeyToTabName_(m);let sh=ss.getSheetByName(n)||ss.insertSheet(n);sh.getRange(5,9).setValue('CB Sync ID');return sh;};
c.ensureUdhaarSheet_=ss=>ss.getSheetByName(c.UDHAAR_SHEET_NAME)||ss.insertSheet(c.UDHAAR_SHEET_NAME);
const auth=n=>c.cb83Account_={id:'USR-'+n,book:n},p={op:'checkout',uuid:crypto.randomUUID(),date:'2026-12-26',party:'Customer A',mobile:'9000000000',customer:'new',cash:10000,upi:30000,due:10000,lines:[{name:'Print',qty:2,rate:25500}],discount:1000,utr:'TEST1234'};
const run=x=>c.v115Service_(x),A=book('A'),ledger=()=>c.v112LedgerRows_(A,'2026-12').rows;
t('Session and payment validation before writes',()=>{
 assert.throws(()=>run(p),/Authentication/);auth('A');
 for(const patch of [{party:'=SUM(0)'},{upi:30001},{cash:-1},{discount:0.1},{due:NaN},{lines:[]},{date:'2026-12-25'},{lines:[{qty:-1,rate:100,name:'bad'}]}])assert.throws(()=>run({...p,...patch}));
 assert.equal(A.getSheets().length,0);
});
t('₹500 bill → ₹100 Cash, ₹300 UPI, ₹100 pending with two linked records',()=>{
 let x=run({...p,book:'B'});assert.equal(x.receipt.fields.cbV55RecAmt,'510.00');
 assert.equal(ledger().length,2);assert.equal(ledger()[0].r[3],100);assert.equal(ledger()[1].r[3],300);
 assert.equal(A.getSheetByName(c.UDHAAR_SHEET_NAME).rows[5][4],100);
 assert.equal(c.v113JsonRows_(A,'Receipt_Cloud_V93').length,1);
 assert.equal(Object.keys(c.v113State_(c.v113Rows_(A)).links).length,2);
 assert.equal(book('B').getSheets().length,0);
});
t('Same request and lost response resume are idempotent; mismatches and repeated UTR rejected',()=>{
 run(p);run({op:'resume',uuid:p.uuid});assert.equal(ledger().length,2);
 assert.throws(()=>run({...p,cash:9999,upi:30001}),/different/);
 assert.throws(()=>run({...p,customer:'',uuid:crypto.randomUUID()}),/UTR/);
 assert.equal(run({...p,customer:'',utr:'',uuid:crypto.randomUUID()}).code,'POSSIBLE_DUPLICATE');
});
t('Linked UPI eligible for review, cash excluded, linked lines protected',()=>{
 let find=n=>c.v114LedgerCandidates_(A,{date:p.date,direction:'CREDIT',paise:n},{});
 assert.equal(find(p.upi).length,1);assert.equal(find(p.cash).length,0);
 assert(c.v112SystemRow_(ledger()[1].r));
 assert.throws(()=>c.v112UdhaarGuard_(A,'UDH-115-'+p.uuid,'delete'),/Linked/);
 c.v112UdhaarGuard_(A,'UDH-115-'+p.uuid,'settle');
 assert(!c.saveTransaction_({date:p.date,cb80Id:'CB80-R93-'+p.uuid,credit:500}).ok);
});
t('Crash after first credit resumes once, without changing any earlier bill',()=>{
 const orig=c.saveTransaction_,p2={...p,uuid:crypto.randomUUID(),customer:'',party:'Customer B',utr:'',confirmDistinct:true};
 c.saveTransaction_=(tx,...rest)=>tx.description.includes('[UPI]')?{ok:false,error:'timeout'}:orig(tx,...rest);
 assert.throws(()=>run(p2),/timeout/);c.saveTransaction_=orig;
 assert.equal(ledger().length,3);assert.equal(run({op:'check',uuid:p2.uuid}).status,'pending');assert.equal(run({op:'summary'}).pending.length,1);
 run({op:'resume',uuid:p2.uuid});assert.equal(ledger().length,4);assert.equal(run({op:'summary'}).pending.length,0);
});
t('Full Udhaar, exact cents, cash-only and overpayment',()=>{
 let pay={...p,customer:'',party:'New',utr:'',uuid:crypto.randomUUID(),cash:0,upi:0,due:50000};
 run(pay);assert.equal(ledger().length,4);
 pay={...pay,uuid:crypto.randomUUID(),cash:49999,discount:1001,due:0};run(pay);assert.equal(ledger()[4].r[3],499.99);
 assert.throws(()=>run({...pay,uuid:crypto.randomUUID(),cash:50000}),/match/);
});
t('Search and Gmail status isolated by book and authenticated user',()=>{
 let q={op:'search',month:'2026-12',q:'9000000000'};assert(run(q).total>=2);
 const stats={scanned:3,recognized:2,added:1,merged:0,repeat:1,unmatched:0,unsupported:1,empty:0};
 assert.throws(()=>c.v115Heartbeat_({...stats,scanned:1}));c.v115Heartbeat_(stats);assert.equal(run({op:'summary'}).gmail.added,1);
 auth('B');assert.equal(run({op:'summary'}).gmail,null);assert.equal(run(q).total,0);assert.throws(()=>run({op:'resume',uuid:p.uuid}));auth('A');
});
t('Check and resume respect the user, no rewrites or new customer history on repeat',()=>{
 const n=ledger().length,links=()=>c.v113Rows_(A).length,k=links();
 assert.equal(run({op:'check',uuid:p.uuid}).status,'done');assert.equal(run({op:'check',uuid:crypto.randomUUID()}).status,'missing');
 auth('B');assert.equal(run({op:'check',uuid:p.uuid}).status,'missing');auth('A');
 const x=run({op:'resume',uuid:p.uuid});assert.equal(links(),k);assert.equal(ledger().length,n);
 const h=c.v93Sync_({receipts:[x.receipt]});
 assert.equal(h.receipts.filter(v=>v.bill===x.receipt.bill).length,1);
});
t('Daily headings do not change payment mode or hide other rows',()=>{
 const html=fs.readFileSync('index.html','utf8'),src=html.slice(html.indexOf('    function renderTable(list) {'),html.indexOf('    function openNewEntryModal(type) {'));
 let out='';
 const m=vm.createContext({DEFAULT_VISIBLE_LIMIT:30,document:{getElementById:()=>({style:{}})},setText(){},setHtml(k,x){out=x;},escHtml:String,escAttr:String,fmtINR:String,detectPaymentMode:s=>s.includes('[UPI]')?'UPI':'Cash',getCategoryPill:String});
 vm.runInContext(src,m);
 m.renderTable(['2026-12-26','2026-12-26','2026-12-25'].map((rawDate,k)=>({rawDate,date:rawDate,rowIndex:8-k,description:k===0?'Print [UPI]':'Test [Cash]',category:'CSC Services',credit:45,debit:0,balance:500})));
 assert.equal(out.split("class='s115-date no-print'").length-1,2);assert.match(out,/26\/12\/2026/);assert.equal(out.split("data-mode='UPI'").length-1,1);assert.equal(out.split("data-mode='Cash'").length-1,2);
 assert(html.includes('© 2026 Satnam Kait. All rights reserved.|V114.0.'));
});
t('Day-End counts only the cash part, and larger sheets extend without replacing rows',()=>{
 const today=c.v112Summary_(ledger().slice(0,2).map(a=>({rawDate:p.date,category:a.r[6],description:a.r[2],credit:a.r[3],debit:a.r[4]})));
 assert.equal(today.days[p.date].cashCredit,10000);assert.equal(today.credit,40000);
 let size=1000,expand={getMaxRows:()=>size,insertRowsAfter:(r,n)=>{assert.equal(r,size);size+=n;}};
 c.v115Capacity_(expand,1000);assert.equal(size,1000);c.v115Capacity_(expand,1001);assert.equal(size,1100);
});
console.log(count+' V115 groups passed');
