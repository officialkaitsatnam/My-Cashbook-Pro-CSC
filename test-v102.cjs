const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const html=fs.readFileSync('index.html','utf8'),code=fs.readFileSync('Code.gs','utf8');
let tests=0;
function test(label,fn){fn();console.log('PASS '+label);tests++}
const props=new Map(),cache=new Map();
const service={getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)};
const c=vm.createContext({PropertiesService:{getScriptProperties:()=>service},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},CacheService:{getScriptCache:()=>({get:k=>cache.get(k)||null,getAll:keys=>Object.fromEntries(keys.filter(k=>cache.has(k)).map(k=>[k,cache.get(k)])),put:(k,v)=>cache.set(k,v),putAll:p=>Object.entries(p).forEach(([k,v])=>cache.set(k,v)),removeAll:keys=>keys.forEach(k=>cache.delete(k))})}});
vm.runInContext(code,c);
const account=(id,book='book-'+id)=>({id,email:id+'@example.invalid',book});
const plain=x=>JSON.parse(JSON.stringify(x));
test('Unauthenticated categories rejected',()=>assert.throws(()=>c.v102Categories_({categories:['CSC']}),/Authentication/));
test('Existing V93 categories preserved, new addition permanent and idempotent',()=>{
 c.cb83Account_=account('A');props.set('V93_CAT_A','["Existing"]');
 assert.deepEqual(plain(c.v102Categories_({categories:['New CSC','New CSC']})).categories,['Existing','New CSC']);
 assert.deepEqual(plain(c.v102Categories_({})).categories,['Existing','New CSC']);
 assert.equal(props.get('V93_CAT_A'),'["Existing","New CSC"]');
});
test('Multi-device additive merge and user isolation',()=>{
 c.cb83Account_=account('B');assert.deepEqual(plain(c.v102Categories_({})).categories,[]);
 c.v102Categories_({categories:['B private']});c.cb83Account_=account('A');
 assert.deepEqual(plain(c.v102Categories_({categories:['Device 2']})).categories,['Existing','New CSC','Device 2']);
 c.cb83Account_=account('B');assert.deepEqual(plain(c.v102Categories_({})).categories,['B private']);
});
test('Malformed and oversized additions cannot overwrite saved categories',()=>{
 c.cb83Account_=account('A');let old=props.get('V93_CAT_A');
 for(let categories of [null,'text',[42],['x'.repeat(81)],Array(101).fill('x'),Array.from({length:40},(_,i)=>i+'x'.repeat(79))]){
  assert.throws(()=>c.v102Categories_({categories}),/Invalid|limit/i);assert.equal(props.get('V93_CAT_A'),old);
 }
});
test('Cache is isolated by account AND linked book',()=>{
 c.cb83Account_=account('A');assert.equal(c.cbCachePutLarge_('dash',{amount:42},45),true);
 assert.equal(c.cbCacheGetLarge_('dash').amount,42);
 c.cb83Account_=account('B');assert.equal(c.cbCacheGetLarge_('dash'),null);
 c.cb83Account_=account('A','new-book');assert.equal(c.cbCacheGetLarge_('dash'),null);
 c.cb83Account_=account('A');c.cbCacheRemoveLarge_('dash');assert.equal(c.cbCacheGetLarge_('dash'),null);
});
const ui=html.match(/<script id="v102-platform">([\s\S]*?)<\/script>/)[1];
const extract=(start,end)=>ui.slice(ui.indexOf(start),ui.indexOf(end,ui.indexOf(start)));
class Opt{constructor(t,v){this.text=t;this.value=v;}}
const select=()=>({options:[],value:'',replaceChildren(...a){this.options=a;this.value=a[0]?.value||'';},add(o){this.options.push(o)}});
const fields={newCategory:select(),editCategory:select(),v89Category:select(),editModal:{classList:{contains:()=>true}}};
let saved=['Custom'],data=[{category:'Legacy'}],active='A';
const client=vm.createContext({Option:Opt,window:{},$:id=>fields[id],owner:()=>active,readCustomCategories:()=>saved,DEFAULT_CATEGORIES:['General','Shop Income'],allEntries:data});
vm.runInContext(extract('function validName','let busy='),client);
test('New/edit/filter dropdowns retain legacy and stored values',()=>{
 vm.runInContext('refresh()',client);
 for(let id of ['newCategory','editCategory','v89Category'])assert.deepEqual(fields[id].options.map(o=>o.value).sort(),['','Custom','General','Legacy','Shop Income'].sort());
 saved.push('New Service');vm.runInContext('refresh()',client);
 for(let id of ['newCategory','editCategory','v89Category'])assert.ok(fields[id].options.some(o=>o.value==='New Service'));
 client.window.v102SetCategory('editCategory','Old historic category');vm.runInContext('refresh()',client);assert.equal(fields.editCategory.value,'Old historic category');
});
test('Input validation prevents unsafe formula prefixes and duplicate blanks',()=>{
 for(let name of ['=SUM(1,2)','+cmd','-bad','@bad','<script>','a"b','', 'x'.repeat(81)])assert.throws(()=>client.validName(name));
 assert.equal(client.validName('  CSC   Services  '),'CSC Services');
});
test('Dropdown selection survives subsequent refresh',()=>{
 client.window.v102SetCategory('newCategory','New Service');
 vm.runInContext('refresh()',client);
 assert.equal(fields.newCategory.value,'New Service');
});
test('Account switch does not include other account categories',()=>{
 active='';saved=[];vm.runInContext('refresh()',client);
 assert.ok(!fields.newCategory.options.some(o=>o.value==='Custom'||o.value==='Legacy'));
});
let messages=[],scheduled=0;
Object.assign(client,{permitted:()=>!!active,context:()=>active,alert:m=>messages.push(m),cb83Storage:{setItem:(key,value)=>{saved=JSON.parse(value)}},CUSTOM_CATS_KEY:'categories',showStatus:()=>{},schedule:()=>scheduled++,renderCustomCategoryChips:()=>{},v102SetCategory:client.window.v102SetCategory,filterTable:()=>{},pending:false});
vm.runInContext(extract('function add(','function ask('),client);
test('Add category writes per-user preferences and selects immediately',()=>{
 active='A';saved=['Existing'];client.add('New CSC Work','newCategory');assert.ok(saved.includes('New CSC Work'));assert.equal(fields.newCategory.value,'New CSC Work');assert.equal(scheduled,1);
 client.add('new csc work','newCategory');assert.equal(saved.length,2);assert.equal(fields.newCategory.value,'New CSC Work');
});
test('Signed-out add is denied and does not save',()=>{
 active='';const old=saved.slice();client.add('Not Allowed','newCategory');assert.deepEqual(saved,old);assert.ok(messages.at(-1).includes('Sign in'));
});
vm.runInContext(extract('function cents','const ready=')+'\n'+extract('function csvCell','function exportFiltered'),client);
test('Category accounting uses integer paise',()=>{
 const result=plain(client.categoryTotals([{category:'CSC',credit:.1},{category:'CSC',credit:.2},{category:'CSC',debit:.1},{category:'Bill',debit:100}]));
 assert.deepEqual(result,[{name:'Bill',credit:0,debit:10000,count:1},{name:'CSC',credit:30,debit:10,count:3}]);
});
test('Filtered CSV escapes formula and quote injection',()=>{
 assert.equal(client.csvCell('=1+1'),'"\'=1+1"');assert.equal(client.csvCell('A,"B"'),'"A,""B"""');assert.equal(client.csvCell(-5,false),'"-5"');
});
test('Platform entry markers, build copies and app identities',()=>{
 assert.ok(html.includes('data-platform="web"'));
 assert.equal(JSON.parse(fs.readFileSync('capacitor.config.json')).appId,'com.mycashbook.pro');
 assert.equal(JSON.parse(fs.readFileSync('desktop/src-tauri/tauri.conf.json')).identifier,'com.mycashbookpro.csc.desktop');
 cp.execFileSync(process.execPath,['scripts/build.cjs']);
 cp.execFileSync(process.execPath,['desktop/prepare.cjs']);
 assert.ok(fs.readFileSync('www/index.html','utf8').includes('data-platform="android"'));
 assert.ok(fs.readFileSync('desktop/dist/index.html','utf8').includes('data-platform="windows"'));
 for(let path of ['www/stamp.png','desktop/dist/stamp.png'])assert.ok(fs.existsSync(path));
});
test('Credit and edit have real required select controls',()=>{
 for(let id of ['newCategory','editCategory'])assert.ok(new RegExp('<select id="'+id+'"[^>]*required').test(html));
 assert.ok(html.includes('v102Categories'));assert.ok(code.includes('action === "v102Categories"'));
});
console.log(tests+' V102 mock/static test groups passed. No live Google Sheets changes.');
