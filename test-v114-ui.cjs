const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync('index.html','utf8'),script=html.match(/<script id="v114-ui">([\s\S]*?)<\/script>/)[1];
class El{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.value='';this.textContent='';this.className='';this.events={};this.open=false;this.classList={contains:()=>false};}
 append(...xs){this.children.push(...xs);if(this.tag==='select'&&this.children.length===xs.length&&xs[0])this.value=xs[0].value;}
 replaceChildren(...xs){this.children=xs;if(this.tag==='select')this.value=xs[0]?.value||'';}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,f){this.events[k]=f;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}
 querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tag===tag?[x]:[]),...x.querySelectorAll(tag)]);}
 find(f){return f(this)?this:this.children.map(x=>x.find(f)).find(Boolean);}
 allText(){return this.textContent+' '+this.children.map(x=>x.allText()).join(' ');}
}
const body=new El('body'),home=new El('div'),pending=[],timers=[];let account='A',online=true,confirmOk=true,promptAnswer='Fix',alerts=[];
const doc={body,hidden:false,createElement:t=>new El(t),getElementById:id=>body.find(x=>x.id===id),querySelector:q=>q.includes('#cb64Home')?home:null,querySelectorAll:q=>q==='dialog[open]'?body.children.filter(x=>x.tag==='dialog'&&x.open):[],addEventListener(){}};
const w={v106ReceiptContext:()=>account};
const ctx=vm.createContext({document:doc,window:w,navigator:{get onLine(){return online;}},Intl,Date,crypto:crypto.webcrypto,MutationObserver:class{observe(){}},getComputedStyle:()=>({display:'none'}),setInterval:f=>timers.push(f),alert:x=>alerts.push(x),confirm:()=>confirmOk,prompt:()=>promptAnswer,callGasJsonp:(a,p,ok,fail)=>pending.push({a,p,ok,fail})});
vm.runInContext(script,ctx);
const tick=()=>new Promise(r=>setImmediate(r)),button=(d,t)=>d.find(x=>x.tag==='button'&&x.textContent===t),field=(d,t)=>d.find(x=>x.tag==='label'&&x.textContent===t).children[0];
const d=doc.getElementById('v114Dialog'),empty={ok:true,today:'2026-12-23',products:[],suppliers:[],history:[],total:0,offset:0,stockValue:0,supplierDue:0,low:0};
const product={key:'P1',rev:'R1',name:'Paper',sku:'P',qty:5,value:5000,low:2,archived:false};
const supplier={key:'S1',rev:'R2',name:'Supplier',mobile:'',due:3000,archived:false};
const data={...empty,products:[product],suppliers:[supplier],stockValue:5000,supplierDue:3000};
async function act(t){button(d,t).onclick();await tick();}
function answer(p){assert(pending.length);pending.shift().ok(p);}
(async()=>{
 assert.equal(pending.length,0);assert.equal(home.children.length,3);
 w.v114OpenBusiness('stock');assert(d.open);assert.equal(pending[0].a,'v114Business');answer(empty);await tick();
 field(d,'Product name').value='Paper';field(d,'SKU (optional)').value='P';
 confirmOk=false;await act('Save product');assert.equal(pending.length,0);
 confirmOk=true;await act('Save product');assert.equal(pending[0].p.op,'product');let id=pending[0].p.id;pending.shift().fail(Error('Network'));await tick();
 await act('Save product');assert.equal(pending[0].p.id,id);answer({ok:true});await tick();answer(data);await tick();assert.match(d.allText(),/Paper/);assert.match(home.allText(),/Last loaded:/);console.log('V114 PASS UI confirmation, failure retry uses same request ID; confirmed data rendered');
 // Because this simulated DOM does not automatically move existing nodes,
 // test the selection via the same form instance and trigger a purchase.
 field(d,'Product').value='P1';field(d,'Quantity (whole units)').value='2';field(d,'Cost per unit ₹').value='12.34';field(d,'Already paid ₹').value='10';field(d,'Supplier').value='S1';
 await act('Review & save');assert.equal(pending[0].p.qty,2);assert.equal(pending[0].p.unit,1234);assert.equal(pending[0].p.paid,1000);assert.equal(pending[0].p.supplier,'S1');
 let p=pending.shift();p.ok({ok:false,code:'POSSIBLE_DUPLICATE',error:'Review duplicate'});await tick();assert.equal(pending[0].p.id,p.p.id);assert.equal(pending[0].p.confirmDistinct,true);answer({ok:true});await tick();answer(data);await tick();console.log('V114 PASS UI exact paise, selected supplier, same-ID duplicate confirmation');
 await act('Bank match');assert.equal(pending[0].a,'v114Reconcile');assert.equal(pending[0].p.op,'list');answer({ok:true,items:[{id:'B1',bank:'HDFC',date:'2026-12-23',direction:'CREDIT',paise:5025,status:'pending'}],banks:['HDFC'],total:1,offset:0});await tick();
 await act('Find existing entry');assert.equal(pending[0].p.alert,'B1');answer({ok:true,matched:false,total:1,items:[{description:'Manual bank receipt',date:'2026-12-23',category:'Shop',month:'2026-12',key:'K1',paise:5025}]});await tick();
 confirmOk=false;await act('Confirm this existing entry');assert.equal(pending.length,0);confirmOk=true;await act('Confirm this existing entry');assert.equal(pending[0].p.op,'match');assert.equal(pending[0].p.confirmed,true);assert.equal(pending[0].p.key,'K1');answer({ok:true});await tick();answer({ok:true,items:[{id:'B1',bank:'HDFC',date:'2026-12-23',direction:'CREDIT',paise:5025,status:'matched',matched:true}],banks:['HDFC'],total:1,offset:0});await tick();console.log('V114 PASS UI reconciliation requires explicit confirmation and never invokes bank posting');
 await act('Review match / unmatch');assert.equal(pending[0].p.op,'candidates');account='B';timers.forEach(f=>f());assert(!d.open);assert.doesNotMatch(home.allText(),/Last loaded:/);answer({ok:true,matched:true,items:[{description:'OLD PRIVATE DATA'}]});await tick();assert.doesNotMatch(d.allText(),/OLD PRIVATE DATA/);console.log('V114 PASS UI stale response discarded after account switch');
 online=false;w.v114OpenBusiness('stock');await tick();assert.equal(pending.length,0);assert.match(d.allText(),/connect to internet/);d.close();console.log('V114 PASS UI offline guard does not send mutation');
})().catch(e=>{console.error(e);process.exitCode=1;});
