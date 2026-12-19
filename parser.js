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
