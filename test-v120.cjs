// Layout, version and interaction checks for web, Windows and the unchanged mobile UI.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const os=require('node:os'),path=require('node:path'),bundle=require('./scripts/bundle.cjs');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const web=read('index.html'), release=require('./package.json').version;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cashbook-ui-'));
function load(platform){
 const where=path.join(dir,platform);
 bundle(where,platform);
 return {html:read(path.join(where,'index.html')),manifest:JSON.parse(read(path.join(where,'manifest.json')))};
}
let win,apk,count=0;
try{win=load('windows');apk=load('android');}finally{fs.rmSync(dir,{recursive:true,force:true});}
const get=(h,tag,id)=>h.split('<'+tag+' id="'+id+'">')[1].split('</'+tag+'>')[0];
const nav=h=>h.match(/<nav class="mobile-dock[^>]*>([\s\S]*?)<\/nav>/)[1];
const js=get(web,'script','desktop120'),css=get(web,'style','compact120');
function test(label,run){run();console.log('PASS V120 '+label);count++;}
test('Shared web and Windows release, code, controls and theme',()=>{
 assert.equal(release,'120.0.0');
 assert.equal(win.manifest.version,release);
 assert.equal(require('./desktop/src-tauri/tauri.conf.json').version,release);
 assert.match(read('desktop/src-tauri/Cargo.toml'),/^version = "120\.0\.0"$/m);
 assert.match(read('.github/workflows/build-windows.yml'),/My-Cashbook-Pro-V120-Windows-Setup/);
 assert.match(win.html,/data-platform="windows"/);
 assert.equal(get(win.html,'script','desktop120'),js);
 assert.equal(get(win.html,'style','compact120'),css);
 assert.equal(nav(win.html),nav(web));
 assert.ok(!js.includes('windows')&&!js.includes('web'));
 assert.ok(!web.includes('html[data-platform=windows]')&&!web.includes('html[data-platform=web]'));
 assert.ok(web.includes("if(actions&&!android)actions.prepend(ledgerTools)"));
 assert.ok(web.includes("const default119='sky'"));
});
test('Existing Android manifest, bottom dock, native print and add chooser are preserved',()=>{
 assert.equal(apk.manifest.version,'119.0.0');
 assert.equal(apk.manifest.version_name,'v119.0.0');
 assert.match(apk.html,/data-platform="android"/);
 assert.match(apk.html,/id="appVersionBadge">V119\.0\.0/);
 assert.doesNotMatch(apk.html,/compact120|desktop120|rail120|menu120|V120\.0\.0/);
 assert.equal(nav(apk.html),nav(web));
 assert.match(apk.html,/#dock118\.mobile-dock\{\s*bottom:0!important;[^}]*repeat\(7,minmax\(0,1fr\)\)/);
 assert.equal(get(apk.html,'script','v105-mobile'),get(web,'script','v105-mobile'));
 assert.ok(apk.html.includes('cb73Print')&&apk.html.includes('v105EntryChoice'));
 for(const f of ['build-test-apk','build-signed-apk']){
  const workflow=read('.github/workflows/'+f+'.yml');
  assert.match(workflow,/119\.0\.0/);assert.doesNotMatch(workflow,/V120/);
 }
});
test('Left menu uses a separate scrolling column and never prints',()=>{
 assert.match(css,/position:fixed;left:0;top:0;right:auto;bottom:0/);
 assert.match(css,/padding-left:var\(--rail120\)!important/);
 assert.match(css,/overflow-y:auto/);
 assert.match(css,/@media print\s*\{#rail120,#shade120\{display:none!important/);
 assert.match(css,/\.v105-sign\{[^}]*white-space:nowrap/);
 assert.doesNotMatch(js,/localStorage|sessionStorage|fetch\(|innerHTML\s*\+=|\.cloneNode\(/);
});
function screen(width,desktop=true){
 let resize=[],observers=[],active=null;
 function element(text=''){
   const cls=new Set(),events={},attrs={};
   return {children:[],textContent:text,hidden:false,style:{display:'none'},events,attrs,
    classList:{contains:k=>cls.has(k),add:k=>cls.add(k),toggle(k,on){if(on)cls.add(k);else cls.delete(k);}},
    contains(el){return this===el||this.children.some(x=>x.contains(el));},
    append(...a){this.children.push(...a);},before(...a){this.previous=a;},
    getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v,
    addEventListener:(k,v)=>events[k]=v,focus(){active=this;},
    querySelector(sel){return null;},closest(sel){return null;}
   };
 }
 const body=element(),nav=element(),shell=element(),toggle=element(),login=element(),lock=element(),doc=element();
 const buttons=['Home','Statement','Udhaar','Add','Bank Dashboard','Profile','Logout'].map(element);
 nav.append(...buttons);
 const entry=element('Add');nav.querySelector=k=>k.includes('.v104-add-entry')?entry:null;
 if(desktop)body.classList.add('cb-desk');
 const created=[];
 Object.assign(doc,{body,querySelector:k=>k==='.app-shell'?shell:null,
 getElementById:k=>({dock118:nav,cbLoginGateOverlay:login,pinLockOverlay:lock})[k]||null,
 createElement(tag){const e=element();created.push(e);e.querySelector=k=>k==='#menu120'?toggle:null;return e;}});
 class MutationObserver{constructor(fn){observers.push(fn);}observe(){}}
 const window={matchMedia(query){const limit=Number(query.match(/(\d+)px/)[1]);return {get matches(){return width<=limit;},addEventListener(k,fn){resize.push(fn);}};}};
 vm.runInNewContext(js,{document:doc,window,MutationObserver,getComputedStyle:x=>x.style});
 return {body,buttons,created,entry,toggle,nav,shell,login,lock,doc,click:()=>toggle.events.click(),
   size(x){width=x;for(const fn of resize)fn();},guard(){for(const fn of observers)fn();},
   active:()=>active,open:()=>toggle.attrs['aria-expanded']==='true'};
}
test('Windows size menu can collapse, retains the original seven targets and restores on resize',()=>{
 const s=screen(1280),[rail,shade]=s.created;
 assert.deepEqual(s.shell.previous,[shade,rail]);assert.equal(rail.children[0],s.nav);
 assert.equal(s.nav.children[3],s.buttons[3]);assert.equal(s.nav.children.length,7);
 assert.equal(s.entry.textContent,'Add Entry');assert.ok(s.open()&&shade.hidden);
 s.click();assert.ok(!s.open()&&!s.nav.hidden&&shade.hidden);
 s.click();s.size(800);assert.ok(!s.open()&&!s.nav.hidden);
 s.click();assert.ok(s.open()&&!shade.hidden);
 s.size(1280);assert.ok(s.open()&&shade.hidden);
});
test('Narrow web opens from the left and closes by selection, shade, keyboard or change in focus',()=>{
 const s=screen(390),[rail,shade]=s.created;
 assert.ok(!s.open()&&s.nav.hidden);
 s.click();assert.ok(s.open()&&!shade.hidden&&!s.nav.hidden);
 s.nav.events.click({target:{closest:k=>s.buttons[1]}});assert.ok(!s.open()&&s.nav.hidden);
 s.click();shade.events.click();assert.ok(!s.open()&&s.active()===s.toggle);
 s.click();s.doc.events.keydown({key:'Escape',preventDefault(){}});
 assert.ok(!s.open()&&s.nav.hidden&&shade.hidden);
 s.click();s.doc.events.focusin({target:s.buttons[1]});assert.ok(s.open());
 s.doc.events.focusin({target:s.shell});assert.ok(!s.open());
});
test('Login and PIN cover the sidebar and dismiss any drawer',()=>{
 const s=screen(400),[rail,shade]=s.created;
 for(const block of [s.login,s.lock]){
   s.click();assert.ok(!rail.hidden&&s.open());
   block.style.display='flex';s.guard();assert.ok(rail.hidden&&!s.open()&&shade.hidden);
   block.style.display='none';s.guard();assert.ok(!rail.hidden&&!s.open());
 }
});
test('The desktop script immediately returns outside desktop mode',()=>{
 const s=screen(380,false);assert.equal(s.created.length,0);assert.equal(s.entry.textContent,'Add');assert.equal(s.shell.previous,undefined);
});
test('Statement reuses original sort, dates and filters without cloning controls',()=>{
 assert.match(js,/status.append\(sort\)/);
 for(const id of ['cbStripSortSelect','searchInput','btnRangeMonth','btnRangeCustom']){
  assert.equal(web.split('id="'+id+'"').length-1,1,id);
 }
 assert.doesNotMatch(js,/printFullMonth|cbV55PrintReceipt|saveTransaction|callGasJsonp/);
});
console.log(count+' V120 layout and bundle checks passed.');

