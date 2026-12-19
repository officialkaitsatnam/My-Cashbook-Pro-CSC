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
function gmailBankPlain_(part){
  // Prefer text/plain across multipart alternatives. HTML is a local text-only
  // fallback: never render it, follow links, load images, or read attachments.
  function extract(node,kind){
    if(!node||node.filename)return '';
    if(node.mimeType===kind&&node.body&&node.body.data){
      try{
        var text=Utilities.newBlob(Utilities.base64DecodeWebSafe(node.body.data)).getDataAsString('UTF-8');
        if(kind==='text/html'){
          if(text.length>200000)return '';
          text=text.replace(/<(script|style|head|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ').replace(/<[^>]+>/g,' ')
            .replace(/&(?:nbsp|ensp|emsp);|&#160;/gi,' ').replace(/&(?:#8377|#x20b9);/gi,'₹').replace(/&amp;/gi,'&');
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
function gmailBankSend_(cfg,items){
  if(!items.length)return {added:0,merged:0,repeat:0};
  var r=UrlFetchApp.fetch(cfg.url,{method:'post',contentType:'application/json',payload:JSON.stringify({action:'v107GmailIngest',importKey:cfg.key,items:items}),muteHttpExceptions:true,followRedirects:true});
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
    var token,seen=0,parsed=0,added=0,merged=0,repeat=0,items=[];
    do{
      var list=Gmail.Users.Messages.list('me',{q:q,maxResults:100,pageToken:token,includeSpamTrash:false});
      for(var item of list.messages||[]){
        if(++seen>1000)throw Error('More than 1000 matching emails. Reduce lookback before retry.');
        var msg=Gmail.Users.Messages.get('me',item.id,{format:'full'}),headers=msg.payload&&msg.payload.headers||[];
        var from=String((headers.find(function(h){return h.name.toLowerCase()==='from';})||{}).value||'').trim().toLowerCase();
        var m=from.match(/<([^<>]+)>\s*$/),sender=m?m[1]:from;
        if(!Object.prototype.hasOwnProperty.call(cfg.map,sender))continue;
        var body=gmailBankPlain_(msg.payload);if(!body)continue;
        var alert=v107ParseAlert(body,{bank:cfg.map[sender],date:Utilities.formatDate(new Date(Number(msg.internalDate)),'Asia/Kolkata','yyyy-MM-dd'),source:'gmail',sourceId:String(msg.id)});
        if(alert){items.push(alert);parsed++;}
        if(items.length>=30){var x=gmailBankSend_(cfg,items);added+=x.added;merged+=x.merged;repeat+=x.repeat;items=[];}
      }
      token=list.nextPageToken;
    }while(token);
    var x=gmailBankSend_(cfg,items);added+=x.added;merged+=x.merged;repeat+=x.repeat;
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
