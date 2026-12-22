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
const body=new El('body'),pending=[],events={},timers=[];let account='A',nowOnline=true,confirmOk=true;let messages=[];
const doc={body,hidden:false,createElement:t=>new El(t),getElementById:id=>body.find(x=>x.id===id),querySelector:()=>null,addEventListener:()=>{}};
const nav={get onLine(){return nowOnline;}};
const w={v106ReceiptContext:()=>account,addEventListener:(n,f)=>{(events[n]||(events[n]=[])).push(f);}};
const ctx=vm.createContext({document:doc,window:w,navigator:nav,Intl,Date,crypto:crypto.webcrypto,TextEncoder,MutationObserver:class{observe(){}},getComputedStyle:()=>({display:'none'}),setTimeout,clearTimeout,setInterval:f=>timers.push(f),alert:x=>messages.push(x),confirm:()=>confirmOk,callGasJsonp:(a,p,ok,fail)=>pending.push({a,p,ok,fail}),loadData:()=>{}});
for(const id of ['v107-bank-parser','v111-bank-parser','v107-bank-ui','v111-accounts-ui'])vm.runInContext(script(id),ctx);
const tick=()=>new Promise(r=>setImmediate(r)),response={ok:true,v109:true,configured:true,last:{},pending:0,history:0,counts:{pending:0,posted:0,ignored:0},banks:['SBI','HDFC'],matched:0,totals:{count:0,credit:0,debit:0,possibleDuplicates:0},items:[]};
const reg={ok:true,accounts:[{id:'A111-1',name:'HDFC',kind:'bank',bank:'HDFC',last4:'1234',date:'2026-12-01',opening:100000,balance:100000},{id:'A111-2',name:'Cash',kind:'cash',date:'2026-12-01',opening:50000,balance:50000}],movements:[],movementCount:0};
const button=(d,txt)=>d.find(x=>x.tag==='button'&&x.textContent===txt),field=(d,txt)=>d.find(x=>x.tag==='label'&&x.textContent===txt).children[0];
(async()=>{
 const d=doc.getElementById('v107BankDialog'),a=doc.getElementById('v111AccountsDialog');
 const raw='Rs.10.00 is debited from your account ending 1234 on 12-12-26. HDFC';
 assert.equal(w.v111OfferSharedAlert(raw),true);assert.ok(d.open);assert.equal(pending.length,1);assert.equal(pending[0].a,'v107List');
 pending.shift().ok(response);await tick();
 const bodyField=d.find(x=>x.attrs['aria-label']==='Bank alert text');
 assert.equal(bodyField.value,raw);assert.equal(d.find(x=>x.attrs['aria-label']==='Bank label').value,'HDFC');
 assert.equal(d.find(x=>x.attrs['aria-label']==='Alert date').value,'2026-12-12');assert.equal(pending.length,0);
 assert.equal(w.v111OfferSharedAlert('Another message'),false);assert.equal(bodyField.value,raw);
 button(d,'Detect & queue').onclick();for(let i=0;i<50&&!pending.length;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(pending[0].a,'v107Import');assert.equal(pending[0].p.items[0].paise,1000);assert.doesNotMatch(JSON.stringify(pending[0].p),/your account/);
 pending.shift().ok({ok:true,added:1});await tick();assert.equal(pending[0].a,'v107List');pending.shift().ok(response);await tick();assert.equal(bodyField.value,'');
 d.close();assert.equal(w.v111OfferSharedAlert('Your OTP is 000000'),false);assert.ok(!d.open);assert.ok(messages.length);
 console.log('V111 PASS UI shared message opens local preview only, no overwrite, explicit normalized import, no OTP');
 account='';assert.equal(w.v111OfferSharedAlert(raw),false);assert.ok(!d.open);account='A';
 w.v111OpenAccounts();assert.ok(a.open);assert.equal(pending[0].a,'v111Accounts');assert.equal(pending[0].p.op,'list');assert.equal(w.v111OfferSharedAlert(raw),false);
 pending.shift().ok(reg);await tick();
 assert.match(a.allText(),/HDFC/);
 field(a,'From account').value='A111-1';field(a,'To account').value='A111-2';field(a,'Amount (₹)').value='12.34';field(a,'Date').value='2026-12-12';
 confirmOk=false;button(a,'Record transfer').onclick();await tick();assert.equal(pending.length,0);
 confirmOk=true;button(a,'Record transfer').onclick();await tick();assert.equal(pending[0].p.paise,1234);const ident=pending[0].p.id;
 pending.shift().fail();await tick();assert.equal(button(a,'Record transfer').disabled,true);
 button(a,'Refresh accounts').onclick();pending.shift().ok(reg);await tick();button(a,'Record transfer').onclick();await tick();assert.equal(pending[0].p.id,ident);
 pending.shift().ok({...reg,accounts:reg.accounts.map((x,i)=>({...x,balance:x.balance+(i?1234:-1234)})),movements:[{type:'transfer',from:'A111-1',to:'A111-2',date:'2026-12-12',paise:1234,note:'Internal transfer'}],movementCount:1});await tick();
 assert.match(a.allText(),/Internal transfer/);
 console.log('V111 PASS UI transfer confirmation, offline/failed request blocks saves, idempotent retry and register-only history');
 button(a,'Refresh accounts').onclick();assert.equal(pending.length,1);account='B';timers.forEach(f=>f());assert.equal(a.open,false);pending.shift().ok(reg);await tick();assert.doesNotMatch(a.allText(),/HDFC • 1234/);
 console.log('V111 PASS UI account switch clears register and discards stale response');
 console.log('3 V111 UI interaction test groups passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
