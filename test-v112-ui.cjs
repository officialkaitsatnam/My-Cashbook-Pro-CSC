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
const ctx=vm.createContext({document:doc,window:w,navigator:nav,Intl,Date,crypto:crypto.webcrypto,TextEncoder,MutationObserver:class{observe(){}},getComputedStyle:()=>({display:'none'}),setTimeout,clearTimeout,setInterval:f=>timers.push(f),alert:x=>messages.push(x),confirm:()=>confirmOk,callGasJsonp:(a,p,ok,fail)=>pending.push({a,p,ok,fail}),loadData:()=>{},allEntries:[{rowIndex:6,v112Key:'fingerprint'}],lastDeletedEntry:null,showAlert:()=>{},ensureCurrentMonthSelected:()=> '2026-12',openNewEntryModal:t=>{entryType=t}});

for(const id of ['newDate','newDescription','newAmount']){const el=new El('input');el.id=id;body.append(el);}
for(const id of ['v112-capture-core','v112-smart-ui'])vm.runInContext(script(id),ctx);
const tick=()=>new Promise(r=>setImmediate(r)),button=(d,t)=>d.find(x=>x.tag==='button'&&x.textContent===t),field=(d,t)=>d.find(x=>x.tag==='label'&&x.textContent===t).children[0];
const reg={ok:true,budgets:[],accounts:[],history:[],rules:[],reminders:[],due:[],partials:[],links:[],transfers:[],alerts:[],linkReview:[]};
const report={ok:true,entries:[],report:{credit:0,debit:0,net:0,opening:0,categories:{},business:{credit:0,debit:0},personal:{credit:0,debit:0},unclassified:{credit:0,debit:0}}};
(async()=>{
 const d=doc.getElementById('v112Dialog');
 w.v112OpenSmart('capture');assert(d.open);assert.equal(pending.length,0);d.find(x=>x.tag==='textarea').value='Grand Total: Rs. 125.00';await button(d,'Detect bill total').onclick();assert.equal(field(d,'Amount ₹').value,'125.00');field(d,'Description (edit)').value='Office supplies';confirmOk=false;await button(d,'Continue to normal entry form').onclick();assert(d.open);confirmOk=true;await button(d,'Continue to normal entry form').onclick();assert(!d.open);assert.equal(entryType,'DEBIT');assert.equal(doc.getElementById('newAmount').value,'125.00');assert.equal(pending.length,0);console.log('V112 PASS UI local bill draft, no automatic save, explicit confirmation');
 w.v112OpenSmart('overview');assert.equal(pending[0].p.op,'list');pending.shift().ok(reg);await tick();assert.equal(pending[0].p.op,'report');pending.shift().ok(report);await tick();assert.match(d.allText(),/Advanced ledger search/);
 field(d,'Category').value='Rent';field(d,'Monthly limit ₹').value='500';button(d,'Save budget').onclick();await tick();assert.equal(pending[0].p.paise,50000);let id=pending[0].p.id;pending.shift().fail();await tick();button(d,'Save budget').onclick();await tick();assert.equal(pending[0].p.id,id);pending.shift().ok({ok:true});await tick();pending.shift().ok(reg);await tick();pending.shift().ok(report);await tick();console.log('V112 PASS UI budget requires confirmation and reuses ID on retry');
 d.close();w.v112OpenSmart('history');assert.equal(pending.length,1);account='B';timers.forEach(f=>f());assert(!d.open);pending.shift().ok({...reg,history:[{values:[0,0,'Private data']}]});await tick();assert.doesNotMatch(d.allText(),/Private data/);console.log('V112 PASS UI changed account discards stale data');
 w.deleteRow(6);assert.equal(pending[0].p.op,'delete');assert.equal(pending[0].p.key,'fingerprint');let del=pending.shift();del.fail();w.deleteRow(6);assert.equal(pending[0].p.id,del.p.id);pending.shift().ok({ok:true});console.log('V112 PASS UI delete calls archive route, retries same ID');
})().catch(e=>{console.error(e);process.exitCode=1});
