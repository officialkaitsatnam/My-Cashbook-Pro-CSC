const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const script=html.match(/<script id="v104-mobile">([\s\S]*?)<\/script>/)[1];
const css=html.match(/<style id="v104-mobile-style">([\s\S]*?)<\/style>/)[1];
let n=0;function test(name,fn){fn();n++;console.log('PASS '+name)}
class Elem {
 constructor(id='',attrs={}){this.id=id;this.attrs=attrs;this.style={display:'none'};this.children=[];this.parentElement=null;this.textContent='';this.value='';this.classes=new Set();this.classList={add:x=>this.classes.add(x),contains:x=>this.classes.has(x),toggle:(x,b)=>b?this.classes.add(x):this.classes.delete(x)};}
 getAttribute(k){return this.attrs[k]||null} setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]} hasAttribute(k){return Object.hasOwn(this.attrs,k)}
 get nextElementSibling(){if(!this.parentElement)return null;return this.parentElement.children[this.parentElement.children.indexOf(this)+1]||null}
 append(...items){for(const x of items){if(x.parentElement)x.parentElement.children=x.parentElement.children.filter(c=>c!==x);x.parentElement=this;this.children.push(x)}}
 after(x){let p=this.parentElement;let at=p.children.indexOf(this);if(x.parentElement)x.parentElement.children=x.parentElement.children.filter(c=>c!==x);x.parentElement=p;p.children.splice(at+1,0,x)}
 before(x){let p=this.parentElement;let at=p.children.indexOf(this);if(x.parentElement)x.parentElement.children=x.parentElement.children.filter(c=>c!==x);x.parentElement=p;p.children.splice(at,0,x)}
 closest(s){return this.closestMap?.[s]||null} querySelector(s){return this.queries?.[s]||null} querySelectorAll(s){return this.queryLists?.[s]||[]}
 addEventListener(n,fn){this.events??={};this.events[n]=fn}
}
function harness(platform){
 let ids={};const add=(id,attrs)=>ids[id]=new Elem(id,attrs);let observers=[];
 const root=new Elem(),nav=new Elem(),subtitle=new Elem(),plus=new Elem('',{onclick:"openNewEntryModal('CREDIT')"});
 const sections=['cb64Home','statementSection','cb64UdhaarHome','udhaarSection','analyticsPageSection','profilePageSection'];sections.forEach(x=>add(x));ids.cb64Home.style.display='block';
 const views=['HOME','STATEMENT','UDHAAR_HOME','ANALYTICS','PROFILE'];const buttons=views.map(x=>new Elem('',{onclick:"switchView('"+x+"', 'nav')"}));
 nav.queryLists={'button[onclick*="switchView"]':buttons};nav.queries={'button[onclick*="openNewEntryModal"]':plus};
 const table=add('tableBody'),edit=new Elem('',{'data-row':'13'}),del=new Elem('',{onclick:'deleteRow(13)'});table.queryLists={'button[data-row],button[onclick^="deleteRow"]':[edit,del]};
 const section=ids.statementSection,wrap=new Elem(),status=new Elem(),label=new Elem(),catLabel=new Elem(),cat=add('v89Category'),mode=add('v89PrintMode'),cta=new Elem();
 status.queries={'.v102-cat-status':new Elem()};wrap.append(catLabel,label,cta);catLabel.append(cat);label.append(mode);section.append(wrap,status);cat.closestMap={'.no-print':wrap};mode.closestMap={'label':label};
 for(const id of ['newCategory','editCategory','newPaymentMode','editPaymentMode']){let e=add(id),col=new Elem();e.closestMap={[id.includes('Category')?'.col-7':'.col-5']:col};}
 add('newEntryModal');add('newEntryHeader');add('entryType').value='CREDIT';add('searchInput');
 let a=add('v88MyStatement'),b=add('v88MyUdhaar');root.append(a,b);
 const document={documentElement:{dataset:{platform}},getElementById:id=>ids[id]||null,querySelector:s=>({'.brand-subtitle-italic':subtitle,'.mobile-dock':nav}[s]||null),createElement:t=>new Elem(t)};
 class MO{constructor(fn){this.fn=fn;observers.push(this)}observe(){}}
 vm.runInNewContext(script,{document,MutationObserver:MO,getComputedStyle:e=>e.style});
 return {ids,nav,subtitle,plus,buttons,wrap,label,status,edit,del,root,observers};
}
test('V104 script exits on web and Windows',()=>{for(let p of ['web','windows'])vm.runInNewContext(script,{document:{documentElement:{dataset:{platform:p}},getElementById(){throw Error('Non-mobile DOM modification')}}});});
test('Visible Add button retains its existing entry handler',()=>{let h=harness('android');assert.ok(h.plus.classes.has('v104-add-entry'));assert.equal(h.plus.attrs.onclick,"openNewEntryModal('CREDIT')");assert.equal(h.plus.children[0].textContent,'Add');assert.equal(h.subtitle.textContent,'V113.1');});
test('Active navigation follows visible section, including Udhaar and Profile',()=>{let h=harness('android');assert.ok(h.buttons[0].classes.has('active'));h.ids.cb64Home.style.display='none';h.ids.udhaarSection.style.display='block';h.observers[0].fn();assert.ok(h.buttons[2].classes.has('active'));assert.equal(h.buttons[2].attrs['aria-current'],'page');assert.ok(!h.buttons[0].classes.has('active'));h.ids.udhaarSection.style.display='none';h.ids.profilePageSection.style.display='block';h.observers[0].fn();assert.ok(h.buttons[4].classes.has('active'));});
test('Category fields stay in place and receive full-width mobile styling',()=>{let h=harness('android');for(let id of ['newCategory','editCategory'])assert.ok(h.ids[id].closest('.col-7').classes.has('v104-category-col'));for(let id of ['newPaymentMode','editPaymentMode'])assert.ok(h.ids[id].closest('.col-5').classes.has('v104-mode-col'));});
test('Debit amount label styling changes when entry type changes',()=>{let h=harness('android');assert.ok(!h.ids.newEntryModal.classes.has('v104-debit'));h.ids.entryType.value='DEBIT';h.observers[1].fn();assert.ok(h.ids.newEntryModal.classes.has('v104-debit'));h.ids.entryType.value='CREDIT';h.ids.newEntryModal.events['shown.bs.modal']();assert.ok(!h.ids.newEntryModal.classes.has('v104-debit'));});
test('Print layout and export/sync controls are moved, not recreated',()=>{let h=harness('android');let det=h.wrap.nextElementSibling;assert.equal(det.id,'details');assert.equal(det.className,'v104-extra no-print');assert.ok(det.children.includes(h.label));assert.ok(det.children.includes(h.status));assert.equal(h.ids.v89PrintMode.parentElement,h.label);assert.equal(h.ids.v89Category.parentElement.parentElement,h.wrap);});
test('Admin and ledger action nodes preserve original identities',()=>{let h=harness('android');let d=h.root.children[0];assert.equal(d.className,'v104-admin-links');assert.deepEqual(d.children,[h.ids.v88MyStatement,h.ids.v88MyUdhaar]);assert.equal(h.edit.attrs['aria-label'],'Edit transaction');assert.equal(h.del.attrs.onclick,'deleteRow(13)');});
test('CSS scope is Android screen only; filters and empty rows retained',()=>{assert.ok(css.includes('@media screen'));assert.ok(!css.includes('@media print'));for(let line of css.split('\n').filter(x=>x.trim().startsWith('html')))assert.match(line.trim(),/^html\[data-platform=android\]/);for(let marker of ['grid-template-areas:"date date serial" "desc desc desc" "cat cat cat" "credit debit balance" "actions actions actions"','tr[style*="display: none"]','td[colspan]','::before{content:"Balance"}','v104-add-entry','[hidden]{display:none!important}'])assert.ok(css.includes(marker),marker);});
test('All original ledger fields and actions remain; mobile script never writes ledger data',()=>{assert.ok(/<tbody id="tableBody">/.test(html));const f=html.slice(html.indexOf('    function renderTable(list)'),html.indexOf('    function openNewEntryModal(type)'));for(let x of ['it.description','it.category','it.credit','it.debit','it.balance','openEditFromButton(this)','deleteRow('])assert.ok(f.includes(x));assert.ok(!/runBackend|callGasJsonp|innerHTML\s*=|localStorage|sessionStorage|fetch\(/.test(script));});
console.log(n+' V104 mock/static test groups passed.');
