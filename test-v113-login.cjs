const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const auth=html.match(/<script>\s*\(function\(\) \{\s*var CB_AUTH_KEY[\s\S]*?<\/script>/)[0];
const markup=html.slice(html.indexOf('<div id="cbLoginGateOverlay"'),html.indexOf(auth));
const css=html.match(/<style id="v113a-professional-auth">([\s\S]*?)<\/style>/)[1];
const ui=html.match(/<script id="v113a-auth-ui">([\s\S]*?)<\/script>/)[1];
// Ignore only CRLF introduced by Windows checkout, not content edits.
const sha=x=>crypto.createHash('sha256').update((Buffer.isBuffer(x)?x.toString('utf8'):x).replace(/\r\n/g,'\n'),'utf8').digest('hex');
let n=0;function t(name,f){f();console.log('V113.1 PASS '+name);n++;}
t('Original auth JavaScript and private Gmail helper content unchanged (LF-normalized); new backend routes exist',()=>{
 assert.equal(sha(auth),'82e2b53d80d1954b2f03ddfe1915932c190faca367c7c878c99f7ddc802ccc2f');
 assert.match(fs.readFileSync('Code.gs','utf8'),/action === "v114Business"/);
 assert.equal(sha(fs.readFileSync('bank-sync/GmailBankSync.gs')),'7517c15c7d537908d47249181122110cf8e08c240c685aee829508896bf8f425');
});
t('Existing form bindings, field IDs and validation remain; all fields have label associations',()=>{
 for(const id of ['cbLoginEmail','cbLoginPassword','cbRegName','cbRegEmail','cbRegPhone','cbRegBusiness','cbRegPassword','cbOtpEmail','cbOtpCode','cbOtpNewPass']){
  assert.equal((markup.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
  assert.match(markup,new RegExp('for="'+id+'"'));
 }
 for(const handler of ['cbSubmitLogin(event)','cbSubmitRegister(event)','cbSubmitOtpReset(event)','cbSendResetOtp()'])assert.ok(markup.includes(handler));
 assert.match(markup,/id="cbRegPassword"[^>]*minlength="8"[^>]*required/);
 assert.match(markup,/id="cbOtpCode"[^>]*maxlength="6"[^>]*required/);
 assert.match(markup,/id="cbAuthAlert" role="alert"/);
});
t('Mobile and desktop branding, responsive scroll, dark mode and screen-only styles',()=>{
 assert.match(markup,/class="v113a-auth-brand"[\s\S]*?icon-192\.png/);
 assert.ok(fs.existsSync('icon-192.png'));
 assert.match(css,/@media screen/);assert.match(css,/@media\(max-width:768px\)/);
 assert.match(css,/overflow:auto/);assert.match(css,/margin:auto; flex-shrink:0/);
 assert.match(css,/body\.dark-mode #cbLoginGateOverlay/);
 assert.doesNotMatch(css,/@media print|cbV55ReceiptModal|v92Receipt/);
});
function makeEl(id){
 const set=new Set(),attrs={};
 return {id,style:{},children:[],attrs,classList:{contains:k=>set.has(k),toggle(k,on){if(on)set.add(k);else set.delete(k);}},setAttribute(k,v){attrs[k]=v;},type:'password',parentElement:{querySelector(){return makeEl('eye');}}};
}
const elements=Object.fromEntries([...markup.matchAll(/id="([^"]+)"/g)].map(x=>[x[1],makeEl(x[1])]));
const observers=[];
const doc={readyState:'loading',addEventListener(){},getElementById:id=>elements[id]||null};
const w={addEventListener(){}};
const c=vm.createContext({document:doc,window:w,MutationObserver:class{constructor(fn){this.fn=fn;}observe(el){observers.push({el,fn:this.fn});}}});
vm.runInContext(auth.replace(/^<script>|<\/script>$/g,''),c);
vm.runInContext(ui,c);
const update=id=>observers.filter(x=>x.el===elements[id]).forEach(x=>x.fn());
t('Switch among sign-in, registration and OTP screens using unchanged callbacks',()=>{
 for(const [mode,active] of [['LOGIN','cbLoginForm'],['REGISTER','cbRegisterForm'],['OTP','cbOtpResetForm'],['LOGIN','cbLoginForm']]){
  w.cbSwitchAuthMode(mode);
  for(const id of ['cbLoginForm','cbRegisterForm','cbOtpResetForm'])assert.equal(elements[id].style.display,id===active?'block':'none');
  update('cbTabLoginBtn');update('cbTabRegBtn');
  assert.equal(elements.cbTabLoginBtn.attrs['aria-pressed'],String(mode==='LOGIN'));
  assert.equal(elements.cbTabRegBtn.attrs['aria-pressed'],String(mode==='REGISTER'));
  assert.equal(elements.cbAuthTabsBar.style.display,mode==='OTP'?'none':'grid');
 }
});
t('Empty Google container collapses; real injected widget allows the original block',()=>{
 const g=elements.cbGoogleAuthBlock,container=elements.cbGoogleBtnContainer;
 assert.ok(g.classList.contains('v113a-google-empty'));
 container.children.push({});update('cbGoogleBtnContainer');assert.ok(!g.classList.contains('v113a-google-empty'));
 w.cbSwitchAuthMode('OTP');assert.equal(g.style.display,'none');
 container.children=[];update('cbGoogleBtnContainer');assert.ok(g.classList.contains('v113a-google-empty'));
 assert.match(css,/#cbGoogleAuthBlock\.v113a-google-empty \{display:none!important/);
});
t('Password visibility toggles still work on all three forms',()=>{
 for(const id of ['cbLoginPassword','cbRegPassword','cbOtpNewPass']){
  const e=elements[id],b=makeEl('eye');w.cbTogglePassVis(id,b);assert.equal(e.type,'text');assert.match(b.innerHTML,/eye-slash/);
  w.cbTogglePassVis(id,b);assert.equal(e.type,'password');
 }
});
console.log(n+' V113.1 login regression test groups passed.');
