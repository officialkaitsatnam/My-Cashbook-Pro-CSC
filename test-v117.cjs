'use strict';
// Run the actual frontend functions offline. No bank, Gmail, sheet or customer data.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const h=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
function code(start,end){
 const a=h.indexOf(start),b=h.indexOf(end,a+start.length);
 assert(a>=0&&b>a,'Missing source '+start);return h.slice(a,b);
}
const test=(name,fn)=>{fn();console.log('PASS V117 '+name);};
const noop=()=>{};
const math=code('  window.evalQuickAmount = function(value) {','  // Inject compact');
const demo={window:{}};
vm.runInNewContext(math,demo);
const rupees=demo.window.evalQuickAmount;
test('Amount calculator uses the displayed expression and rounds only the result',()=>{
 for(const [s,v] of [['240+59',299],['120 + 80',200],['1.15+0.01',1.16],['(70-20) × 3',150],['1÷3',0.33],['1/3*3',1],['.5+5×2',10.5]])assert.equal(rupees(s),v,s);
});
test('Refuse partial, invalid, non-positive and unsafe amounts',()=>{
 for(const x of ['','3.','120+','0','09.123','1.0.2','1 0','1e8','1/0','(5+1','-3','2-3','5++2','2()','abc100','10;2','1'.repeat(21)])assert.equal(rupees(x),0,x);
});
test('Manual payment mode takes precedence over a word in the narration',()=>{
 const c={};vm.runInNewContext(code('    function detectPaymentMode(desc) {','    function formatDescriptionWithMode'),c);
 assert.equal(c.detectPaymentMode('UPI balance [Cash]'),'Cash');
 assert.equal(c.detectPaymentMode('Bank deposit [UPI]'),'UPI');
});
const controls=()=>({getElementById(id){return this[id]??={value:'',disabled:false};},querySelectorAll(){return [];}});
const ledger=Array.from({length:15},(_,i)=>({rowIndex:i+6,rawDate:'2026-12-'+(i+10),category:i%2?'Income':'Service',description:i<3?'Order [Bank]':'Bank fee [Cash]',debit:i<=4?5:0,credit:i<=4?0:3}));
function filter(){
 const c={allEntries:ledger,currentQuickFilter:'ALL',document:controls(),renderTable:rows=>c.rows=rows,v117FilterStatus:(r,a)=>c.state=a};
 vm.runInNewContext(code('    function setQuickFilter(val) {','    /* Order: S.No.'),c);return c;
}
test('Credit and debit operate on all rows before display limits',()=>{
 const c=filter();
 c.setQuickFilter('DEBIT');assert.equal(c.rows.length,5);assert.equal(c.rows[0].rowIndex,6);
 c.setQuickFilter('CREDIT');assert.equal(c.rows.length,10);assert.equal(c.document.typeQuickSelect.value,'CREDIT');
 c.setQuickFilter('ALL');assert.equal(c.rows.length,15);
});
test('Statement combines search, mode, category, date and type without modifying the original',()=>{
 const c=filter(),v=(k,x)=>c.document.getElementById(k).value=x;
 v('cbV39ModeFilter','[Bank]');c.setQuickFilter('DEBIT');assert.equal(c.rows.length,3);
 v('fromDateFilter','2026-12-11');v('toDateFilter','2026-12-12');v('v89Category','Income');v('searchInput','ORDER');c.filterTable();
 assert.equal(c.rows.length,1);assert.equal(c.rows[0].rowIndex,7);
 c.setQuickFilter('CREDIT');assert.equal(c.rows.length,0);assert.equal(c.state.type,'CREDIT');
 assert.equal(ledger.length,15);assert.equal(ledger[0].credit,0);
});
test('January rollover and the annual report use distinct views',()=>{
 let changes=0,annual='',clear=0;const month={value:'2027-01',dispatchEvent(e){assert.equal(e.type,'change');changes++;}};
 const c={cbLocalDateKey:()=> '2027-01-03',window:{v112OpenSmart:tab=>annual=tab},document:{getElementById:()=>month},Event:class{constructor(type){this.type=type;}},clearDateRangeFilter:()=>clear++};
 vm.runInNewContext(code('    function applyPresetRange(preset) {','    function getSavedBudget()'),c);
 c.applyPresetRange('LAST_MONTH');assert.equal(month.value,'2026-12');assert.equal(changes,1);
 c.applyPresetRange('LAST_MONTH');assert.equal(clear,1);
 c.applyPresetRange('THIS_MONTH');assert.equal(month.value,'2027-01');
 c.applyPresetRange('THIS_YEAR');assert.equal(annual,'annual');assert.equal(changes,2);
});
test('A load in progress cannot replace a cached total with zero or show a different month',()=>{
 const map={netBalance:'last confirmed'},c={statementLoadedKey:'',statementContextKey:m=>'session:'+m,ensureCurrentMonthSelected:()=> '2026-12',window:{allEntries:[]},fmtINR:x=>x,setText:(k,v)=>map[k]=v};
 vm.runInNewContext(code('  function refreshMainTotals49() {','  // Keep statement table'),c);
 c.refreshMainTotals49();assert.equal(map.netBalance,'last confirmed');
 c.window.allEntries=ledger;c.statementLoadedKey='session:2026-11';c.refreshMainTotals49();assert.equal(map.netBalance,'last confirmed');
 c.statementLoadedKey='session:2026-12';c.refreshMainTotals49();assert.equal(map.netBalance,5);assert.equal(map.totalDebit,25);assert.equal(map.totalCredit,30);
});
function save(){
 const doc=controls();for(const [k,v] of Object.entries({newAmount:'240+59',entryType:'DEBIT',newPaymentMode:'UPI',newDate:'2026-12-20',newDescription:'Service',newCategory:'Bills'}))doc.getElementById(k).value=v;
 const c={document:doc,navigator:{onLine:true},user:'session1',month:'2026-12',finished:0,reloads:0,
   cb65Begin:()=>({id:'transaction-A'}),cb65Finish:()=>c.finished++,statementLoadedKey:'session1:2026-12',
   ensureCurrentMonthSelected:()=>c.month,statementContextKey:m=>c.user+':'+m,
   window:{allEntries:[],evalQuickAmount:rupees,v106ReceiptContext:()=>c.user,loadData:()=>c.reloads++},
   alert:noop,showAlert:noop,cbCloseEntryModal:noop,formatDisplayDtV36:x=>x,fmtINR:x=>x,
   refreshStatementViewV36:rows=>c.window.allEntries=rows,
   runBackend(action,args,yes,no){assert.equal(action,'saveTransaction');[c.payload]=args;c.yes=yes;c.no=no;}
 };
 vm.runInNewContext(code('  window.handleNewEntrySubmit = function(e) {','  // Override handleEditSubmit'),c);
 return c;
}
test('Only one visible row after a confirmed save, including a repeated response',()=>{
 const c=save();c.window.handleNewEntrySubmit();assert.equal(c.payload.cb80Id,'transaction-A');assert.equal(c.payload.debit,299);assert.equal(c.window.allEntries.length,0);
 c.yes({ok:true,rowIndex:8});assert.equal(c.finished,1);assert.equal(c.window.allEntries[0].debit,299);assert.equal(c.reloads,1);
 c.yes({ok:true,rowIndex:8});assert.equal(c.window.allEntries.length,1);assert.equal(c.finished,1);assert.equal(c.reloads,1);
});
test('Pending records stay pending after no confirmation, transport failure or an offline attempt',()=>{
 for(const ans of [undefined,{ok:false},{ok:true,rowIndex:0},{ok:true,rowIndex:6.5},{ok:true,rowIndex:8,monthKey:'2026-11'}]){
  const c=save();c.window.handleNewEntrySubmit();c.yes(ans);c.no();assert.equal(c.finished,0);assert.equal(c.window.allEntries.length,0);
 }
 const c=save();c.navigator.onLine=false;c.window.handleNewEntrySubmit();assert.equal(c.payload,undefined);assert.equal(c.finished,0);
});
test('Late saves cannot insert into another login or month',()=>{
 const c=save();c.window.handleNewEntrySubmit();c.user='session2';c.yes({ok:true,rowIndex:10});
 assert.equal(c.window.allEntries.length,0);assert.equal(c.finished,0);assert.equal(c.reloads,0);
 const b=save();b.window.handleNewEntrySubmit();b.month='2027-01';b.yes({ok:true,rowIndex:9});
 assert.equal(b.finished,1);assert.equal(b.window.allEntries.length,0);assert.equal(b.reloads,0);
});

test('Short custom headers can return a confirmed row before row six',()=>{
 const c=save();c.window.handleNewEntrySubmit();c.yes({ok:true,rowIndex:2,monthKey:'2026-12'});
 assert.equal(c.finished,1);assert.equal(c.window.allEntries[0].rowIndex,2);
});
test('Opening balances stay in month totals and out of today’s activity',()=>{
 const c={day:()=> '2026-12-29',escMoney:v=>Math.round((v||0)*100),put:noop,draw:noop};
 vm.runInNewContext(code('    function v117Opening(x)','    function v110StatementLoading')+code('function saveBrief(month,d){','function preview(month){'),c);
 c.saveBrief('2026-12',{totalCredit:210,totalDebit:35,totalBalance:175,entries:[
   {rawDate:'2026-12-29',category:'Opening Balance',credit:200},
   {rawDate:'2026-12-29',credit:10},{rawDate:'2026-12-29',debit:20},
   {rawDate:'2026-12-28',debit:15}]});
 assert.equal(c.cached.plus,1000);assert.equal(c.cached.minus,2000);assert.equal(c.cached.net,175);
});
const bills={window:{v94BillLabel:s=>s}};
vm.runInNewContext(code("const dates=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});\nfunction billData(r){",'function node(t,cls,text){'),bills);
const rec=(amt,mode='',extra={},checkout)=>bills.billData({bill:'REC-21',date:'2026-12-31T19:00:00Z',checkout,fields:{cbV55RecAmt:amt,cbV55RecMode:mode,...extra}});
test('Daily and monthly receipts balance in paise at the India midnight boundary',()=>{
 const data=[rec('20.20','Cash Paid'),rec('11.35','UPI / Online Paid'),rec('14.20','Udhaar / Pending'),
   rec('25.00','',{cb70Discount:'7',cbV63Fee:'2'},{cash:1000,upi:500,due:500})];
 assert.equal(data[0].date,'2027-01-01');
 const summary=bills.summarizeBills(data,'2027-01-01');
 assert.equal(summary.cash,3020);assert.equal(summary.upi,1635);assert.equal(summary.due,1920);
 assert.equal(summary.fee,200);assert.equal(summary.discount,700);assert.equal(summary.net,6575);
 assert.equal(summary.net,summary.cash+summary.upi+summary.due);
 assert.equal(bills.summarizeBills(data,'2027-01').net,summary.net);assert.equal(bills.summarizeBills(data,'2026-12').count,0);
});
test('Bad historical values are skipped and mismatched payment splits stay unclassified',()=>{
 const s=bills.summarizeBills([rec('12abc'),rec(8,'',{cb70Discount:'10'}),rec('10.501'),rec(15,'Cash Paid',{},{cash:2500,upi:0,due:0}),rec(20,'Unspecified')],'2027-01');
 assert.equal(s.skipped,3);assert.equal(s.cash,0);assert.equal(s.upi,0);assert.equal(s.other,3500);assert.equal(s.net,3500);
});
test('Payment request uses only a valid saved VPA and a positive net receivable',()=>{
 let id='example@upi';
 const c={window:{v86Business:()=>({business:'Demo & Shop'})},getUpiId58:()=>id};
 vm.runInNewContext(code('  function buildUpiPaymentUri58(upi, amt) {','  function getRates58() {'),c);
 const u=c.window.cbPaymentDetails62(12.32,0.12);assert.equal(u.amount,12.2);
 const p=new URL(u.uri);assert.equal(p.protocol,'upi:');assert.equal(p.searchParams.get('pa'),id);
 assert.equal(p.searchParams.get('pn'),'Demo & Shop');assert.equal(p.searchParams.get('am'),'12.2');assert.equal(p.searchParams.get('cu'),'INR');
 assert.equal(c.window.cbPaymentDetails62(20,35),null);assert.equal(c.window.cbPaymentDetails62(20,20),null);
 id='a@upi&am=200';assert.equal(c.window.cbPaymentDetails62(100,5),null);
});
test('Offline QR draws a scannable-size square with quiet margins, no remote QR service',()=>{
 const tiles=[];
 const c={window:{},document:{createElement:kind=>{assert.equal(kind,'canvas');return {setAttribute:noop,getContext(){return {fillRect(...rect){tiles.push([this.fillStyle,...rect]);}};}};}}};
 vm.runInNewContext(code('<script id="v117-qr">','</script>').split('>').slice(1).join('>'),c);
 const canvas=c.window.v117QrCanvas('upi://pay?pa=sample%40upi&am=129.18&cu=INR');
 assert.equal(canvas.width,canvas.height);assert(canvas.width>=540);assert(tiles.length>200);
 assert.equal(tiles[0][0],'#fff');assert(tiles.slice(1).every(([color,x,y,w])=>color==='#000'&&x>=4*w&&y>=4*w&&x+5*w<=canvas.width&&y+5*w<=canvas.height));
 assert.throws(()=>c.window.v117QrCanvas('https://example.invalid'));
 assert(!/api\.qrserver\.com|quickchart\.io\/qr|chart\.googleapis\.com\/chart/.test(h));
});
test('Every workflow name and package agrees with its target version',()=>{
 const manifest=require('./package.json');
 assert.equal(manifest.version,require('./desktop/src-tauri/tauri.conf.json').version);
 for(const path of ['build-windows','build-test-apk','build-signed-apk']){
  const y=fs.readFileSync('.github/workflows/'+path+'.yml','utf8');
  const target=path==='build-windows'?manifest.version:manifest.cashbook.androidVersion;
  assert(y.includes('V'+target.split('.')[0]+'-'));assert(y.includes('npm test'));
  if(path!=='build-windows')assert(y.split(String.fromCharCode(92)).join('').includes('versionName "'+target+'"'));
 }
 assert(h.includes('V'+manifest.version));
});
async function testLogin(){
 const c={busy:false,checking:false,leaving:false,active:()=>null,endpoint:()=> 'mock',loginScreen:()=>true,loginReady:()=>true,render:noop,notify:t=>c.last=t,errorText:e=>e.message,
   document:controls(),navigator:{onLine:true},same:()=>true,tell:noop,message:{},location:{reload:()=>c.loaded=true},
   window:{cbSetSavedAuth:()=>c.accepted++},accepted:0,gate:{querySelectorAll:()=>[],setAttribute:noop,removeAttribute:noop},
   native:()=>new Promise(resolve=>{c.resolve=resolve;})};
 c.$=id=>c.document.getElementById(id);
 vm.runInNewContext(code(' async function verify(testOnly){',' window.v106RefreshSecurityBadges=render;'),c);
 for(const [typed,changed,expected] of [['123',null,'DIFFERENT'],['','123','CHANGED'],['+91 9000000000',null,'ok']]){
   c.$('cbLoginEmail').value=typed;const run=c.verify(false);
   for(const id of ['cbLoginSubmitBtn','cbLoginEmail','cbLoginPassword'])assert.equal(c.$(id).disabled,true);
   assert.equal(await c.verify(false),false);if(changed)c.$('cbLoginEmail').value=changed;
   c.resolve({user:{userId:'USR-TEST',email:'a@example.invalid',sessionToken:'a'.repeat(72),phone:'9000000000'}});
   assert.equal(await run,expected==='ok');assert.equal(c.$('cbLoginEmail').disabled,false);
   if(expected!=='ok'){assert.equal(c.last,expected);assert.equal(c.accepted,0);}
 }
 assert.equal(c.accepted,1);assert.equal(c.loaded,true);
 console.log('PASS V117 Fingerprint login holds fields, rejects mismatches and accepts the matching linked account');
}
testLogin().catch(e=>{console.error(e);process.exitCode=1;});
