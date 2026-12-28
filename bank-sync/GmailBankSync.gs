// V107: deliberately conservative, shared by APK and private Gmail importer.
// Inputs are local to the source; only normalized fields leave it.
function v107ParseAlert(body, meta) {
  const s=String(body||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
  if(!s||s.length>6000||!meta||!/^\d{4}-\d{2}-\d{2}$/.test(meta.date||''))return null;
  if(/\b(?:otp|one[ -]time password|verification code|pin is|password|failed|declined|unsuccessful|pending|requested|scheduled|reversed|reversal|will be|not debited|not credited|mandate|due amount|payment due|minimum due)\b/i.test(s))return null;
  // Ignore balances, limits and available credit; do not guess in multi-amount alerts.
  const main=s.split(/\b(?:avl\.?\s*bal(?:ance)?|available\s+(?:bal(?:ance)?|limit|credit)|(?:a\/c\s+)?balance|bal\.?\s*[:=]|closing bal|remaining limit)\b/i)[0];
  const credit=/\bcredit(?:ed)?\b/i, debit=/\bdebit(?:ed)?\b/i;
  // A debit/credit CARD is not a transaction direction; remove only this label.
  const t=main.replace(/\b(?:credit|debit)\s+card\b/gi,'card');
  const c=credit.test(t),d=debit.test(t);
  if(c===d||!/(?:\bcredited\b|\bdebited\b)/i.test(t))return null;
  const matches=[...t.matchAll(/(?:\b(?:INR|Rs\.?|Rupees)\s*|₹\s*)(\d+(?:,\d+)*(?:\.\d{1,2})?)(?![\d,]|\.\d)/gi)];
  if(matches.length!==1)return null;
  const num=matches[0][1];
  if(!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(num))return null;
  const amount=Number(num.replace(/,/g,'')), paise=Math.round(amount*100);
  if(!Number.isSafeInteger(paise)||paise<=0||paise>10000000000)return null;
  const acct=t.match(/\b(?:a\s*\/\s*c|a\.?c\.?|account|acct|card)(?:\s*(?:no\.?|number|ending(?:\s+in)?|\*+|x+|:|#|-))*\s*(?:[xX*]+\s*)?(\d{4})(?!\d)/i);
  const ref=s.match(/\b(?:UPI\s*(?:ref(?:erence)?|txn)|UTR|RRN|ref(?:erence)?|txn\s*(?:id|ref)|transaction\s*(?:id|ref))(?:\s*(?:no\.?|number|id|[:#=.-]))*\s*([A-Z0-9]{8,32})\b/i);
  let reference=ref?ref[1].toUpperCase():'';
  if(reference&&!/\d/.test(reference))reference='';
  // Auto-eligibility demands the words debited/credited and an unambiguous reference and account suffix.
  return {bank:String(meta.bank||'').trim().toUpperCase(),date:meta.date,direction:c?'CREDIT':'DEBIT',paise,last4:acct?acct[1]:'',reference,sourceId:String(meta.sourceId||''),source:String(meta.source||'')};
}

// V108 Gmail parser patch: narrowly match completed HDFC/SBI transaction sentences.
// The generic V107 parser remains unchanged as a fallback for other alert formats.
// Only normalized fields leave the private project; no raw message text or account number.
function gmailBankParseAlert_(body,meta){
  var s=String(body||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
  if(!meta||!s||s.length>200000||!/^\d{4}-\d{2}-\d{2}$/.test(meta.date||''))return null;
  var bank=String(meta.bank||'').trim().toUpperCase();
  var amount='(\\d+(?:,\\d+)*(?:\\.\\d{1,2})?)';
  var money='(?:\\b(?:INR|Rs\\.?|Rupees)\\s*|₹\\s*)'+amount;
  var date='(\\d{2}[-/]\\d{2}[-/](?:20\\d{2}|\\d{2}))';
  var re, candidates, raw, dir, suffix, d, clause, ref='';
  if(bank==='HDFC'){
    // e.g. Rs.123.00 is debited from your account ending 1234 towards VPA ... on DD-MM-YY.
    // A VPA can contain dots, so allow punctuation within that bounded field.
    re=new RegExp(money+'\\s+is\\s+(debited|credited)\\s+(from|to)\\s+your\\s+account\\s+ending(?:\\s+in)?\\s+([X*]*[0-9]{4})(?!\\d)(?:\\s+([^!?]{1,240}?))?\\s+on\\s+'+date+'(?!\\d)','gi');
    candidates=Array.from(s.matchAll(re));
    if(candidates.length>1)return null;
    if(candidates.length===1){
      var h=candidates[0];raw=h[1];dir=h[2].toLowerCase()==='debited'?'DEBIT':'CREDIT';
      if((dir==='DEBIT'&&h[3].toLowerCase()!=='from')||(dir==='CREDIT'&&h[3].toLowerCase()!=='to'))return null;
      suffix=h[4].slice(-4);d=h[6];clause=h[0];
      var refs=Array.from(s.matchAll(/\bUPI\s+transaction\s+reference\s*(?:no\.?|number)?\s*[:#=.-]*\s*([A-Z0-9]{8,32})\b/gi));
      if(refs.length===1&&/\d/.test(refs[0][1]))ref=refs[0][1].toUpperCase();
      if(refs.length>1)return null;
    }
  }else if(bank==='SBI'){
    // e.g. Your A/C XXXXX123456 has credit for RICBC ... of Rs 123.00 on DD/MM/YY.
    re=new RegExp('\\bYour\\s+A\\s*\\/\\s*C\\s+([X*]{2,}[0-9]{4,12})(?!\\d)\\s+has\\s+(credit|debit)\\s+for\\s+([A-Z0-9][A-Z0-9 /._:-]{0,179}?)\\s+of\\s+'+money+'\\s+on\\s+'+date+'(?!\\d)','gi');
    candidates=Array.from(s.matchAll(re));
    if(candidates.length>1)return null;
    if(candidates.length===1){
      var b=candidates[0];suffix=b[1].slice(-4);dir=b[2].toUpperCase();raw=b[4];d=b[5];clause=b[0];
      // The unlabeled numbers in the SBI narration are NOT a verified reference.
    }
  }
  if(!clause){
    // A partial template must not fall back to a less specific date/amount guess.
    if(bank==='HDFC'&&/\bis\s+(?:debited|credited)\s+(?:from|to)\s+your\s+account\s+ending\b/i.test(s))return null;
    if(bank==='SBI'&&/\bYour\s+A\s*\/\s*C\s+[X*]+\d+\s+has\s+(?:credit|debit)\b/i.test(s))return null;
    return v107ParseAlert(body,meta);
  }
  if(Array.from(clause.matchAll(/(?:\b(?:INR|Rs\.?|Rupees)\s*|₹\s*)\d/gi)).length!==1)return null;
  if(Array.from(clause.matchAll(/\b(?:credit(?:ed)?|debit(?:ed)?)\b/gi)).length!==1)return null;
  // A translated duplicate and generic security footer must not be counted as
  // extra transactions. Validate only the completed transaction clause, not footer.
  var match=candidates[0],prefix=s.slice(Math.max(0,match.index-80),match.index);
  if(/\b(?:if|when|example|sample|not|never|pending|failed|declined|unsuccessful|scheduled|requested|will be|revers(?:ed|al)|otp|mandate)\b/i.test(clause))return null;
  if(/\b(?:if|example|sample|not|never|pending|failed|declined|unsuccessful|scheduled|requested|will be)\b[^.!?]{0,35}$/i.test(prefix))return null;
  if(!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw))return null;
  var paise=Math.round(Number(raw.replace(/,/g,''))*100);
  if(!Number.isSafeInteger(paise)||paise<1||paise>10000000000)return null;
  // Unambiguous statement date in bank template; reject future and inconsistent dates.
  var pieces=d.split(/[-/]/),year=pieces[2].length===2?'20'+pieces[2]:pieces[2];
  var iso=year+'-'+pieces[1]+'-'+pieces[0],ms=Date.parse(iso+'T00:00:00Z'),received=Date.parse(meta.date+'T00:00:00Z');
  if(!isFinite(ms)||!isFinite(received)||new Date(ms).toISOString().slice(0,10)!==iso||ms>received||received-ms>30*86400000)return null;
  return {bank:bank,date:iso,direction:dir,paise:paise,last4:suffix,reference:ref,sourceId:String(meta.sourceId||''),source:String(meta.source||'')};
}

// PERSONAL PROJECT ONLY. Do not put credentials or sender emails in GitHub.
function gmailBankConfig_(){
  var p=PropertiesService.getScriptProperties(),url=p.getProperty('BANK_SYNC_URL'),key=p.getProperty('BANK_SYNC_KEY'),raw=p.getProperty('BANK_SYNC_SENDERS');
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url||'')||!/^v107\.USR-[A-Z0-9]+\.[a-f0-9]{64}$/.test(key||''))throw Error('Set BANK_SYNC_URL and BANK_SYNC_KEY in private project properties');
  var map=JSON.parse(raw||'{}'),senders=Object.keys(map);
  if(!senders.length||senders.length>20||senders.some(function(s){return !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s)||s!==s.toLowerCase()||!(/^[A-Z][A-Z0-9 _-]{0,29}$/.test(map[s]));}))throw Error('Set BANK_SYNC_SENDERS as JSON: exact lowercase sender email to uppercase bank label');
  var days=Number(p.getProperty('BANK_SYNC_LOOKBACK_DAYS')||7);
  if(!Number.isInteger(days)||days<1||days>30)throw Error('BANK_SYNC_LOOKBACK_DAYS must be 1–30');
  return {p:p,url:url,key:key,map:map,senders:senders,days:days};
}

// Accept REST base64url strings and the Advanced Service's possible byte-array
// representation. Do not stringify arrays as base64; preserve signed bytes.
function gmailBankBytesToText_(bytes){
  if(!bytes||!bytes.length||bytes.length>600000)return '';
  var escaped=[],signed=[];
  for(var i=0;i<bytes.length;i++){
    var v=Number(bytes[i]);
    if(!Number.isInteger(v)||v < -128||v > 255)return '';
    var b=v&255;
    escaped.push('%'+('0'+b.toString(16)).slice(-2));
    signed.push(b>127?b-256:b);
  }
  try{return decodeURIComponent(escaped.join('')).replace(/^\uFEFF/,'');}
  catch(e){
    try{return Utilities.newBlob(signed).getDataAsString('UTF-8').replace(/^\uFEFF/,'');}
    catch(ignored){return '';}
  }
}
function gmailBankDecodeBody_(data){
  if(!data)return '';
  if(typeof data!=='string'&&Number.isInteger(data.length)&&data.length>0){
    return gmailBankBytesToText_(data);
  }
  var raw=String(data).replace(/\s+/g,'');
  if(!raw||raw.length>2400000)return '';
  // Some service wrappers stringify Java byte arrays as comma-separated integers.
  var csv=raw.replace(/^\[/,'').replace(/\]$/,'');
  if(csv.indexOf(',')>=0&&/^-?\d{1,3}(?:,-?\d{1,3})+$/.test(csv))return gmailBankBytesToText_(csv.split(','));
  if(raw.length>800000||!/^[A-Za-z0-9_\/+-]+={0,2}$/.test(raw))return '';
  var b64=raw.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'');
  if(b64.length%4===1)return '';
  var alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',acc=0,bits=0,bytes=[];
  for(var i=0;i<b64.length;i++){
    var v=alphabet.indexOf(b64.charAt(i));
    if(v<0)return '';
    acc=(acc<<6)|v;bits+=6;
    if(bits>=8){bits-=8;bytes.push((acc>>bits)&255);acc=acc&((1<<bits)-1);}
  }
  if(acc!==0)return '';
  return gmailBankBytesToText_(bytes);
}

function gmailBankPlain_(part){
  // Prefer text/plain across multipart alternatives. HTML is a local text-only
  // fallback: never render it, follow links, load images, or read attachments.
  function extract(node,kind){
    if(!node||node.filename)return '';
    if(node.mimeType===kind&&node.body&&node.body.data){
      try{
        var text=gmailBankDecodeBody_(node.body.data);
        if(kind==='text/html'){
          if(text.length>200000)return '';
          text=text.replace(/<(script|style|head|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ')
            .replace(/&(?:nbsp|ensp|emsp|thinsp|zwnj|zwj);/gi,' ').replace(/&#(x[0-9a-f]+|[0-9]+);/gi,function(all,code){
              var point=/^x/i.test(code)?parseInt(code.slice(1),16):parseInt(code,10);
              return point>0&&point<=0x10FFFF&&!(point>=0xD800&&point<=0xDFFF)?String.fromCodePoint(point):' ';
            }).replace(/&amp;/gi,'&');
        }
        return text;
      }catch(e){return '';}
    }
    if(node.mimeType&&node.mimeType.indexOf('multipart/')===0){
      for(var i=0;i<(node.parts||[]).length;i++){var t=extract(node.parts[i],kind);if(t)return t;}
    }
    return '';
  }
  return extract(part,'text/plain')||extract(part,'text/html')||'';
}

function gmailBankRead_(msg){
  var body=gmailBankPlain_(msg.payload);
  if(body.trim())return {msg:msg,body:body,method:'advanced'};
  // REST JSON is the documented base64url representation. OAuth token is sent
  // only to Google's HTTPS Gmail API, never to the Cashbook backend.
  var id=String(msg.id||'');
  if(!/^[A-Za-z0-9_-]{8,120}$/.test(id))throw Error('Unexpected Gmail message ID');
  var url='https://gmail.googleapis.com/gmail/v1/users/me/messages/'+encodeURIComponent(id)+'?format=full';
  var r=UrlFetchApp.fetch(url,{method:'get',headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},muteHttpExceptions:true,followRedirects:false});
  if(r.getResponseCode()!==200)throw Error('Read-only Gmail REST fallback failed (HTTP '+r.getResponseCode()+')');
  var full;
  try{full=JSON.parse(r.getContentText());}catch(e){throw Error('Gmail REST returned invalid JSON');}
  if(!full||full.id!==id||!full.payload)throw Error('Unexpected Gmail REST message response');
  body=gmailBankPlain_(full.payload);
  return {msg:full,body:body,method:'rest'};
}
function gmailBankHasInlineText_(p){
  if(!p||p.filename)return false;
  if(/^text\/(?:plain|html)$/.test(p.mimeType||'')&&p.body&&p.body.data)return true;
  return (p.parts||[]).some(gmailBankHasInlineText_);
}

function gmailBankSend_(cfg,items,summary115){
  if(!items.length&&!summary115)return {added:0,merged:0,repeat:0};
  var r=UrlFetchApp.fetch(cfg.url,{method:'post',contentType:'application/json',payload:JSON.stringify({action:'v107GmailIngest',importKey:cfg.key,items:items,summary115:summary115}),muteHttpExceptions:true,followRedirects:true});
  var data;try{data=JSON.parse(r.getContentText());}catch(e){throw Error('Bank Sync endpoint not ready. Update main Code.gs and deployment.');}
  if(r.getResponseCode()!==200||!data.ok)throw Error('Bank Sync import rejected; verify deployment and private key. No cursor advanced.');
  return data;
}
function syncBankGmail(){
  var lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
  try{
    var cfg=gmailBankConfig_(),now=Date.now(),last=Number(cfg.p.getProperty('BANK_SYNC_LAST_OK')||0);
    // Overlap one day to tolerate delayed delivery; keep cursor unchanged on failure.
    var since=Math.floor(Math.max(now-cfg.days*86400000,last>0?last-86400000:0)/1000);
    var q='{'+cfg.senders.map(function(s){return 'from:'+s;}).join(' ')+'} after:'+since+' before:'+Math.ceil(now/1000)+' -in:spam -in:trash';
    var token,unmatched=0,empty=0,seen=0,parsed=0,added=0,merged=0,repeat=0,items=[];
    do{
      var list=Gmail.Users.Messages.list('me',{q:q,maxResults:100,pageToken:token,includeSpamTrash:false});
      for(var item of list.messages||[]){
        if(++seen>1000)throw Error('More than 1000 matching emails. Reduce lookback before retry.');
        var msg=Gmail.Users.Messages.get('me',item.id,{format:'full'}),headers=msg.payload&&msg.payload.headers||[];
        var from=String((headers.find(function(h){return h.name.toLowerCase()==='from';})||{}).value||'').trim().toLowerCase();
        var m=from.match(/<([^<>]+)>\s*$/),sender=m?m[1]:from;
        if(!Object.prototype.hasOwnProperty.call(cfg.map,sender)){unmatched++;continue;}
        var read=gmailBankRead_(msg),body=read.body;
        if(!body.trim()){
          if(gmailBankHasInlineText_(read.msg.payload)||gmailBankHasInlineText_(msg.payload))throw Error('Bank email body could not be decoded. No cursor advanced. Run diagnoseBankGmail.');
          empty++;continue;
        }
        var alert=gmailBankParseAlert_(body,{bank:cfg.map[sender],date:Utilities.formatDate(new Date(Number(msg.internalDate)),'Asia/Kolkata','yyyy-MM-dd'),source:'gmail',sourceId:String(msg.id)});
        if(alert){items.push(alert);parsed++;}
        if(items.length>=30){var x=gmailBankSend_(cfg,items);added+=x.added;merged+=x.merged;repeat+=x.repeat;items=[];}
      }
      token=list.nextPageToken;
    }while(token);
    var x=gmailBankSend_(cfg,items);added+=x.added;merged+=x.merged;repeat+=x.repeat;
    gmailBankSend_(cfg,[],{scanned:seen,recognized:parsed,added:added,merged:merged,repeat:repeat,unmatched:unmatched,empty:empty,unsupported:seen-parsed-empty-unmatched});
    cfg.p.setProperty('BANK_SYNC_LAST_OK',String(now));
    console.log('Bank Sync: scanned '+seen+', recognized '+parsed+', new '+added+', merged '+merged+', repeat '+repeat+'.');
  }finally{lock.releaseLock();}
}
function enableBankGmail(){
  gmailBankConfig_();
  syncBankGmail(); // Initial permission and connection test before installing schedule.
  disableBankGmail();
  ScriptApp.newTrigger('syncBankGmail').timeBased().everyMinutes(15).create();
}
function disableBankGmail(){
  ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction()==='syncBankGmail';}).forEach(function(t){ScriptApp.deleteTrigger(t);});
}
function resetBankGmailCursor(){PropertiesService.getScriptProperties().deleteProperty('BANK_SYNC_LAST_OK');}

// Append to your private Gmail Sync Code.gs. Read-only diagnostic; no imports.
function diagnoseBankGmail(){
  var cfg=gmailBankConfig_();
  var q='{'+cfg.senders.map(function(s){return 'from:'+s;}).join(' ')+'} newer_than:'+cfg.days+'d -in:spam -in:trash';
  var list=Gmail.Users.Messages.list('me',{q:q,maxResults:10,includeSpamTrash:false}),i=0;
  for(var item of list.messages||[]){
    var msg=Gmail.Users.Messages.get('me',item.id,{format:'full'}),headers=msg.payload&&msg.payload.headers||[];
    var from=String((headers.find(function(h){return h.name.toLowerCase()==='from';})||{}).value||'').trim().toLowerCase();
    var m=from.match(/<([^<>]+)>\s*$/),sender=m?m[1]:from;
    var bank=Object.prototype.hasOwnProperty.call(cfg.map,sender)?cfg.map[sender]:'UNMATCHED';
    var meta={bank:bank,date:Utilities.formatDate(new Date(Number(msg.internalDate)),'Asia/Kolkata','yyyy-MM-dd'),source:'gmail',sourceId:String(msg.id)};
    var body='',method='unmatched';
    if(bank!=='UNMATCHED'){try{var read=gmailBankRead_(msg);body=read.body;method=read.method;}catch(e){method='read-error';console.log('Read diagnostic: Gmail fallback unavailable.');}}
    var s=String(body||'').replace(/\s+/g,' ').trim();
    var parts=[];
    (function walk(p){if(!p)return;if(/^text\/(plain|html)$/.test(p.mimeType||''))parts.push(p.mimeType+':'+(p.body&&p.body.data?'inline('+typeof p.body.data+', '+String(p.body.data).length+' representation / '+gmailBankDecodeBody_(p.body.data).length+' decoded)':p.body&&p.body.attachmentId?'external':'empty')+(p.filename?':named':''));(p.parts||[]).forEach(walk);})(msg.payload);
    var hasAccount=/\b(?:Your\s+A\s*\/\s*C|account\s+ending)\b/i.test(s);
    var hasDirection=/\b(?:has\s+(?:credit|debit)|is\s+(?:credited|debited))\b/i.test(s);
    var hasAmount=/(?:\b(?:Rs\.?|INR)\s*|₹\s*)\d/i.test(s);
    var hasDate=/\b\d{2}[-/]\d{2}[-/](?:20\d{2}|\d{2})\b/.test(s);
    var hasTemplate=bank==='SBI'?/\bYour\s+A\s*\/\s*C\s+[X*]{2,}\d{4,12}\s+has\s+(?:credit|debit)\s+for\b/i.test(s):/\bis\s+(?:debited|credited)\s+(?:from|to)\s+your\s+account\s+ending\b/i.test(s);
    var recognized=bank!=='UNMATCHED'&&!!gmailBankParseAlert_(body,meta);
    console.log('Mail '+(++i)+' | bank='+bank+' | method='+method+' | bodyLength='+s.length+' | account='+hasAccount+' | direction='+hasDirection+' | amount='+hasAmount+' | date='+hasDate+' | template='+hasTemplate+' | recognized='+recognized+' | MIME='+parts.join(','));
  }
  console.log('Diagnostic complete: '+i+' emails checked. No imports or cursor changes.');
}
