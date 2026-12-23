const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let n=0,t=(label,f)=>{f();console.log('V109 PASS '+label);n++;};
const html=fs.readFileSync('index.html','utf8'),gs=fs.readFileSync('Code.gs','utf8'),gmail=fs.readFileSync('bank-sync/GmailBankSync.gs','utf8'),c=vm.createContext({});
vm.runInContext(gs,c);const p=vm.createContext({});vm.runInContext(gmail,p);
const data=(i,bank='SBI',status='pending',direction='CREDIT',last4='1234')=>({row:i+2,data:{id:'B107-'+i.toString(16).padStart(64,'0'),bank,status,direction,last4,date:'2026-12-18',paise:10000+i,refHash:'r'+i,refEnd:String(i).padStart(4,'0'),origins:[{type:'gmail'}],created:i}});
const records=Array.from({length:84},(_,i)=>data(i,i%2?'HDFC':'SBI',i%9===0?'posted':i%11===0?'ignored':'pending',i%3?'CREDIT':'DEBIT'));
t('Full-inbox bank/type selection occurs before page slicing',()=>{
 const r=c.v109BankList_(records,{status:'pending',bank:'SBI',direction:'CREDIT',offset:0});
 const expected=records.filter(x=>x.data.status==='pending'&&x.data.bank==='SBI'&&x.data.direction==='CREDIT');
 assert.equal(r.matched,expected.length);assert.equal(r.totals.credit,expected.reduce((a,x)=>a+x.data.paise,0));assert.equal(r.totals.debit,0);assert.equal(r.items.length,expected.length);assert.ok(r.items.every(x=>x.bank==='SBI'&&x.direction==='CREDIT'&&x.status==='pending'));
});
t('Dashboard counts and paginated totals remain global for matching view',()=>{
 const r=c.v109BankList_(records,{status:'all',offset:40});
 assert.equal(r.items.length,40);assert.equal(r.matched,84);assert.equal(r.counts.pending+r.counts.posted+r.counts.ignored,84);assert.equal(r.totals.count,84);
 assert.equal(r.totals.credit+r.totals.debit,records.reduce((a,x)=>a+x.data.paise,0));
 assert.equal(r.items[0].id,records[43].data.id);
});
t('Posted/ignored/history and masked search apply consistently',()=>{
 const a=c.v109BankList_(records,{status:'posted',search:'2026-12-18'});assert.ok(a.items.every(x=>x.status==='posted'));assert.ok(a.items.length>0);
 const b=c.v109BankList_(records,{status:'ignored',search:'NOT_FOUND'});assert.equal(b.matched,0);
 const h=c.v109BankList_(records,{status:'history'});assert.equal(h.matched,h.history);
 const z=c.v109BankList_(records,{status:'all',search:'0083'});assert.equal(z.items.length,1);assert.equal(z.items[0].refEnd,'0083');
});
t('Duplicate detection includes alerts outside filtered page and ignores ignored records',()=>{
 const a=data(1,'SBI'),b=data(2,'SBI','posted');b.data.paise=a.data.paise;
 const r=c.v109BankList_([a,b],{status:'pending',bank:'SBI'});assert.equal(r.items[0].possibleDuplicate,true);
 b.data.status='ignored';assert.equal(c.v109BankList_([a,b],{status:'pending'}).items[0].possibleDuplicate,false);
});
t('Month-boundary duplicate check searches only adjacent day window',()=>{
 let seen=[];c.v107Existing_=(ss,x,date,month)=>{seen.push([date,month]);return {exact:false,possible:true};};
 assert.equal(c.v109AdjacentLedger_({}, {},'2026-12-01'),true);assert.deepEqual(seen,[['2026-12-01','2026-11']]);
 seen=[];assert.equal(c.v109AdjacentLedger_({}, {},'2026-12-15'),false);assert.equal(seen.length,0);
 seen=[];assert.equal(c.v109AdjacentLedger_({}, {},'2026-12-31'),true);assert.deepEqual(seen,[['2026-12-31','2027-01']]);
});
t('Old backend list contract and account-scoped authorization retained',()=>{
 assert.match(gs,/if\(!cb83Account_\)throw Error\('Authentication required'\)/);
 assert.match(gs,/var sh=v107Sheet_\(false\),records=v107Records_\(sh\)/);
 assert.match(gs,/if\(p\.v109===true\)/);assert.match(gs,/items:view\.slice\(offset,offset\+40\)/);
 assert.match(gs,/V107_GMAIL_/);assert.match(gs,/Bank_Sync_V107/);
});
const sbi='Greetings from SBI ! Your A/C XXXXX123456 has credit for RICBC 12345678 123456789012 21 of Rs 1,100.00 on 08/12/26. Avl Bal Rs 22,329.55.-SBI प्रिय ग्राहक खाते में रु 1,100.00 जमा प्राप्त।';
const hdfc='Dear Customer, Greetings from HDFC Bank! Rs.123.45 is debited from your account ending 1234 towards VPA ********.test@demo (Eg Payment) on 18-12-26. UPI transaction reference no.: 123456789012. Never share your OTP.';
const parse=(body,bank,date)=>p.gmailBankParseAlert_(body,{bank,date,source:'gmail',sourceId:'synthetic-123'});
t('Latest real-world-tested Gmail decoder accepts signed, unsigned bytes, CSV and Base64URL',()=>{
 const bytes=Array.from(Buffer.from(sbi)),signed=bytes.map(b=>b>127?b-256:b);
 for(const d of [bytes,signed,signed.join(','),Buffer.from(sbi).toString('base64url')])assert.equal(p.gmailBankDecodeBody_(d),sbi);
});
t('SBI and HDFC formats, direction/date/amount and no sensitive raw message',()=>{
 let a=parse(sbi,'SBI','2026-12-08'),b=parse(hdfc,'HDFC','2026-12-18');
 assert.equal(a.paise,110000);assert.equal(a.direction,'CREDIT');assert.equal(a.last4,'3456');assert.equal(a.reference,'');
 assert.equal(b.paise,12345);assert.equal(b.direction,'DEBIT');assert.equal(b.date,'2026-12-18');assert.equal(b.reference,'123456789012');
 assert.ok(!JSON.stringify(a).includes('Greetings'));assert.equal(parse(sbi+' '+sbi,'SBI','2026-12-08'),null);assert.equal(parse(hdfc.replace('is debited','will be debited'),'HDFC','2026-12-18'),null);
});
t('UI server filters, latest-request guard and offline manual review remain explicit',()=>{
 const ui=html.match(/<script id="v107-bank-ui">([\s\S]*?)<\/script>/)[1];
 assert.match(ui,/v109:true,status:view\.value/);assert.match(ui,/seq!==listSeq/);assert.match(ui,/listSeq\+\+/);
 assert.match(ui,/openedContext===who/);assert.match(ui,/listQueued/);assert.match(ui,/legacy=r\.v109!==true/);
 assert.match(ui,/window\.addEventListener\('online'/);assert.match(ui,/Offline — no entry submitted/);
 assert.match(ui,/possibleDuplicate/);assert.match(ui,/confirmDistinct:true/);assert.doesNotMatch(ui,/auto:true|scanSms|autoCycle/);
});
t('Same app identity, current version and safe APK artifact guards',()=>{
 assert.equal(require('./package.json').version,'113.1.0');assert.equal(JSON.parse(fs.readFileSync('capacitor.config.json')).appId,'com.mycashbook.pro');
 for(const wf of ['build-test-apk.yml','build-signed-apk.yml'])assert.match(fs.readFileSync('.github/workflows/'+wf,'utf8'),/check-apk-permissions\.sh/);
 assert.match(html,/V113\.1\.0/);
 assert.doesNotMatch(fs.readFileSync('native/BankSms.java','utf8'),/READ_SMS|Telephony|PluginMethod/);
});
console.log(n+' V109 test groups passed.');
