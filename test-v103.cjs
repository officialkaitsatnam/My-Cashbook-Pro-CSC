const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const ui=html.match(/<script id="v103-improvements">([\s\S]*?)<\/script>/)[1];
const c=vm.createContext({});vm.runInContext(ui.slice(ui.indexOf('function opening'),ui.indexOf('// UI starts here')),c);
const obj=x=>JSON.parse(JSON.stringify(x));let n=0;function t(name,fn){fn();n++;console.log('PASS '+name);}
t('Date validation and accepted formats',()=>{assert.equal(c.dateKey('18-12-2026'),'2026-12-18');assert.equal(c.dateKey('29/02/2024'),'2024-02-29');for(let x of ['2026-02-29','31-04-2026','2026-13-01','18/12-2026','12/18/2026'])assert.equal(c.dateKey(x),'');});
t('Exact monetary parsing',()=>{assert.equal(c.parseAmount('1.01'),101);assert.equal(c.parseAmount(''),0);assert.equal(c.parseAmount('0.1'),10);for(let x of ['-5','1.234','1e5','1,000','₹5','Infinity'])assert.throws(()=>c.parseAmount(x));});
t('Quoted comma, newline, escaped quotes, BOM and header ordering',()=>{let r=obj(c.parseBank('\uFEFFDescription,Debit,Date,Credit\r\n"A, ""B""\nC",0,18-12-2026,5.10'));assert.deepEqual(r,[{date:'2026-12-18',description:'A, "B"\nC',direction:'CREDIT',amount:510,sourceRow:2}]);});
t('Malformed CSV rejected without partial imports',()=>{let h='Date,Description,Credit,Debit\n';for(let x of ['2026-12-18,"x,1,0','2026-12-18,"x"y,1,0','2026-12-18,x,1,1','2026-12-18,x,0,0','2026-12-18,x,1','2026-12-18,x,1.001,0','2026-02-29,x,1,0'])assert.throws(()=>c.parseBank(h+x));assert.throws(()=>c.parseBank('Date,Description,Credit,Credit\n'));});
t('CSV row boundary',()=>{let h='Date,Description,Credit,Debit\n',v='2026-12-18,x,1,0\n';assert.equal(c.parseBank(h+v.repeat(5000)).length,5000);assert.throws(()=>c.parseBank(h+v.repeat(5001)),/5,000/);});
const row=(credit,debit,description='Payment [Bank]',rawDate='2026-12-18',category='General')=>({credit,debit,description,rawDate,category});
const csv=lines=>c.parseBank('Date,Description,Credit,Debit\n'+lines.join('\n'));
t('Unique match, statement-only and ledger-only; exact payment direction',()=>{
 let r=c.reconcile(csv(['2026-12-18,A,5,0','2026-12-18,B,0,10','2026-12-18,C,9,0']),[row(5,0),row(10,0),row(7,0)],'2026-12','Bank');
 assert.deepEqual(obj(r.counts),{possible:1,ambiguous:0,bankOnly:2,ledgerOnly:2});
});
t('Ambiguous duplicates not silently matched',()=>{let b=csv(['2026-12-18,A,5,0','2026-12-18,B,5,0']);for(let ledger of [[row(5,0)],[row(5,0),row(5,0)]]){let r=c.reconcile(b,ledger,'2026-12','Bank');assert.equal(r.counts.possible,0);assert.equal(r.counts.ambiguous,2);}assert.equal(c.reconcile(csv(['2026-12-18,A,5,0']),[row(5,0),row(5,0)],'2026-12','Bank').counts.ambiguous,1);});
t('Monthly and mode isolation, opening exclusion, no implied bank from free text',()=>{let b=csv(['2026-12-18,A,5,0','2026-11-18,B,5,0']);let entries=[row(5,0,'x [UPI]'),row(5,0,'opening balance [Bank]'),row(5,0,'Bank deposit'),row(5,0,'x [Bank]','2026-11-18'),row(5,0,'x [bank]')];let original=JSON.stringify(entries);let r=c.reconcile(b,entries,'2026-12','Bank');assert.equal(r.counts.possible,1);assert.equal(r.ignored,1);assert.equal(r.excluded,1);assert.equal(r.ledgerCount,1);assert.equal(JSON.stringify(entries),original);});
t('Category search & sort never mutate source',()=>{let rows=[{name:'CSC',credit:100,debit:50,count:1},{name:'Shop',credit:0,debit:200,count:2},{name:'CSC Other',credit:110,debit:0,count:3}];let saved=JSON.stringify(rows);assert.deepEqual(obj(c.categoryView(rows,'csc','credit')).map(x=>x.name),['CSC Other','CSC']);assert.deepEqual(obj(c.categoryView(rows,'','debit')).map(x=>x.name),['Shop','CSC','CSC Other']);assert.deepEqual(obj(c.categoryView(rows,'notfound','name')),[]);assert.equal(saved,JSON.stringify(rows));});
t('Export formula protection and numeric negative values',()=>{assert.equal(c.csvCell('  =1+1'),'"\'  =1+1"');assert.equal(c.csvCell('a,"b"'),'"a,""b"""');assert.equal(c.csvCell('-10.00',true),'"-10.00"');});
t('Read-only reconciliation script does not use network, storage or write APIs',()=>{assert.ok(!/\b(fetch|XMLHttpRequest|callGasJsonp|runBackend|localStorage|sessionStorage|cb83Storage)\b/.test(ui));assert.ok(ui.includes('chosen.text()'));});
t('Security guard and lifecycle hooks present',()=>{for(let marker of ['statementLoadedKey===statementContextKey(month())','statementLastSync','cb-v56-privacy-blur','cbLoginGateOverlay','pinLockOverlay','key!==identity()','token!==job','monthFilter'])assert.ok(ui.includes(marker));});
console.log(n+' V103 mock/static groups passed.');
