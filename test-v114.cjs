const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),os=require('os'),path=require('path'),cp=require('child_process');
const gs=fs.readFileSync('Code.gs','utf8'),html=fs.readFileSync('index.html','utf8');
const c=vm.createContext({});vm.runInContext(gs,c);
const plain=x=>JSON.parse(JSON.stringify(x));let count=0;
function t(n,f){f();count++;console.log('V114 PASS '+n);}
let lockDepth=0,posts=new Map(),props=new Map(),copies=[];
function sheet(name){
 const data=[];return {data,getName:()=>name,getLastRow:()=>{let n=data.length;while(n&&!data[n-1]?.some(x=>x!==''&&x!==undefined&&x!==null))n--;return n;},getMaxColumns:()=>9,getLastColumn:()=>9,hideSheet(){},getRange(r,col,n=1,m=1){
 const set=(i,j,x)=>{(data[i]??=[])[j]=x;};
 return {getValue:()=>data[r-1]?.[col-1]??'',getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>data[r-1+i]?.[col-1+j]??'')),setValue(x){set(r-1,col-1,x)},setValues(v){v.forEach((a,i)=>a.forEach((x,j)=>set(r-1+i,col-1+j,x)))},clearContent(){for(let i=0;i<n;i++)for(let j=0;j<m;j++)set(r-1+i,col-1+j,'')}};
 }};
}
let books=new Map();function book(id){if(!books.has(id)){let m=new Map();books.set(id,{getSheetByName:n=>m.get(n)||null,getSheets:()=>[...m.values()],insertSheet(n){assert(!m.has(n));let s=sheet(n);m.set(n,s);return s;},getSpreadsheetTimeZone:()=> 'Asia/Kolkata',copy(name){copies.push([id,name]);return {getId:()=> 'COPY-'+id}}});}return books.get(id)}
c.SpreadsheetApp={openById:book,flush(){}};
c.Utilities={formatDate:()=> '2026-12-23'};
c.Session={getScriptTimeZone:()=> 'Asia/Kolkata'};c.monthKeyToTabName_=m=>['January','February','March','April','May','June','July','August','September','October','November','December'][Number(m.slice(5))-1]+'-'+m.slice(0,4);
c.PropertiesService={getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k),getProperties:()=>Object.fromEntries(props)})};
c.LockService={getScriptLock:()=>({waitLock(){assert.equal(lockDepth++,0)},tryLock(){if(lockDepth)return false;lockDepth++;return true},releaseLock(){assert.equal(--lockDepth,0)}})};
c.findHeaderRow_=()=>5;c.recalculateMonthSheet_=()=>{};c.cbCacheBustAll_=()=>{};c.normalizeRawDate_=x=>String(x).slice(0,10);
c.saveTransaction_=(p,l)=>{assert(l);assert.equal(lockDepth,1);posts.set(p.cb80Id,p);return {ok:true}};
const id=n=>'S112-12345678-1234-4234-8234-'+String(n).padStart(12,'0'),aid=n=>'A111-00000000-0000-4000-8000-'+String(n).padStart(12,'0'),mid=n=>'M111-00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const auth=n=>c.cb83Account_={id:'USR-'+n,book:n};

const jid=n=>'J114-01234567-1234-4234-8234-'+String(n).padStart(12,'0');
const bus=(op,p={})=>c.v114Business_({op,...p}),rec=(op,p={})=>c.v114Reconcile_({op,...p}),view=(report=false,month='2026-12')=>bus('view',{month,report});
const a=book('A'),b=book('B'),pr=jid(1),su=jid(2),date='2026-12-23';
t('Auth required; initial read creates no inventory/reconciliation sheet',()=>{
 c.cb83Account_=null;assert.throws(()=>bus('view',{month:'2026-12'}),/Authentication/);assert.throws(()=>rec('list',{month:'2026-12'}),/Authentication/);
 auth('A');assert.equal(view().products.length,0);assert.equal(rec('list',{month:'2026-12'}).total,0);assert.equal(a.getSheetByName('Business_V114'),null);assert.equal(a.getSheetByName('Bank_Reconcile_V114'),null);
});
t('Product and supplier master idempotency, duplicate SKU and revision control',()=>{
 let p={id:pr,name:'Paper ream',sku:'P1',low:2};assert(bus('product',p).ok);assert(bus('product',p).repeat);assert.throws(()=>bus('product',{...p,name:'Other'}),/ID conflict/);assert.throws(()=>bus('product',{...p,id:jid(50),name:'Other'}),/SKU/);
 assert(bus('supplier',{id:su,name:'Paper supplier',mobile:'9999999999'}).ok);
 assert.throws(()=>bus('product',{...p,id:jid(51),key:pr,rev:'stale'}),/Record changed/);
});
t('Opening stock and payable, purchase with partial payment, exact FIFO margin',()=>{
 assert(bus('opening',{id:jid(3),product:pr,date:'2026-12-01',qty:3,unit:1001}).ok);
 assert(bus('supplierOpening',{id:jid(4),supplier:su,date:'2026-12-01',amount:5000}).ok);
 let p={id:jid(5),product:pr,supplier:su,date:'2026-12-02',qty:4,unit:2002,paid:2000,note:'Invoice 1'};
 assert(bus('purchase',p).ok);assert(bus('purchase',p).repeat);
 assert.equal(view().stockValue,11011);assert.equal(view().supplierDue,11008);
 assert(bus('sale',{id:jid(6),product:pr,date:'2026-12-03',qty:5,unit:3003}).ok);
 let r=view(true);assert.equal(r.products[0].qty,2);assert.equal(r.stockValue,4004);assert.equal(r.low,1);
 assert.equal(r.report.sales,15015);assert.equal(r.report.cost,7007);assert.equal(r.report.gross,8008);assert.equal(r.report.purchases,8008);
 assert.equal(r.report.byProduct[0].gross,8008);assert.equal(posts.size,0);assert.equal(a.getSheetByName('December-2026'),null);
});
t('Invalid dates, fractional quantities, unpaid purchase without supplier, overpayment and negative stock denied',()=>{
 assert.throws(()=>bus('purchase',{id:jid(70),product:pr,date,qty:1,unit:1000,paid:0}),/supplier/);
 assert.throws(()=>bus('sale',{id:jid(71),product:pr,date,qty:3,unit:1000}),/Insufficient/);
 assert.throws(()=>bus('sale',{id:jid(72),product:pr,date,qty:1.5,unit:1000}),/Invalid/);
 assert.throws(()=>bus('sale',{id:jid(73),product:pr,date:'2026-02-30',qty:1,unit:1000}),/Invalid date/);
 assert.throws(()=>bus('sale',{id:jid(74),product:pr,date:'2026-12-02',qty:1,unit:1000}),/precedes/);
 assert.throws(()=>bus('sale',{id:jid(75),product:pr,date:'2026-12-24',qty:1,unit:1000}),/Future/);
 assert.throws(()=>bus('payment',{id:jid(76),supplier:su,date,amount:11009}),/exceeds/);
 assert.throws(()=>bus('opening',{id:jid(77),product:pr,date,qty:1,unit:1000}),/before first/);
 assert.throws(()=>bus('product',{id:jid(78),key:pr,rev:pr,name:'Paper ream',low:2,sku:'P1',archived:true}),/Clear stock/);
});
t('Supplier payments and protected same-ID retries; duplicate requires confirmation',()=>{
 let p={id:jid(7),supplier:su,date,amount:1008,note:'Pay'};
 assert(bus('payment',p).ok);assert(bus('payment',p).repeat);assert.equal(view().supplierDue,10000);
 let q={...p,id:jid(8)};assert.equal(bus('payment',q).code,'POSSIBLE_DUPLICATE');assert(bus('payment',{...q,confirmDistinct:true}).ok);assert.equal(view().supplierDue,8992);
 assert.equal(view(true).report.payments,2016);assert.equal(posts.size,0);
});
t('Only latest active movement can reverse; audit persists and figures recalculate exactly',()=>{
 assert.throws(()=>bus('void',{id:jid(9),target:jid(6),note:'Wrong'}),/latest/);
 let p={id:jid(9),target:jid(8),note:'Incorrect duplicate'};assert(bus('void',p).ok);assert(bus('void',p).repeat);assert.equal(view().supplierDue,10000);
 assert(view().history.some(x=>x.id===jid(8)&&x.voided));assert(view().history.some(x=>x.type==='void'&&x.target===jid(8)));assert.equal(view(true).report.payments,1008);
});
t('Reports are month-filtered while stock value remains current and never posts to Statement',()=>{
 let r=view(true,'2026-11');assert.equal(r.report.sales,0);assert.equal(r.report.gross,0);assert.equal(r.stockValue,4004);assert.equal(posts.size,0);
});
t('Linked CSC costs are grouped separately from product gross margin; incomplete jobs are counted',()=>{
 const customer='D113-12345678-1234-4234-8234-000000000001',deskId=n=>'D113-12345678-1234-4234-8234-'+String(n).padStart(12,'0');
 assert(c.v113Desk_({op:'customer',id:customer,name:'Customer'}).ok);
 const work=a.insertSheet('Applications_V96');work.data.push(['ID','JSON']);
 work.data.push(['W1',JSON.stringify({id:'W1',name:'Customer',service:'Printing',date:'2026-12-05',status:'Done'})]);
 work.data.push(['W2',JSON.stringify({id:'W2',name:'Customer',service:'Printing',date:'2026-12-05',status:'Done'})]);
 assert(c.v113Desk_({op:'link',id:deskId(2),customer,kind:'work',ref:'W1'}).ok);
 assert(c.v113Desk_({op:'cost',id:deskId(3),customer,ref:'W1',collected:5001,govPaid:1000,directCost:1200}).ok);
 const r=view(true).report;assert.equal(r.gross,8008);assert.equal(r.services[0].margin,2801);assert.equal(r.serviceCount,2);assert.equal(r.serviceUncosted,1);
});
t('User B cannot read or mutate user A inventory even with known IDs or spoofed book',()=>{
 auth('B');assert.equal(view().products.length,0);assert.throws(()=>bus('purchase',{id:jid(100),product:pr,supplier:su,date,qty:1,unit:100,paid:100,book:'A'}),/active product/);
 assert.equal(b.getSheetByName('Business_V114'),null);auth('A');assert.equal(view().stockValue,4004);
});
const bid=n=>'B107-'+String(n).repeat(64);
const ledger=a.insertSheet('December-2026');ledger.data[4]=['S.No.','Date','Description','Credit','Debit','Balance','Category','Type','ID'];
ledger.data[5]=[1,'2026-12-23 08:00','Manual bank receipt [Bank]',50.25,0,0,'Shop Income','CREDIT','CB80-manual-one'];
ledger.data[6]=[2,'2026-12-23 09:00','Cash received [Cash]',50.25,0,0,'Shop Income','CREDIT','CB80-manual-two'];
ledger.data[7]=[3,'2026-12-23 09:00','Wrong date [Bank]',50.24,0,0,'Shop Income','CREDIT','CB80-manual-three'];
ledger.data[8]=[4,'2026-12-23 11:00','Opening Balance',50.25,0,0,'Opening Balance','CREDIT',''];
ledger.data[9]=[5,'bad date','Unknown',50.25,0,0,'Shop Income','CREDIT',''];
ledger.data[10]=[6,'2026-12-23 12:00','Other direction',0,50.25,0,'Shop Income','DEBIT',''];
const bank=a.insertSheet('Bank_Sync_V107');bank.data.push(['Bank Sync records V107']);
for(const [n,st,attempt] of [[1,'pending',false],[2,'pending',false],[3,'posted',false],[4,'pending',true]])bank.data.push([JSON.stringify({id:bid(n),bank:'HDFC',date,direction:'CREDIT',last4:'1234',refEnd:'5678',paise:5025,origins:[{type:'gmail'}],status:st,...(attempt?{postAttemptDate:date}:{})})]);
let match;
t('Only exact unique same-direction, same-date, same-paise candidates; no cash/invalid/opening',()=>{
 const r=rec('candidates',{alert:bid(1)});assert.equal(r.total,1);assert.equal(r.items[0].description,'Manual bank receipt [Bank]');
 assert.throws(()=>rec('candidates',{alert:bid(3)}),/already handled/);assert.throws(()=>rec('candidates',{alert:bid(4)}),/awaiting confirmation/);
 match={id:jid(10),alert:bid(1),key:r.items[0].key,month:r.items[0].month,confirmed:true};
 assert.throws(()=>rec('match',{...match,confirmed:false}),/Confirm/);
 assert.throws(()=>rec('match',{...match,key:'fake'}),/changed/);
});
t('Match holds legacy Bank Sync posting, keeps raw alert and ledger unchanged; cannot reuse entry or replay with different details',()=>{
 const before=JSON.stringify(ledger.data),br=JSON.stringify(bank.data);
 assert(rec('match',match).ok);assert(rec('match',match).repeat);
 assert.equal(JSON.stringify(ledger.data),before);assert.equal(JSON.stringify(bank.data),br);
 let rows=c.v112BankView_(a,c.v107Records_(bank));assert.equal(rows[0].data.status,'ignored');assert.match(rows[0].data.category,/Statement matched/);assert.equal(rows[2].data.status,'posted');
 assert.equal(c.v107Review_({id:bid(1),decision:'post',confirmDistinct:true},rows,bank,{}).status,'ignored');assert.equal(posts.size,0);
 assert.equal(rec('candidates',{alert:bid(2)}).total,0);assert.throws(()=>rec('match',{...match,id:jid(11),alert:bid(2)}),/already matched/);
 assert.throws(()=>rec('match',{...match,alert:bid(2)}),/ID conflict/);
 assert.equal(rec('list',{month:'2026-12',status:'matched'}).total,1);
});
t('A previously reconciled bank alert cannot also be linked to an internal transfer',()=>{
 const h=aid(1),si=aid(2),tr=mid(1);
 c.v111Accounts_({op:'add',id:h,name:'HDFC',kind:'bank',bank:'HDFC',last4:'1234',date:'2026-12-01',opening:100000});
 c.v111Accounts_({op:'add',id:si,name:'SBI',kind:'bank',bank:'SBI',last4:'5678',date:'2026-12-01',opening:200000});
 c.v111Accounts_({op:'transfer',id:tr,from:si,to:h,date,paise:5025,note:'Transfer'});
 assert.throws(()=>c.v112Smart_({op:'transferMatch',id:id(99),transfer:tr,alerts:[bid(1)]}),/matched/);
});
t('Missing or changed match stays held for review; explicit revision-checked unmatch releases to pending',()=>{
 ledger.data[5][2]='Changed';let r=rec('candidates',{alert:bid(1)});assert(r.stale);assert.equal(c.v112BankView_(a,c.v107Records_(bank))[0].data.status,'ignored');
 assert.throws(()=>rec('unmatch',{id:jid(12),alert:bid(1),rev:'bad',note:'Correct'}),/changed/);
 assert(rec('unmatch',{id:jid(12),alert:bid(1),rev:r.revision,note:'Correct'}).ok);assert.equal(c.v112BankView_(a,c.v107Records_(bank))[0].data.status,'pending');
 assert(rec('unmatch',{id:jid(12),alert:bid(1),rev:r.revision,note:'Correct'}).repeat);assert.equal(posts.size,0);
});
t('Reconciliation isolated by authenticated workbook; no master data or auto-posts',()=>{
 auth('B');assert.equal(rec('list',{month:'2026-12'}).total,0);assert.throws(()=>rec('candidates',{alert:bid(1),book:'A'}),/not found/);assert.equal(b.getSheetByName('Bank_Reconcile_V114'),null);auth('A');
 assert.equal(posts.size,0);assert.equal(lockDepth,0);assert.match(gs,/action === "v114Reconcile"/);assert.match(gs,/recon\[i\]/);assert.match(gs,/Unmatch the bank alert/);
});
t('Frontend functions have explicit confirmation, scoped print and existing identity guards',()=>{
 let ui=html.match(/<script id="v114-ui">([\s\S]*?)<\/script>/)[1],style=html.match(/<style id="v114-screen">([\s\S]*?)<\/style>/)[1];
 assert.match(ui,/confirm\(question\)/);assert.match(ui,/context\(\)===w/);assert.match(ui,/J114-/);assert.match(ui,/v114StockAction/);assert.match(ui,/v114BankAction/);assert.match(ui,/v114ReportAction/);
 assert.match(style,/@media print\{#v114Dialog/);assert.doesNotMatch(style,/cbV55ReceiptModal|v92Receipt/);assert.equal(require('./package.json').version,'114.0.0');
});
console.log(count+' V114 mock/static tests passed.');
