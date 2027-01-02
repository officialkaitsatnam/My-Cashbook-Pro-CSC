// Isolated Apps Script fixtures. Use the production Bank Alerts, ledger and reconciliation functions.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c=vm.createContext({Date});
vm.runInContext(fs.readFileSync('Code.gs','utf8'),c);
const books=new Map(),props=new Map();let lock=0,count=0;
function t(name,fn){fn();assert.equal(lock,0);console.log('PASS V118 '+name);count++;}
function sheet(name){
 const rows=[];return {rows,getName:()=>name,getLastRow:()=>rows.length,getMaxColumns:()=>9,getLastColumn:()=>9,hideSheet(){},
 getRange(r,k,n=1,m=1){if(r==='A3:G3'){r=3;k=1;m=7;}let range={getValue:()=>rows[r-1]?.[k-1]??'',getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>rows[r+i-1]?.[k+j-1]??'')),
 setValue(v){(rows[r-1]??=[])[k-1]=v;return range},setValues(vals){writes.push([r,k,vals.length,vals[0].length]);vals.forEach((a,i)=>a.forEach((x,j)=>(rows[r+i-1]??=[])[k+j-1]=x));return range},
 createTextFinder(s){return {matchEntireCell(){return this},findNext(){let i=range.getValues().findIndex(a=>a[0]===s);return i<0?null:{getRow:()=>r+i}}}}};return range}};
}
function book(id){if(!books.has(id)){const map=new Map();books.set(id,{getSheetByName:n=>map.get(n)||null,getSheets:()=>[...map.values()],insertSheet(n){assert(!map.has(n));let a=sheet(n);map.set(n,a);return a;},getSpreadsheetTimeZone:()=> 'Asia/Kolkata'});}return books.get(id);}
c.SpreadsheetApp={openById:book,flush(){}};
c.Utilities={parseDate:s=>new Date(s.replace(' ','T')+'+05:30'),getUuid:()=>crypto.randomUUID(),formatDate:(x,t,f)=>f==='HH:mm:ss'?'13:00:00':f==='yyyy-MM-dd'?x.toISOString().slice(0,10):'26/12/2026 01:00 PM'};
c.Session={getScriptTimeZone:()=> 'Asia/Kolkata'};
c.PropertiesService={getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})};
c.LockService={getScriptLock:()=>({waitLock(){assert.equal(lock++,0)},hasLock(){return lock===1},releaseLock(){assert.equal(--lock,0)}})};

const crypto=require('node:crypto'),writes=[];
process.env.TZ='Asia/Kolkata';
const first={id:'USR-A',book:'A'},month='2026-12',date='2026-12-30';
c.cb83Account_=first;
const A=book('A'),sh=A.insertSheet(c.monthKeyToTabName_(month));
sh.getRange(5,9).setValue('CB Sync ID');
c.findHeaderRow_=()=>5;
c.cbCacheRemoveLarge_=()=>{};
for(let i=1;i<=1000;i++)sh.rows.push([i,new Date('2026-12-01T09:00:00+05:30'),'Income',1,0,i,'Shop','credit','CB80-old-'+i]);
const payload={date,description:'Pen [Cash]',category:'Shop',debit:1.09,credit:0,cb80Id:'CB80-'+crypto.randomUUID(),snapshot118:true};
let saved;
t('clean month with 1000 rows writes 16 cells and returns the actual statement',()=>{
 saved=c.saveTransaction_(payload);
 assert.ok(saved.ok,saved.error);assert.equal(saved.rowIndex,1006);
 assert.deepEqual(writes,[[1006,1,1,9],[3,1,1,7]]);
 assert.equal(saved.dashboard.totalBalance,998.91);
 assert.equal(sh.rows[2][4],998.91);
 assert.equal(saved.dashboard.entries.at(-1).rawDate,date);
 assert.deepEqual(saved.dashboard,c.getDashboardDataUncached_(month));
});
t('repeat ID does not double post and conflicting amount is rejected',()=>{
 assert.equal(c.saveTransaction_(payload).rowIndex,1006);
 const changed=c.saveTransaction_({...payload,debit:2});
 assert.equal(changed.ok,false);assert.match(changed.error,/conflict/i);
 assert.equal(sh.rows.length,1006);assert.equal(sh.rows[1005][5],998.91);
});
t('stale running total falls back to full repair, no balance drift',()=>{
 sh.rows[6][5]=899;writes.length=0;
 const next=c.saveTransaction_({...payload,credit:0.09,debit:'',cb80Id:'CB80-'+crypto.randomUUID()});
 assert.ok(next.ok,next.error);assert.equal(next.dashboard,undefined);
 assert.equal(sh.rows[6][5],2);assert.equal(sh.rows.at(-1)[5],999);
 assert.equal(writes.reduce((n,a)=>n+a[2]*a[3],0),9+2*1002+7);
});
t('IST day boundary, noon and midnight',()=>{
 const at=iso=>c.v118Date_(new Date(iso),'Asia/Kolkata');
 assert.equal(at('2026-12-29T18:30:00Z')[0],date);
 assert.equal(at('2026-12-29T18:29:00Z')[1],'29/12/2026 11:59 PM');
 assert.equal(at('2026-12-30T06:30:00Z')[1],'30/12/2026 12:00 PM');
});
const bank=c.v107Sheet_(true,A),acc=A.insertSheet('Accounts_V111');
acc.getRange(1,1).setValue('Account tracking V111');
const account={id:'A111-'+crypto.randomUUID(),type:'account',name:'Shop bank',kind:'bank',opening:8523,bank:'HDFC',last4:'0123',date:'2026-12-01'};
const cash={...account,id:'A111-'+crypto.randomUUID(),name:'Cash',kind:'cash',opening:10000};
[account,cash,{id:'M111-'+crypto.randomUUID(),type:'transfer',date,from:cash.id,to:account.id,paise:500}].forEach((r,i)=>acc.getRange(i+2,1).setValue(JSON.stringify(r)));
const alert={bank:'HDFC',date,last4:'0123',direction:'CREDIT',paise:1200,origins:[{type:'gmail',hash:'private'}],status:'pending',created:1,refEnd:'1111'};
[alert,{...alert,bank:'SBI',direction:'DEBIT',paise:2200,postAttemptDate:date},{...alert,status:'ignored',paise:999}].forEach((r,i)=>bank.getRange(i+2,1).setValue(JSON.stringify({...r,id:'B107-'+String(i+1).repeat(64)})));
t('tracked bank includes transfers, excludes cash and unposted email amounts',()=>{
 const r=c.v118Bank_({});
 assert.equal(r.accounts.length,1);assert.equal(r.accounts[0].combinedTracked,9023);assert.equal(r.moves[0].from,'Cash');
 assert.equal(r.totals.credit,1200);assert.equal(r.totals.debit,2200);
 assert.equal(r.counts.failed,1);assert.equal(r.counts.pending,1);assert.equal(r.counts.ignored,1);
 assert(!JSON.stringify(r).includes('private'));assert.equal(r.items[0].sources[0],'email');
 const b=c.v118Bank_({filter:{bank:'SBI',view:'failed'}});
 assert.equal(b.total,1);assert.equal(b.items[0].status,'failed');assert.equal(b.totals.credit,0);
 assert.equal(c.v118Counts_(c.v107Records_(bank)).failed,1);
});
t('active account controls the book, caller cannot select another user',()=>{
 c.cb83Account_={id:'USR-B',book:'B'};
 const r=c.v118Bank_({book:'A',userId:'USR-A'});
 assert.equal(r.total,0);assert.equal(r.accounts.length,0);
 c.cb83Account_=null;assert.throws(()=>c.v118Bank_({}),/sign in/i);c.cb83Account_=first;
});
const h=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ui=h.split('<script id="bank-dashboard-118">')[1].split('</script>')[0];
const u=vm.createContext({URLSearchParams});
vm.runInContext(ui.split('(function(){')[0],u);
t('personal UPI QR validates ID, INR, amount and rejects ambiguous instructions',()=>{
 const p='upi://pay?pa=shop@bank&pn=Shop%20One&am=12.3&cu=INR';
 assert.equal(u.b118Payment(u.b118ReadQR(p)).am,'12.30');
 for(const bad of [p+'&pa=other@bank',p+'&sign=something',p.replace('INR','USD'),p.replace('12.3','0'),p.replace('12.3','1.003'),p.replace('upi:', 'https:'),p.replace('Shop','%3Cscript%3E')])assert.throws(()=>u.b118ReadQR(bad));
});
t('estimates use paise, CSV protects spreadsheet text',()=>{
 assert.equal(u.b118Estimate('emi',12000,0,12).monthly,100000);
 assert.equal(u.b118Estimate('fd',1000,8,12).total,108243);
 assert.throws(()=>u.b118Estimate('emi',1000,12,0));
 const csv=u.b118CSV([{...alert,party:' =SUM(1,1)',sources:['email']}]);
 assert.ok(csv.includes('"\' =SUM(1,1)"'));assert.ok(csv.includes('"12.00"'));
});
t('7 navigation targets with entry chooser fourth on every screen',()=>{
 const dock=h.match(/<nav class="mobile-dock[^>]*>([\s\S]*?)<\/nav>/)[1];
 const names=[...dock.matchAll(/<button\b([\s\S]*?)<\/button>/g)].map(a=>a[1].includes('v104-add-entry')?'Add':a[1].match(/<span>([^<]+)<\/span>/)[1]);
 assert.deepEqual(names,['Home','Statement','Udhaar','Add','Bank Dashboard','Profile','Logout']);
 assert.ok(h.includes('v105EntryChoice'));assert.ok(h.includes("switchView('BANK','navBank118')"));
});
t('stale month, concurrent or already applied save responses cannot replace new data',()=>{
 let applied=0;
 const f=vm.createContext({window:{},statementRequestId:3,v110StatementFlight:'',statementContextKey:m=>m,ensureCurrentMonthSelected:()=>month,applyStatement118:()=>applied++});
 vm.runInContext(h.slice(h.indexOf('let saveEpoch118'),h.indexOf('function loadData(force)',h.indexOf('let saveEpoch118'))),f);
 const done=fn=>fn(saved.dashboard,month,1006);
 const start=f.window.beginPost118,same=start();
 assert.equal(done(same),true);assert.equal(done(same),false);
 const a=start(),b=start();assert.equal(done(b),false);assert.equal(done(a),false);
 const old=start();f.statementRequestId++;assert.equal(done(old),false);
 assert.equal(start()(saved.dashboard,'2027-01',1006),false);assert.equal(applied,1);
});
t('native scan uses Play services and no direct SMS or camera permission',()=>{
 const g=fs.readFileSync('scripts/native.cjs','utf8'),j=fs.readFileSync('native/MainActivity.java','utf8');
 assert.match(g,/play-services-code-scanner:16\.1\.0/);assert.match(j,/registerPlugin\(BankTools\.class\)/);
 assert.doesNotMatch(g,/<uses-permission[^>]+android.permission.(?:READ_SMS|RECEIVE_SMS|CAMERA)/);
});
t('account statement uses valid links once and drops edited, missing or ambiguous rows',()=>{
 const journal=c.v112Journal_(A,true);
 const link={type:'link',id:'LINK-A',account:account.id,month,key:c.v112RowKey_(sh.rows[1005])};
 journal.getRange(2,1).setValue(JSON.stringify(link));
 const mini=()=>c.v118Bank_({op:'mini',account:account.id});
 let r=mini();assert.equal(r.balance,8914);assert.equal(r.count,2);
 assert.equal(r.items.find(x=>x.kind==='Linked entry').paise,-109);
 assert(!JSON.stringify(r).includes('CB80-'));
 sh.rows.push(sh.rows[1005].slice());
 assert.equal(mini().balance,9023);sh.rows.pop();
 journal.getRange(3,1).setValue(JSON.stringify({...link,id:'LINK-B',type:'unlink'}));
 assert.equal(mini().balance,9023);
 assert.throws(()=>c.v118Bank_({op:'mini',account:cash.id}),/not found/i);
 c.cb83Account_={id:'USR-B',book:'B'};assert.throws(mini,/not found/i);c.cb83Account_=first;
 for(let i=0;i<12;i++)acc.getRange(i+5,1).setValue(JSON.stringify({id:'M111-'+crypto.randomUUID(),type:'adjustment',date,account:account.id,paise:i%2?100:-100,note:'Correction'}));
 r=mini();assert.equal(r.items.length,10);assert.equal(r.count,13);assert.equal(r.balance,9023);
});
t('alert-only pages preserve the deployed API contract and avoid recomputing balances',()=>{
 const status=c.v113Security_({op:'status'});
 assert.equal(status.version,require('./package.json').cashbook.apiVersion);
 assert.equal(status.revocation,true);
 const check=c.v112AccountData_;
 try{
   c.v112AccountData_=()=>{throw Error('Unexpected account register read');};
   const r=c.v118Bank_({op:'page',filter:{view:'pending'}});
   assert.equal(r.items.length,1);assert.equal(r.accounts,undefined);
 }finally{c.v112AccountData_=check;}
});
t('startup skips chart library, key icon opens the shared security panel',()=>{
 assert(!/<script[^>]*src=["'][^"']*chart\.umd\.js/.test(h));
 assert(h.includes('window.ensureCharts118?.()'));
 assert(!h.includes('id="chartModal"')&&!h.includes('id="pinModal"'));
 assert(h.includes('id="cbConfirmPin118"')&&h.includes('Both PINs must match.'));
});


t('Udhaar append reads existing details once and totals only open paise, edit stays on original row',()=>{
 const u=A.insertSheet(c.UDHAAR_SHEET_NAME);
 u.rows[4]=['S.No.','Date','Party','Note','Lena','Dena','Status','Settled','ID'];
 u.rows[5]=[1,date,'A','',0.1,0,'⏳ PENDING','','UDH-1-1'];
 u.rows[6]=[2,date,'B','',80,0,'✅ SETTLED',date,'UDH-2-2'];
 u.rows[7]=[3,date,'C','',0,0.07,'⏳ PENDING','','UDH-3-3'];
 const old=u.getRange;let reads=0;
 u.setRowHeight=()=>u;
 u.getRange=function(r,k,n,m){
  if(typeof r==='string'){k=1+r.charCodeAt(0)-65;r=Number(r.slice(1));}
  const rg=old(r,k,n,m),get=rg.getValues;
  rg.getValues=()=>{if(r>=6)reads++;return get();};
  for(const method of ['setHorizontalAlignment','setNumberFormat','setFontColors','setFontWeights','setVerticalAlignment','setBackgrounds'])rg[method]=()=>rg;
  return rg;
 };
 const item={id:'UDH-4-4',dateTimeInput:date+'T11:12',party:'Test',note:'Stationery',type:'LENA',amount:0.2};
 const firstSave=c.saveUdhaarEntry_(item);
 assert.ok(firstSave.ok,firstSave.error);
 assert.equal(reads,1);assert.equal(u.rows.length,9);assert.equal(u.rows[8][0],4);
 assert.equal(u.rows[2][0],0.3);assert.equal(u.rows[2][2],0.07);assert.equal(u.rows[2][4],0.23);
 assert.equal(u.rows[2][7],4);assert.equal(u.rows[6][6],'✅ SETTLED');
 const edit=c.saveUdhaarEntry_({...item,type:'DENA',amount:0.23});
 assert.ok(edit.updated,edit.error);assert.equal(u.rows[2][4],-0.2);
 assert.equal(u.rows.length,9);assert.equal(u.rows[8][4],0);assert.equal(u.rows[8][5],0.23);
});
t('failed write followed by retry with same ticket repairs the summary without duplicating a row',()=>{
 const initial=sh.rows.length,tx={...payload,cb80Id:'CB80-'+crypto.randomUUID(),credit:5,debit:''};
 const get=sh.getRange;
 sh.getRange=function(...args){if(args[0]==='A3:G3')throw Error('Network interrupted');return get(...args);};
 let uncertain=c.saveTransaction_(tx);assert.equal(uncertain.ok,false);sh.getRange=get;
 assert.equal(sh.rows.length,initial+1);
 const confirmed=c.saveTransaction_(tx);
 assert.equal(confirmed.ok,true);assert.equal(sh.rows.length,initial+1);
 assert.equal(sh.rows[2][4],1004);assert.equal(sh.rows[2][6],1003);
});
t('large months use the standard reload instead of transferring a large snapshot',()=>{
 const fake=sheet('Test');
 fake.rows[4]=['Header'];
 for(let i=1;i<=3000;i++)fake.rows.push([i,new Date(),'Example',1,0,i,'Shop','credit','CB80-'+i]);
 const r=c.v118Append_(fake,5,fake.rows.slice(5),[0,new Date(),'Small item',0,0.01,0,'Office','debit','CB80-example'],month,'Asia/Kolkata');
 assert.equal(r.ok,true);assert.equal(r.dashboard,undefined);
 assert.equal(fake.rows.at(-1)[5],2999.99);
});


console.log(count+' V118 checks passed on isolated fixtures.');

