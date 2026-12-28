const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const fix=fs.readFileSync('bank-sync/GmailBankSync.gs','utf8');
const p=vm.createContext({}); vm.runInContext(fix,p);
const parse=(body,bank,date)=>p.gmailBankParseAlert_(body,{bank,date,source:'gmail',sourceId:'synthetic-123'});
const h='Dear Customer, Greetings from HDFC Bank! Rs.123.45 is debited from your account ending 1234 towards VPA ********.test@demo (Eg Payment) on 26-10-26. UPI transaction reference no.: 123456789012. Never share your OTP or password.';
const s='Greetings from SBI ! Your A/C XXXXX123456 has credit for RICBC 12345678 123456789012 21 of Rs 1,100.00 on 08/12/26. Avl Bal Rs 22,329.55.-SBI प्रिय ग्राहक खाते में रु 1,100.00 जमा प्राप्त। कृपया उत्तर न दें।';
function test(n,f){f();console.log('PASS',n);}
test('HDFC screenshot template, footer, explicit reference, decimal and date',()=>{const x=parse(h,'HDFC','2026-10-26');assert.ok(x);assert.equal(x.paise,12345);assert.equal(x.direction,'DEBIT');assert.equal(x.last4,'1234');assert.equal(x.reference,'123456789012');assert.equal(x.date,'2026-10-26');});
test('SBI screenshot template: has credit for, masked suffix and Hindi duplicate ignored',()=>{const x=parse(s,'SBI','2026-12-08');assert.ok(x);assert.equal(x.paise,110000);assert.equal(x.direction,'CREDIT');assert.equal(x.last4,'3456');assert.equal(x.reference,'');assert.equal(x.date,'2026-12-08');});
test('HDFC credit template (synthetic variation)',()=>assert.equal(parse(h.replace('debited from','credited to'),'HDFC','2026-10-26').direction,'CREDIT'));
test('SBI debit template (synthetic variation)',()=>assert.equal(parse(s.replace('has credit','has debit'),'SBI','2026-12-08').direction,'DEBIT'));
test('Invalid amount/date, ambiguous and negative messages rejected',()=>{for(const b of [h.replace('123.45','0.00'),h.replace('26-10-26','31-02-26'),h.replace('26-10-26','27-10-26'),h.replace('is debited','is not debited'),h.replace('is debited','will be debited'),h.replace('is debited','is credited'),h.replace('towards VPA','towards pending VPA'),h.replace('towards VPA','towards Rs 50 VPA'),h+' '+h])assert.equal(parse(b,'HDFC','2026-10-26'),null,b);});
test('SBI malformed amount, duplicate English clauses, pending, invalid date rejected',()=>{for(const b of [s.replace('1,100.00','1,00.00'),s+' '+s,s.replace('has credit','has pending credit'),s.replace('08/12/26','31/11/26')])assert.equal(parse(b,'SBI','2026-12-08'),null,b);});
test('Other banks generic parser unchanged',()=>assert.equal(parse('Rs 500 credited to account ending 1234 UTR 123456789012','TESTBANK','2026-12-08').paise,50000));
test('OTP-only and balance-only alerts ignored',()=>{assert.equal(parse('Your OTP is 123456','HDFC','2026-12-08'),null);assert.equal(parse('Avl Bal Rs 500','SBI','2026-12-08'),null);});
test('No raw or full account details in normalized result',()=>{const x=parse(s,'SBI','2026-12-08');assert.deepEqual(Object.keys(x).sort(),['bank','date','direction','last4','paise','reference','source','sourceId'].sort());assert.ok(!JSON.stringify(x).includes('12345678'));});
test('Mock full Gmail sync: HTML HDFC, SBI plain and wrong sender, normalized payload only',()=>{
 const inbox=[
  {id:'synthetic-hdfc',from:'Example Bank <alerts@example.invalid>',text:h.replace('26-10-26','18-12-26'),type:'text/html',date:'2026-12-18'},
  {id:'synthetic-sbi',from:'alerts2@example.invalid',text:s,type:'text/plain',date:'2026-12-08'},
  {id:'synthetic-other',from:'unknown@example.invalid',text:s,type:'text/plain',date:'2026-12-08'}
 ];
 const props=new Map([['BANK_SYNC_URL','https://script.google.com/macros/s/FAKE/exec'],['BANK_SYNC_KEY','v107.USR-TEST.'+'a'.repeat(64)],['BANK_SYNC_SENDERS',JSON.stringify({'alerts@example.invalid':'HDFC','alerts2@example.invalid':'SBI'})],['BANK_SYNC_LOOKBACK_DAYS','30']]);
 let posted=[],released=false;
 const ctx=vm.createContext({console:{log:()=>{}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v)})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{released=true}})},Date:class extends Date{static now(){return Date.parse('2026-12-21T01:00:00Z')}},Gmail:{Users:{Messages:{list:()=>({messages:inbox.map(x=>({id:x.id}))}),get:(_,id)=>{const x=inbox.find(x=>x.id===id);return {id:x.id,internalDate:String(Date.parse(x.date+'T08:00:00Z')),payload:{mimeType:x.type,headers:[{name:'From',value:x.from}],body:{data:Buffer.from(x.type==='text/html'?'<html><body><p>'+x.text+'</p></body></html>':x.text).toString('base64url')}}}}}}},Utilities:{base64DecodeWebSafe:x=>Buffer.from(x,'base64url'),newBlob:b=>({getDataAsString:()=>b.toString('utf8')}),formatDate:d=>d.toISOString().slice(0,10)},UrlFetchApp:{fetch:(url,options)=>{posted.push(JSON.parse(options.payload));return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({ok:true,added:2,merged:0,repeat:0})}}}});
 vm.runInContext(fix,ctx);ctx.syncBankGmail();
 assert.equal(posted.length,2);assert.deepEqual(posted[1].items,[]);assert.deepEqual(posted[1].summary115,{scanned:3,recognized:2,added:2,merged:0,repeat:0,unmatched:1,empty:0,unsupported:0});assert.equal(posted[0].items.length,2);assert.equal(posted[0].action,'v107GmailIngest');assert.ok(released);assert.ok(props.has('BANK_SYNC_LAST_OK'));
 assert.equal(posted[0].items[0].direction,'DEBIT');assert.equal(posted[0].items[1].direction,'CREDIT');assert.ok(!JSON.stringify(posted[0].items).includes('Greetings'));
});test('Pure JS Base64URL decoding works with padded/unpadded, Unicode, and no Utilities',()=>{
 for(const plain of ['a','ab','abc','₹1,100.00 जमा प्राप्त','Dear Customer, Greetings from SBI!','']) {
  const b=Buffer.from(plain,'utf8');
  assert.equal(p.gmailBankDecodeBody_(b.toString('base64url')),plain);
  assert.equal(p.gmailBankDecodeBody_(b.toString('base64')),plain);
 }
 assert.equal(p.gmailBankDecodeBody_('a'),'');assert.equal(p.gmailBankDecodeBody_('%%%'),'');
});
test('Realistic multipart email bodies decode with Utilities absent',()=>{
 const payload={mimeType:'multipart/alternative',parts:[{mimeType:'text/plain',body:{data:Buffer.from(s).toString('base64url')}},{mimeType:'text/html',body:{data:Buffer.from('<p>'+s+'</p>').toString('base64url')}}]};
 const text=p.gmailBankPlain_(payload);
 assert.equal(text,s);assert.equal(parse(text,'SBI','2026-12-08').paise,110000);
 const html='<html><head>ignore</head><body>Dear Customer, Greetings from HDFC Bank! Rs.123.45 is debited from your account ending 1234 towards VPA demo@bank on 26-10-26. UPI transaction reference no.: 123456789012. Never share your OTP.</body></html>';
 const raw=p.gmailBankPlain_({mimeType:'text/html',body:{data:Buffer.from(html).toString('base64url')}});
 assert.ok(raw.includes('Rs.123.45'));assert.equal(parse(raw,'HDFC','2026-10-26').paise,12345);
});
test('HTML numeric entities and attachments are handled without opening files',()=>{
 assert.equal(p.gmailBankPlain_({mimeType:'text/html',body:{data:Buffer.from('<p>&#8377;1,100.00&nbsp;credit</p>').toString('base64url')}}).trim(),'₹1,100.00\u00a0credit'.replace('\u00a0',' '));
 assert.equal(p.gmailBankPlain_({mimeType:'text/plain',filename:'attachment.txt',body:{data:Buffer.from(s).toString('base64url')}}),'');
});
test('Native signed byte arrays, unsigned arrays, comma representation and typed arrays',()=>{
 const str='Rs.123.45 जमा प्राप्त ₹',a=Array.from(Buffer.from(str)),signed=a.map(b=>b>127?b-256:b);
 for(const d of [a,signed,signed.join(','),JSON.stringify(signed),new Uint8Array(a)])assert.equal(p.gmailBankDecodeBody_(d),str);
 assert.equal(p.gmailBankDecodeBody_([256,-129]),'');assert.equal(p.gmailBankDecodeBody_('1,1000'),'');
});
test('Gmail REST fallback uses official fixed Google URL, existing scope, no raw logging',()=>{
 const id='synthetic-abc',body='Your A/C XXXXX123456 has credit for RICBC 123 of Rs 250.00 on 08/12/26.';
 let calls=0;
 const ctx=vm.createContext({ScriptApp:{getOAuthToken:()=> 'MOCK-OAUTH'},UrlFetchApp:{fetch:(url,opt)=>{calls++;assert.equal(url,'https://gmail.googleapis.com/gmail/v1/users/me/messages/synthetic-abc?format=full');assert.equal(opt.headers.Authorization,'Bearer MOCK-OAUTH');assert.equal(opt.followRedirects,false);return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({id,payload:{mimeType:'text/plain',body:{data:Buffer.from(body).toString('base64url')}}})}}}});
 vm.runInContext(fix,ctx);
 const r=ctx.gmailBankRead_({id,payload:{mimeType:'text/plain',body:{data:'###'}}});
 assert.equal(r.method,'rest');assert.equal(r.body,body);assert.equal(calls,1);
 const native=ctx.gmailBankRead_({id,payload:{mimeType:'text/plain',body:{data:Array.from(Buffer.from(body))}}});
 assert.equal(native.method,'advanced');assert.equal(native.body,body);assert.equal(calls,1);
});
console.log('15 V109 Gmail regression test groups passed.');
