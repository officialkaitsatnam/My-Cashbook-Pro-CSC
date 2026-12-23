const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync('index.html','utf8');
const script=id=>html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
class El{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.value='';this.textContent='';this.className='';this.events={};this.open=false;this.classList={contains:()=>false};}
 append(...xs){this.children.push(...xs);if(this.tag==='select'&&this.children.length===xs.length&&xs[0])this.value=xs[0].value;}
 replaceChildren(...xs){this.children=xs;if(this.tag==='select')this.value=xs[0]?.value||'';}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,f){this.events[k]=f;}
 showModal(){this.open=true;}
 close(){this.open=false;this.events.close?.();}
 get options(){return this.children;}
 querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tag===tag?[x]:[]),...x.querySelectorAll(tag)]);}
 find(f){return f(this)?this:this.children.map(x=>x.find(f)).find(Boolean);}
 allText(){return this.textContent+' '+this.children.map(x=>x.allText()).join(' ');}
}
let entryType='';const body=new El('body'),pending=[],events={},timers=[];let account='A',nowOnline=true,confirmOk=true;let messages=[];
const doc={body,hidden:false,createElement:t=>new El(t),getElementById:id=>body.find(x=>x.id===id),querySelector:()=>null,addEventListener:()=>{}};
const nav={get onLine(){return nowOnline;}};
const w={v106ReceiptContext:()=>account,runBackend:()=>{},openEditFromButton:()=>{},addEventListener:(n,f)=>{(events[n]||(events[n]=[])).push(f);}};
let store=new Map(),currentKey=()=> 'cb65_pending:'+JSON.stringify([account,'backend','']);
const storage={getItem:k=>store.get(account+'|'+k)||null,setItem:(k,v)=>store.set(account+'|'+k,v)};
w.cb65Finish=t=>{let q=JSON.parse(storage.getItem(t.key)||'[]');storage.setItem(t.key,JSON.stringify(q.filter(x=>x.id!==t.id)))};
w.cb65Paint=()=>{};
const ctx=vm.createContext({document:doc,window:w,navigator:nav,Intl,Date,crypto:crypto.webcrypto,TextEncoder,MutationObserver:class{observe(){}},getComputedStyle:()=>({display:'none'}),setTimeout,clearTimeout,setInterval:f=>timers.push(f),alert:x=>messages.push(x),confirm:()=>confirmOk,callGasJsonp:(a,p,ok,fail)=>pending.push({a,p,ok,fail}),loadData:()=>{},cb83Storage:storage,statementContextKey:()=>JSON.stringify([account,'backend','']),allEntries:[{rowIndex:6,v112Key:'fingerprint'}],lastDeletedEntry:null,showAlert:()=>{},ensureCurrentMonthSelected:()=> '2026-12',openNewEntryModal:t=>{entryType=t}});


for(const id of ['v112-capture-core','v113-desk-ui','v113-sync-ui'])vm.runInContext(script(id),ctx);
const tick=()=>new Promise(r=>setImmediate(r)),button=(d,t)=>d.find(x=>x.tag==='button'&&x.textContent===t),field=(d,t)=>d.find(x=>x.tag==='label'&&x.textContent===t).children[0];
const empty={ok:true,today:'2026-12-23',items:[],offset:0,total:0,counts:{customers:0,appointments:0,tokens:0,deadlines:0}};
(async()=>{
 const d=doc.getElementById('v113Desk');w.v113OpenDesk();assert(d.open);assert.equal(pending[0].p.op,'list');pending.shift().ok(empty);await tick();field(d,'Name').value='Test customer';field(d,'Mobile (optional)').value='9999999999';confirmOk=false;await button(d,'Save customer').onclick();assert.equal(pending.length,0);confirmOk=true;button(d,'Save customer').onclick();await tick();let p=pending.shift();assert.equal(p.p.op,'customer');let request=p.p.id;p.fail();await tick();button(d,'Save customer').onclick();await tick();assert.equal(pending[0].p.id,request);pending.shift().ok({ok:true});await tick();pending.shift().ok({...empty,items:[{key:'x',name:'Test customer'}],total:1});await tick();assert.match(d.allText(),/Test customer/);console.log('V113 PASS UI customer save confirm and retry same ID');
 button(d,'Open profile').onclick();await tick();assert.equal(pending[0].p.op,'detail');account='B';timers.forEach(f=>f());assert(!d.open);pending.shift().ok({ok:true,customer:{name:'Private old account'},appointments:[],tokens:[],links:[],linkCount:0});await tick();assert.doesNotMatch(d.allText(),/Private old account/);console.log('V113 PASS UI customer session switch clears stale information');
 const q=[{id:'CB80-123456789012',kind:'main',payload:{date:'2026-12-23',description:'Offline draft',credit:25,category:'Shop'},queuedOffline:true}];storage.setItem(currentKey(),JSON.stringify(q));
 const sync=doc.getElementById('v113SyncDialog');w.v113OpenSync();assert(sync.open);assert.match(sync.allText(),/Offline draft/);assert.equal(pending.length,0);timers.forEach(f=>f());assert.equal(pending.length,0);
 confirmOk=false;await button(sync,'Retry same ID').onclick();assert.equal(pending.length,0);confirmOk=true;button(sync,'Retry same ID').onclick();await tick();assert.equal(pending[0].p.item.id,q[0].id);let f=pending.shift();f.ok({ok:false,code:'POSSIBLE_DUPLICATE',error:'Similar transaction'});await tick();assert.equal(pending[0].p.confirmDistinct,true);assert.equal(pending[0].p.item.id,q[0].id);pending.shift().ok({ok:true,id:q[0].id});await tick();assert.match(sync.allText(),/No pending entries/);console.log('V113 PASS UI explicit retry with duplicate confirmation, only confirmed removed');
 sync.close();storage.setItem(currentKey(),JSON.stringify(q));w.v113OpenSync();button(sync,'Auto-retry queued offline entries: OFF').onclick();await tick();assert.equal(storage.getItem('v113_auto:'+JSON.stringify([account,'backend',''])),'yes');assert.equal(pending.length,0);console.log('V113 PASS UI auto replay opt-in stored per account/backend');
})().catch(e=>{console.error(e);process.exitCode=1});
