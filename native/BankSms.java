package com.mycashbook.pro;

import android.Manifest;
import android.database.Cursor;
import android.provider.Telephony;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.util.*;
import java.util.regex.*;
import java.text.SimpleDateFormat;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CapacitorPlugin(name="BankSms", permissions={@Permission(alias="bankSms",strings={Manifest.permission.READ_SMS})})
public class BankSms extends Plugin {
 @PluginMethod public void status(PluginCall c){JSObject out=new JSObject();out.put("granted",getPermissionState("bankSms")==PermissionState.GRANTED);c.resolve(out);}
 @PluginMethod public void enable(PluginCall c){if(getPermissionState("bankSms")==PermissionState.GRANTED){status(c);return;}requestPermissionForAlias("bankSms",c,"permissionResult");}
 @PermissionCallback private void permissionResult(PluginCall c){status(c);}
 // No receiver, service, background task, logging, SMS sending or remote network access.
 // Only an explicitly requested foreground scan of exact sender IDs is allowed.
 @PluginMethod public void scan(PluginCall c){
  if(getPermissionState("bankSms")!=PermissionState.GRANTED){c.reject("SMS permission not granted");return;}
  if(getActivity()==null||!getActivity().hasWindowFocus()){c.reject("Open the app to scan SMS");return;}
  JSArray inputs=c.getArray("senders");Integer days=c.getInt("days");
  if(inputs==null||inputs.length()<1||inputs.length()>20||days==null||days<1||days>30){c.reject("Invalid sender list or date range");return;}
  Map<String,String> senders=new HashMap<>();
  try{for(int i=0;i<inputs.length();i++){org.json.JSONObject o=inputs.getJSONObject(i);String a=o.getString("sender").toUpperCase(Locale.ROOT),b=o.getString("bank").toUpperCase(Locale.ROOT);if(!a.matches("[A-Z0-9-]{3,24}")||!b.matches("[A-Z][A-Z0-9 _-]{0,29}"))throw new Exception();senders.put(a,b);}}
  catch(Exception e){c.reject("Use exact bank SMS sender IDs");return;}
  new Thread(()->{
   try{
    ArrayList<String> args=new ArrayList<>();args.add(Long.toString(System.currentTimeMillis()-days*86400000L));
    StringBuilder where=new StringBuilder("date >= ? AND address IN (");
    for(String a:senders.keySet()){if(args.size()>1)where.append(",");where.append("?");args.add(a);}where.append(")");
    JSArray items=new JSArray();int examined=0;boolean truncated=false;
    try(Cursor cur=getContext().getContentResolver().query(Telephony.Sms.Inbox.CONTENT_URI,new String[]{"address","body","date"},where.toString(),args.toArray(new String[0]),"date DESC")){
     if(cur==null)throw new Exception("SMS inbox unavailable");
     while(cur.moveToNext()){
      if(++examined>300){truncated=true;break;}
      String sender=cur.getString(0),body=cur.getString(1);long stamp=cur.getLong(2);
      if(sender==null||body==null||!senders.containsKey(sender.toUpperCase(Locale.ROOT)))continue;
      JSObject item=parse(body,senders.get(sender.toUpperCase(Locale.ROOT)),sender,stamp);
      if(item!=null)items.put(item);
     }
    }
    JSObject out=new JSObject();out.put("items",items);out.put("examined",Math.min(examined,300));out.put("truncated",truncated);c.resolve(out);
   }catch(Exception e){c.reject("SMS scan unavailable. Check Android permission and installer restrictions.");}
  }).start();
 }
 private static Pattern re(String s){return Pattern.compile(s,Pattern.CASE_INSENSITIVE|Pattern.UNICODE_CASE);}
 private JSObject parse(String body,String bank,String sender,long stamp)throws Exception{
  if(body.length()>6000)return null;
  String s=body.replace('\u00a0',' ').replaceAll("\\s+"," ").trim();
  if(re("\\b(?:otp|one[ -]time password|verification code|pin is|password|failed|declined|unsuccessful|pending|requested|scheduled|reversed|reversal|will be|not debited|not credited|mandate|due amount|payment due|minimum due)\\b").matcher(s).find())return null;
  String t=re("\\b(?:avl\\.?\\s*bal(?:ance)?|available\\s+(?:bal(?:ance)?|limit|credit)|(?:a/c\\s+)?balance|bal\\.?\\s*[:=]|closing bal|remaining limit)\\b").split(s,2)[0];
  t=re("\\b(?:credit|debit)\\s+card\\b").matcher(t).replaceAll("card");
  boolean credit=re("\\bcredit(?:ed)?\\b").matcher(t).find(),debit=re("\\bdebit(?:ed)?\\b").matcher(t).find();
  if(credit==debit||!re("\\b(?:credited|debited)\\b").matcher(t).find())return null;
  Matcher m=re("(?:\\b(?:INR|Rs\\.?|Rupees)\\s*|₹\\s*)(\\d+(?:,\\d+)*(?:\\.\\d{1,2})?)(?![\\d,]|\\.\\d)").matcher(t);
  if(!m.find())return null;String num=m.group(1);if(m.find()||!num.matches("(?:\\d+|\\d{1,3}(?:,\\d{2})*,\\d{3}|\\d{1,3}(?:,\\d{3})+)(?:\\.\\d{1,2})?"))return null;
  long paise;try{paise=new java.math.BigDecimal(num.replace(",","")).movePointRight(2).longValueExact();}catch(Exception e){return null;}
  if(paise<1||paise>10000000000L)return null;
  Matcher acct=re("\\b(?:a\\s*/\\s*c|a\\.?c\\.?|account|acct|card)(?:\\s*(?:no\\.?|number|ending(?:\\s+in)?|\\*+|x+|:|#|-))*\\s*(?:[xX*]+\\s*)?(\\d{4})(?!\\d)").matcher(t);
  Matcher ref=re("\\b(?:UPI\\s*(?:ref(?:erence)?|txn)|UTR|RRN|ref(?:erence)?|txn\\s*(?:id|ref)|transaction\\s*(?:id|ref))(?:\\s*(?:no\\.?|number|id|[:#=.-]))*\\s*([A-Z0-9]{8,32})\\b").matcher(s);
  String last4=acct.find()?acct.group(1):"",reference=ref.find()?ref.group(1).toUpperCase(Locale.ROOT):"";
  if(!reference.matches(".*[0-9].*"))reference="";
  SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT);fmt.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));
  byte[] digest=MessageDigest.getInstance("SHA-256").digest((sender+"|"+stamp+"|"+body).getBytes(StandardCharsets.UTF_8));
  StringBuilder id=new StringBuilder();for(byte b:digest)id.append(String.format(Locale.ROOT,"%02x",b&255));
  JSObject out=new JSObject();out.put("source","sms");out.put("sourceId",id.toString());out.put("bank",bank);out.put("date",fmt.format(new Date(stamp)));out.put("direction",credit?"CREDIT":"DEBIT");out.put("paise",paise);out.put("last4",last4);out.put("reference",reference);return out;
 }
}
