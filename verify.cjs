const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'), cp=require('node:child_process');
const source=fs.readFileSync('Code.gs','utf8'); const c=vm.createContext({});new vm.Script(source).runInContext(c);
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
const html=fs.readFileSync('index.html','utf8');
let scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(x=>! /\bsrc\s*=/.test(x[1]) && !/type\s*=\s*["'](?:application\/json|application\/ld\+json)/i.test(x[1]));
test('Frontend syntax ('+scripts.length+' inline blocks)',()=>scripts.forEach((x,i)=>new vm.Script(x[2],{filename:'inline-'+i})));
test('Build scripts syntax',()=>['scripts/build.cjs','scripts/native.cjs'].forEach(x=>cp.execFileSync(process.execPath,['--check',x])));
test('Version and application identity',()=>{assert.equal(JSON.parse(fs.readFileSync('package.json')).version,'111.0.0');assert.equal(JSON.parse(fs.readFileSync('capacitor.config.json')).appId,'com.mycashbook.pro');});
test('Money rounding',()=>{assert.equal(c.cb97Money_(0.1+0.2),0.3);assert.equal(c.cb97Money_(-1.005),-1.01);});
test('Month rollover',()=>{assert.equal(c.getPreviousMonthKey_('2027-01'),'2026-12');assert.equal(c.getNextMonthKey_('2026-12'),'2027-01');});
test('Legacy money format',()=>assert.equal(c.parseMoney_('₹1,234.50'),1234.5));
test('Ledger recalculation with mock sheet',()=>{const writes={};const rows=[[1,'','A',0.1,0,0],[2,'','B',0.2,0,0],[3,'','C',0,0.1,0]];const sh={getLastRow:()=>8,getRange:(...a)=>({getValues:()=>rows,setValues:v=>{writes[a.join(',')]=JSON.parse(JSON.stringify(v));}})};c.recalculateMonthSheet_(sh,5);assert.deepEqual(writes['6,6,3,1'],[[0.1],[0.3],[0.2]]);assert.deepEqual(writes['A3:G3'],[[0.3,'',0.1,'',0.2,'',3]]);});
test('Unauthenticated storage denied',()=>assert.throws(()=>c.getTargetSpreadsheet_(),/Authentication required/));
test('Session mapping isolation',()=>{c.CacheService={getScriptCache:()=>({get:()=>JSON.stringify({id:'USR-A',book:'old'})})};c.PropertiesService={getScriptProperties:()=>({getProperty:()=> 'new'})};assert.throws(()=>c.cb83Session_('a'.repeat(72)),/storage changed/);});
test('Bundle propagates backend failure',()=>{c.Session={getScriptTimeZone:()=> 'Asia/Kolkata'};c.getDashboardData_=()=>({ok:false,error:'test'});assert.equal(c.getInitialBundle_('2026-12').ok,false);});
console.log(count+' test groups passed. Mock/static only; no live service.');
