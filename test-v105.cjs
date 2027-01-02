const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const script=html.match(/<script id="v105-mobile">([\s\S]*?)<\/script>/)[1];
const css=html.match(/<style id="v105-mobile-style">([\s\S]*?)<\/style>/)[1];
let n=0;function test(name,fn){fn();n++;console.log('PASS '+name)}
class Elem{
 constructor(tag='',text=''){this.tag=tag;this.textContent=text;this.children=[];this.attrs={};this.events={};this.style={display:'none'};this.open=false;this.classes=new Set();this.classList={toggle:(x,b)=>b?this.classes.add(x):this.classes.delete(x)};}
 append(...a){this.children.push(...a);}
 replaceChildren(...a){this.children=a;}
 setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];} hasAttribute(k){return Object.hasOwn(this.attrs,k);}
 querySelectorAll(s){return this.lists?.[s]||[];}
 addEventListener(n,f){this.events[n]=f;}
 click(){this.events.click?.({target:this});}
 showModal(){this.open=true;}close(){this.open=false;}
 getBoundingClientRect(){return {left:10,right:390,top:500,bottom:700};}
}
function harness(platform='android',native=true){
 const add=new Elem('button'),body=new Elem('body'),tbody=new Elem('tbody'),recent=new Elem('ul'),login=new Elem(),pin=new Elem(),opened=[],observers=[];
 add.attrs.onclick="openNewEntryModal('CREDIT')";add.onclick=()=>opened.push('OLD');
 const mkRow=(type,date)=>{const row=new Elem('tr');let cells=Array.from({length:9},()=>new Elem('td'));cells[5].textContent=type;cells[7].textContent=date;let wa=new Elem('button'),edit=new Elem('button');wa.attrs.title='Send WhatsApp Reminder';edit.attrs.title='Edit';edit.attrs.onclick='editExisting()';cells[8].lists={button:[wa,edit]};row.lists={td:cells};return {row,cells,wa,edit};};
 const lena=mkRow('LENA (+)','-'),dena=mkRow('DENA (-)','Recovered: 18/12/2026 06:31 PM'),empty=new Elem('tr');empty.lists={td:[new Elem('td','No Udhaar records.')]};
 tbody.lists={tr:[lena.row,dena.row,empty]};
 const original='Udhaar Settled [UDH_SETTLE:UDH-123]';const display=new Elem('strong',original);recent.lists={'li strong':[display]};
 const ids={cbLoginGateOverlay:login,pinLockOverlay:pin,udhaarTableBody:tbody};let answer=null;
 const document={documentElement:{dataset:{platform}},body,getElementById:id=>ids[id]||null,querySelector:s=>({'.mobile-dock .v104-add-entry':add,'.v103-recent-list':recent}[s]||null),createElement:t=>{let e=new Elem(t);if(t==='dialog'&&!native)e.showModal=undefined;return e;}};
 const window={openNewEntryModal:type=>opened.push(type),cbV44OpenAddUdhaarPopup:()=>opened.push('UDHAAR'),prompt:()=>answer};
 class MO{constructor(fn){this.fn=fn;observers.push(this);}observe(el,options){this.el=el;this.options=options;}}
 vm.runInNewContext(script,{document,window,MutationObserver:MO,getComputedStyle:el=>el.style});
 const dialog=body.children[0],choices=dialog?.children[1]?.children,cancel=dialog?.children[2];
 return {add,dialog,choices,cancel,login,pin,opened,lena,dena,empty,display,original,observers,setAnswer:v=>{answer=v;}};
}
test('V119 desktop reuses the chooser without changing Android-only row decoration',()=>{for(const platform of ['web','windows']){const h=harness(platform);h.add.click();assert.equal(h.dialog.open,true);h.choices[1].click();assert.deepEqual(h.opened,['DEBIT']);assert.equal(h.lena.row.classes.has('v105-lena'),false);}});
test('Center Add shows +/− and removes old credit-only callback',()=>{const h=harness();assert.equal(h.add.attrs.onclick,undefined);assert.equal(h.add.onclick,null);assert.equal(h.add.children[0].textContent,'+/−');assert.equal(h.add.attrs['aria-haspopup'],'dialog');assert.equal(h.opened.length,0);h.add.click();assert.ok(h.dialog.open);assert.equal(h.opened.length,0);});
test('Credit and debit choices open the existing correct form once',()=>{const h=harness();h.add.click();h.choices[0].click();assert.equal(h.dialog.open,false);assert.deepEqual(h.opened,['CREDIT']);h.add.click();h.choices[1].click();assert.equal(h.dialog.open,false);assert.deepEqual(h.opened,['CREDIT','DEBIT']);});
test('Cancel and backdrop close without opening or saving a transaction',()=>{const h=harness();h.add.click();h.cancel.click();assert.equal(h.dialog.open,false);h.add.click();h.dialog.events.click({target:h.dialog,clientX:0,clientY:0});assert.equal(h.dialog.open,false);assert.deepEqual(h.opened,[]);});
test('Login and PIN overlay prevent chooser or close it safely',()=>{const h=harness();h.login.style.display='flex';h.add.click();assert.equal(h.dialog.open,false);h.login.style.display='none';h.add.click();assert.equal(h.dialog.open,true);h.pin.style.display='flex';h.observers.find(o=>o.el===h.pin).fn();assert.equal(h.dialog.open,false);h.choices[1].click();assert.deepEqual(h.opened,[]);});
test('Older WebView fallback offers both choices or cancellation',()=>{const h=harness('android',false);h.setAnswer(' C ');h.add.click();h.setAnswer('d');h.add.click();h.setAnswer(null);h.add.click();h.setAnswer('other');h.add.click();assert.deepEqual(h.opened,['CREDIT','DEBIT']);});
test('Udhaar rows retain all nine cells, original actions and recovery timestamps',()=>{const h=harness();assert.equal(h.lena.cells.length,9);assert.equal(h.dena.cells.length,9);assert.ok(h.lena.row.classes.has('v105-lena'));assert.ok(h.dena.row.classes.has('v105-dena'));assert.ok(h.lena.cells[7].classes.has('v105-empty-date'));assert.ok(!h.dena.cells[7].classes.has('v105-empty-date'));assert.equal(h.dena.cells[7].textContent,'Recovered: 18/12/2026 06:31 PM');assert.equal(h.lena.wa.attrs['aria-label'],'Send WhatsApp Reminder');assert.equal(h.lena.edit.attrs.onclick,'editExisting()');assert.equal(h.empty.classes.size,0);});
test('Udhaar card decorations refresh without altering data on later render',()=>{const h=harness(),o=h.observers.find(x=>x.el.tag==='tbody');assert.ok(o.options.subtree);h.lena.cells[5].textContent='DENA (-)';h.lena.cells[7].textContent='19/12/2026';o.fn();assert.ok(!h.lena.row.classes.has('v105-lena'));assert.ok(h.lena.row.classes.has('v105-dena'));assert.ok(!h.lena.cells[7].classes.has('v105-empty-date'));});
test('Recent settlement reference is removed from displayed text only',()=>{const h=harness();assert.equal(h.display.textContent,'Udhaar Settled');assert.equal(h.original,'Udhaar Settled [UDH_SETTLE:UDH-123]');h.display.textContent='Shop income [Cash]';h.observers.find(x=>x.el.tag==='ul').fn();assert.equal(h.display.textContent,'Shop income [Cash]');});
test('Android screen cards include all nine areas, filtered and empty rows, and print isolation',()=>{assert.ok(css.includes('@media screen'));for(let x of ['"date date serial"','"party party amount"','"note note note"','"type status status"','"settlement settlement settlement"','"actions actions actions"','tr[style*="display: none"]','td[colspan]','@media print{#v105EntryChoice{display:none!important}}','margin:0 auto!important'])assert.ok(css.includes(x),x);for(const line of css.split('\n').filter(x=>x.startsWith('html')))assert.match(line,/^html\[data-platform(?:=android\]|\] #v105EntryChoice)/);assert.ok(!/runBackend|callGasJsonp|localStorage|sessionStorage|fetch\(|innerHTML\s*=|\.submit\(/.test(script));});
test('Existing Udhaar row generation, print and settlement markers are retained',()=>{const f=html.slice(html.indexOf('    function renderUdhaarKhata()'),html.indexOf('    document.addEventListener("DOMContentLoaded", function()',html.indexOf('    function renderUdhaarKhata()')));for(let x of ['cbShareUdhaarWhatsApp39','cbV48OpenPartialPayModal','openEditUdhaarModal','toggleSettleUdhaar','deleteUdhaarEntry','r.settledDate','r.recoveredDate','r.amount','r.party','r.note'])assert.ok(f.includes(x),x);assert.ok(html.includes('var marker = "[UDH_SETTLE:"'));assert.ok(html.includes('printSelectedPartyStatement'));assert.ok(html.includes('cbV49SafePrint'));});
test('V106 third choice opens existing Udhaar entry form, with old WebView fallback',()=>{const h=harness();h.add.click();h.choices[2].click();assert.deepEqual(h.opened,['UDHAAR']);const f=harness('android',false);f.setAnswer('u');f.add.click();assert.deepEqual(f.opened,['UDHAAR']);});
console.log(n+' V105 mock/static test groups passed.');
