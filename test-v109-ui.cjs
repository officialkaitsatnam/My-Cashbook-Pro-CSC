const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('index.html','utf8').match(/<script id="v107-bank-ui">([\s\S]*?)<\/script>/)[1];
class El{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.value='';this.textContent='';this.className='';this.events={};this.open=false;this.classList={contains:()=>false};}
 append(...xs){this.children.push(...xs);if(this.tag==='select'&&this.children.length===xs.length&&xs[0])this.value=xs[0].value;}
 replaceChildren(...xs){this.children=xs;}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,f){this.events[k]=f;}
 showModal(){this.open=true;}
 close(){this.open=false;this.events.close?.();}
 get options(){return this.children;}
 querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tag===tag?[x]:[]),...x.querySelectorAll(tag)]);}
 find(f){return f(this)?this:this.children.map(x=>x.find(f)).find(Boolean);}
 allText(){return this.textContent+' '+this.children.map(x=>x.allText()).join(' ');}
}
const body=new El('body'),pending=[],events={};let account='A',nowOnline=true;
const doc={body,hidden:false,createElement:t=>new El(t),getElementById:id=>body.find(x=>x.id===id),querySelector:()=>null,addEventListener:()=>{}};
const nav={get onLine(){return nowOnline;}};
const w={v106ReceiptContext:()=>account,addEventListener:(n,f)=>events[n]=f};
const ctx=vm.createContext({document:doc,window:w,navigator:nav,Intl,Date,MutationObserver:class{observe(){}},getComputedStyle:()=>({display:'none'}),setTimeout,clearTimeout,setInterval:()=>0,alert:()=>{},confirm:()=>true,callGasJsonp:(a,p,ok,fail)=>pending.push({a,p,ok,fail}),loadData:()=>{}});
vm.runInContext(script,ctx);
const tick=()=>new Promise(r=>setImmediate(r));
const response=(bank='SBI',count=1)=>({ok:true,v109:true,configured:true,last:{},pending:count,history:0,counts:{pending:count,posted:0,ignored:0},banks:['SBI','HDFC'],matched:count,totals:{count,credit:12345,debit:0,possibleDuplicates:0},items:[{id:'B1',bank,last4:'1234',date:'2026-12-18',direction:'CREDIT',paise:12345,sources:['gmail'],status:'pending'}]});
(async()=>{
 w.v107OpenBankSync();const d=doc.getElementById('v107BankDialog');assert.ok(d.open);assert.equal(pending.length,1);
 // Latest filter is queued while first request is in flight.
 const dir=d.find(x=>x.attrs['aria-label']==='Transaction type');dir.value='DEBIT';dir.onchange();assert.equal(pending.length,1);
 pending.shift().ok(response());await tick();assert.equal(pending.length,1);assert.equal(pending[0].p.direction,'DEBIT');
 pending.shift().ok(response('HDFC'));await tick();assert.match(d.allText(),/HDFC • 1234/);assert.doesNotMatch(d.allText(),/SBI • 1234/);
 console.log('V109 PASS live UI harness: filter changes queued, stale first response suppressed');
 // Offline controls are disabled and no requests submitted.
 nowOnline=false;events.offline();const post=d.find(x=>x.tag==='button'&&x.textContent==='Post entry');assert.equal(post.disabled,true);post.onclick();assert.equal(pending.length,0);
 nowOnline=true;events.online();assert.equal(pending.length,1);
 d.close();account='B';w.v107OpenBankSync();pending.shift().ok(response('SBI'));await tick();assert.equal(pending.length,1);
 pending.shift().ok(response('HDFC'));await tick();assert.doesNotMatch(d.allText(),/SBI • 1234/);assert.match(d.allText(),/HDFC • 1234/);
 console.log('V109 PASS live UI harness: offline guarded and old-account in-flight result discarded');
 // Capability negotiation with unchanged V108 backend.
 d.close();w.v107OpenBankSync();pending.shift().ok({ok:true,configured:true,last:{},pending:1,history:0,items:response().items});await tick();
 assert.match(d.allText(),/Upgrade main Code.gs/);assert.match(d.allText(),/SBI • 1234/);
 assert.equal(d.find(x=>x.tag==='option'&&x.value==='posted').disabled,true);
 console.log('V109 PASS live UI harness: V108 backend fallback renders pending alerts');
 // A failed refresh must leave previous data read-only until a successful result.
 const refresh=d.find(x=>x.tag==='button'&&x.textContent==='Refresh inbox');
 refresh.onclick();assert.equal(pending.length,1);assert.equal(refresh.disabled,true);
 refresh.onclick();assert.equal(pending.length,1);
 pending.shift().fail(Error('Mock timeout'));await tick();
 assert.equal(refresh.disabled,false);assert.match(d.allText(),/Refresh failed/);
 const stale=d.find(x=>x.tag==='button'&&x.textContent==='Post entry');assert.equal(stale.disabled,true);stale.onclick();assert.equal(pending.length,0);
 refresh.onclick();pending.shift().ok(response('HDFC'));await tick();
 assert.equal(d.find(x=>x.tag==='button'&&x.textContent==='Post entry').disabled,false);
 console.log('V110 PASS UI read timeout, duplicate refresh suppression, stale alerts read-only and retry');
 d.close();console.log('4 V109/V110 UI interaction test groups passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
