// V119. Reuse the existing in-memory Sheets, journal and lock fixtures.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const load=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const fixture=load('test-v115.cjs').split("t('Session and payment validation")[0];
const env=new Function('require','crypto',fixture+'\nreturn {c,auth,book,A,run,p,ledger,locks:()=>lock};')(require,crypto);
const {c,auth,book,A,run,p,ledger}=env;
const html=load('index.html');
const script=id=>html.split('<script id="'+id+'">')[1].split('</script>')[0];
const sample=()=>({bill:'R93-'+crypto.randomUUID(),fields:{cbV55RecCust:'Example'},date:'2027-01-01T00:00:00.000Z'});
const sync=(r,more={})=>c.v93Sync_({receipts:[r],only119:true,...more});
let count=0;
function test(s,fn){fn();assert.equal(env.locks(),0);console.log('PASS V119 '+s);count++;}
const second=sample(),third=sample();
test('session required for reading and issuing JSK numbers',()=>{
 assert.throws(()=>sync(second),/Authentication/);
 assert.throws(()=>c.v97ReceiptTools_({}),/Authentication/);
});
test('one number for split checkout, statement, Udhaar and resume',()=>{
 auth('A');const result=run(p);assert.equal(result.sequence,1);
 assert.match(JSON.stringify(ledger()[0].r),/Receipt JSK-0001/);
 assert.match(A.getSheetByName(c.UDHAAR_SHEET_NAME).rows[5][3],/^Receipt JSK-0001/);
 assert.equal(run({op:'resume',uuid:p.uuid}).sequence,1);assert.equal(run(p).sequence,1);
 assert.equal(sync(result.receipt).sequence,1);
 assert.equal(ledger().length,2);
});
test('first print, retry from another device and out-of-order sync',()=>{
 assert.equal(sync(second).sequence,2);assert.equal(sync(second).sequence,2);
 const x=c.v93Sync_({receipts:[third,second]});
 assert.equal(x.refs119[third.bill],3);assert.equal(x.refs119[second.bill],2);
 assert.equal(x.receipts.length,3);
 assert.equal(c.v97ReceiptTools_({}).refs[third.bill],3);
 assert.equal(c.v119Lookup_(A)[second.bill],2);
 assert.throws(()=>sync({...second,fields:{cbV55RecCust:'Changed'}}),/conflict/);
 assert.equal(sync(third).sequence,3);
});
test('account isolation and sequential allocation despite caller book parameter',()=>{
 auth('B');assert.equal(sync(second,{book:'A'}).sequence,1);
 assert.equal(Object.keys(c.v97ReceiptTools_({}).refs).length,1);
 auth('A');assert.equal(c.v97ReceiptTools_({}).refs[second.bill],2);
 assert.equal(sync(sample()).sequence,4);
});
test('device with only legacy receipts reserves its highest JSK before other devices print',()=>{
 auth('C');c.v93Sync_({receipts:[],legacy119:27});
 assert.equal(sync(second).sequence,28);
 assert.equal(sync(third).sequence,29);
 assert.throws(()=>sync(sample(),{legacy119:-1}),/legacy/);
 assert.throws(()=>c.v97ReceiptTools_({legacy119:28}),/overlapping/);
 assert.equal(sync(sample()).sequence,30);
});
test('old two-column reference sheet migrates without replacing IDs or reissuing a number',()=>{
 auth('D');const sh=book('D').insertSheet('Receipt_References_V97');
 sh.getRange(1,1,2,2).setValues([['Receipt ID','Sequence'],[second.bill,9999]]);
 assert.equal(sync(third).sequence,10000);
 assert.equal(sync(second).sequence,9999);
 assert.equal(sh.rows[1][0],second.bill);assert.equal(sh.rows[1][1],9999);assert.equal(sh.rows[1][2],9999);
 assert.equal(c.v119BillLabel_(10000),'JSK-10000');
 assert.equal(c.v119BillLabel_(1),'JSK-0001');
 assert.equal(c.v119BillLabel_(2),'JSK-0002');
 sh.rows[2][2]=9999;assert.throws(()=>c.v97ReceiptTools_({}),/Duplicate/);
});
test('client late replies, offline printing, account changes and all three paper outputs',()=>{
 const element=()=>({value:'',className:'',after(){},classList:{contains:k=>k==='show'},setAttribute(){},addEventListener(){}});
 const field=element(),modal=element(),store=new Map();let who='A',cb,prints=0,queued=0;
 const document={createElement:element,getElementById:id=>id==='cbV63Bill'?field:id==='cbV55ReceiptModal'?modal:null,body:element()};
 const w={document,v94BillLabel:x=>x,cbV55PrintReceipt(){},v106ReceiptContext:()=>who,
   addEventListener(){},getComputedStyle:()=>({display:'none'}),statementContextKey:()=>who,
   navigator:{onLine:true},confirm:()=>true,receipt70Read:()=>({bills:[{bill:'JSK-0009'}]}),
   cb83Storage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},v93Queue:()=>queued++,
   callGasJsonp(a,x,fn){assert.equal(x.legacy119,9);assert.equal(a,'v93Sync');cb=fn;}};
 w.window=w;vm.createContext(w);vm.runInContext(script('jsk119'),w);
 field.value=second.bill;
 w.jsk119.numbered(second,()=>prints++);who='B';cb({ok:true,bill:second.bill,sequence:11});
 assert.equal(prints,0);assert.equal(queued,0);assert.match(w.v94BillLabel(second.bill),/^TEMP-/);
 who='A';w.navigator.onLine=false;
 w.jsk119.numbered(second,()=>prints++);assert.equal(prints,1);assert.equal(queued,1);
 w.navigator.onLine=true;w.jsk119.numbered(second,()=>prints++);cb({ok:true,bill:second.bill,sequence:11});
 assert.equal(prints,2);assert.equal(w.v94BillLabel(second.bill),'JSK-0011');
 assert.equal(w.v94BillLabel('JSK-0009'),'JSK-0009');
 vm.runInContext(html.match(/window\.v92Receipt=function\(r,size\)[^\n]+/)[0],w);
 for(const size of ['80mm','85mm','A5']){
  const data=w.v92Receipt({bill:second.bill,amt:1200,fee:0,discount:0,biz:{},items:[{name:'Service',qty:1,rate:1200}]},size);
  assert.match(data,/JSK-0011/);assert(!data.includes(second.bill));
 }
 who='B';assert.match(w.v94BillLabel(second.bill),/^TEMP-/);
 who='A';assert.equal(w.v94BillLabel(second.bill),'JSK-0011');
});
test('ordinary cashbook posts show JSK and retry a pre-upgrade description without a second entry',()=>{
 auth('E');assert.equal(sync(second).sequence,1);
 const tx={date:'2026-12-26',credit:12,debit:0,category:'CSC Services',description:'Receipt '+second.bill,cb80Id:'CB80-'+second.bill};
 const save=()=>c.saveTransaction_(tx);
 assert.ok(save().ok);const rows=c.v112LedgerRows_(book('E'),'2026-12').rows;
 assert.equal(rows.length,1);assert.equal(rows[0].r[2],'Receipt JSK-0001');
 assert.ok(save().ok);assert.equal(c.v112LedgerRows_(book('E'),'2026-12').rows.length,1);
 const old=book('E').getSheetByName(c.monthKeyToTabName_('2026-12'));
 old.getRange(6,3).setValue(tx.description);
 assert.ok(save().ok);assert.equal(old.getLastRow(),6);assert.equal(old.getRange(6,3).getValue(),tx.description);
 assert.equal(c.saveTransaction_({...tx,credit:13}).ok,false);
});
test('screen print route uses isolated frame, Android keeps native bridge',()=>{
 const print=script('paper119');
 assert(!print.includes('window.open('));assert.match(print,/view\.print\(\)/);
 assert.match(print,/allow-same-origin allow-modals/);assert(!print.includes('allow-scripts'));
 assert.match(print,/isNativePlatform\?\.\(\)\)return nativePrint/);
 assert.match(print,/rec\.owner===account\(\)/);
 assert.match(html,/printSection\('statementSection','Statement'\)/);
});
test('balance action is account scoped and hides Home values without changing ledger values',()=>{
 const code=html.split('const eye119=')[1].split("const star=tool(")[0];
 let masked=false,owner='A',current='A',state=false;const attrs={},eye={setAttribute:(a,b)=>attrs[a]=b};
 const h={el:()=>eye,one:()=>({append(){}}),home:{classList:{toggle:(k,v)=>masked=v,contains:()=>masked}},ready:()=>true,ctx:()=>current,owner,put:(k,v)=>{assert.equal(k,'hideAmounts119');state=v;}};
 vm.runInNewContext('const eye119='+code,h);
 assert(masked);eye.onclick();assert(!masked);assert.equal(attrs['aria-label'],'Hide amounts');
 eye.onclick();assert(masked&&state);current='B';eye.onclick();assert(masked);
 for(const sel of ['.cb64-value','.s115-in','.s115-out','.s115-due','.v102-money','.v103-recent-money','#v114StockAction'])assert.ok(html.includes('#cb64Home.masked119 '+sel));
 assert.ok(html.includes("get('hideAmounts119',false)"));
});
test('Windows rail only, native defaults to sky, night remains optional',()=>{
 assert.match(html,/html\[data-platform=windows\] body\.cb-desk #dock118\.mobile-dock\{\s*top:0!important;left:auto!important;right:0!important;/);
 assert.match(html,/grid-template-rows:repeat\(7,minmax\(65px,1fr\)\)/);
 assert.match(html,/dataset\.platform==='web'\?'ocean':'sky'/);
 assert.match(html,/Switch to night mode/);assert.ok(html.includes('Sky blue'));
});
console.log(count+' V119 checks passed on isolated fixtures.');

