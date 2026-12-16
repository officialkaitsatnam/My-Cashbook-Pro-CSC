package com.mycashbook.pro;
import android.Manifest;
import android.bluetooth.*;
import android.content.pm.PackageManager;
import android.os.Build;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import androidx.biometric.BiometricPrompt;
import androidx.biometric.BiometricManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.util.UUID;
import java.util.concurrent.*;
import java.nio.charset.StandardCharsets;
@CapacitorPlugin(name="DeviceTools", permissions={@Permission(alias="bluetooth",strings={Manifest.permission.BLUETOOTH_CONNECT})})
public class DeviceTools extends Plugin {
 @PluginMethod public void authenticate(PluginCall call){getActivity().runOnUiThread(()->{
  int mode=BiometricManager.Authenticators.BIOMETRIC_STRONG;
  if(BiometricManager.from(getContext()).canAuthenticate(mode)!=BiometricManager.BIOMETRIC_SUCCESS){call.reject("Enroll a supported biometric in Android settings");return;}
  new BiometricPrompt(getActivity(),ContextCompat.getMainExecutor(getContext()),new BiometricPrompt.AuthenticationCallback(){
   @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result){call.resolve();}
   @Override public void onAuthenticationError(int code,CharSequence message){call.reject(message.toString());}
  }).authenticate(new BiometricPrompt.PromptInfo.Builder().setTitle("My Cashbook Pro").setSubtitle("Verify your identity").setAllowedAuthenticators(mode).setNegativeButtonText("Cancel").build());
 });}
 private boolean permitted(){return Build.VERSION.SDK_INT<31||getPermissionState("bluetooth")==PermissionState.GRANTED;}
 @PluginMethod public void printers(PluginCall call){if(!permitted()){requestPermissionForAlias("bluetooth",call,"printerPermission");return;}list(call);}
 @PermissionCallback private void printerPermission(PluginCall call){if(permitted())list(call);else call.reject("Bluetooth permission denied");}
 private void list(PluginCall call){try{BluetoothAdapter a=BluetoothAdapter.getDefaultAdapter();if(a==null||!a.isEnabled())throw new Exception("Turn on Bluetooth and pair printer in Android settings");JSArray items=new JSArray();for(BluetoothDevice d:a.getBondedDevices()){JSObject item=new JSObject();item.put("name",d.getName());item.put("address",d.getAddress());items.put(item);}JSObject out=new JSObject();out.put("devices",items);call.resolve(out);}catch(Exception e){call.reject(e.getMessage());}}
 private byte[] stampRaster(String data) throws java.io.IOException {
  if(data==null||data.isEmpty())return new byte[0]; if(!data.startsWith("data:image/jpeg;base64,")||data.length()>45000)throw new java.io.IOException("Invalid stamp"); byte[] bytes=android.util.Base64.decode(data.substring(data.indexOf(',')+1),android.util.Base64.DEFAULT); Bitmap original=BitmapFactory.decodeByteArray(bytes,0,bytes.length);
  if(original==null)throw new java.io.IOException("Stamp image unavailable");
  int w=192,h=Math.max(1,Math.round(original.getHeight()*w/(float)original.getWidth()));
  Bitmap bmp=Bitmap.createScaledBitmap(original,w,h,true); int stride=(w+7)/8;
  byte[] out=new byte[8+stride*h]; out[0]=29;out[1]=118;out[2]=48;out[3]=0;out[4]=(byte)stride;out[5]=(byte)(stride>>8);out[6]=(byte)h;out[7]=(byte)(h>>8);
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){int c=bmp.getPixel(x,y);int lum=(android.graphics.Color.red(c)*299+android.graphics.Color.green(c)*587+android.graphics.Color.blue(c)*114)/1000;if(lum<160)out[8+y*stride+x/8]|=(byte)(128>>(x%8));}
  if(bmp!=original)bmp.recycle();original.recycle();return out;
 }
 @PluginMethod public void print(PluginCall call){if(!permitted()){call.reject("Allow Bluetooth permission first");return;}String address=call.getString("address","");String text=call.getString("text","");if(text.isEmpty()||text.length()>12000){call.reject("Invalid receipt");return;}new Thread(()->{try{byte[] stamp=stampRaster(call.getString("stamp",""));BluetoothAdapter a=BluetoothAdapter.getDefaultAdapter();if(a==null||!a.isEnabled())throw new Exception("Bluetooth disabled");BluetoothDevice d=a.getRemoteDevice(address);if(d.getBondState()!=BluetoothDevice.BOND_BONDED)throw new Exception("Pair printer first");try(BluetoothSocket s=d.createRfcommSocketToServiceRecord(UUID.fromString("00001101-0000-1000-8000-00805F9B34FB"))){ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor(); ScheduledFuture<?> timeout=timer.schedule(()->{try{s.close();}catch(Exception ignored){}},15,TimeUnit.SECONDS); try {s.connect();java.io.OutputStream o=s.getOutputStream();o.write(new byte[]{27,64});o.write(text.replaceAll("[\\p{Cntrl}&&[^\\n]]", " ").getBytes(StandardCharsets.US_ASCII));o.write(new byte[]{10,27,97,1});if(stamp.length>0)o.write(stamp);o.write(new byte[]{10,10,27,97,0,10});o.flush();} finally {timeout.cancel(false);timer.shutdownNow();}}call.resolve();}catch(Exception e){call.reject("Print not confirmed: "+e.getMessage());}}).start();}
 private android.webkit.WebView printView;
 @PluginMethod public void printDocument(PluginCall call){String html=call.getString("html","");String title=call.getString("title","My Cashbook Pro");String size=call.getString("size","A4");if(html.isEmpty()||html.length()>2000000){call.reject("Invalid print document");return;}getActivity().runOnUiThread(()->{try{android.webkit.WebView view=new android.webkit.WebView(getActivity());printView=view;view.getSettings().setJavaScriptEnabled(false);view.setWebViewClient(new android.webkit.WebViewClient(){boolean done=false;@Override public void onPageFinished(android.webkit.WebView v,String url){if(done)return;done=true;try{android.print.PrintManager pm=(android.print.PrintManager)getActivity().getSystemService(android.content.Context.PRINT_SERVICE);android.print.PrintAttributes.Builder attrs=new android.print.PrintAttributes.Builder().setColorMode(android.print.PrintAttributes.COLOR_MODE_MONOCHROME);attrs.setMediaSize(size.equals("A5")?android.print.PrintAttributes.MediaSize.ISO_A5:android.print.PrintAttributes.MediaSize.ISO_A4);pm.print(title,v.createPrintDocumentAdapter(title),attrs.build());call.resolve();}catch(Exception e){call.reject(e.toString());}}});view.loadDataWithBaseURL(null,html,"text/html","UTF-8",null);}catch(Exception e){call.reject(e.toString());}});}
 @PluginMethod public void printRaster(PluginCall call){if(!permitted()){call.reject("Allow Bluetooth permission first");return;}String data=call.getString("image","");String address=call.getString("address","");if(!data.startsWith("data:image/png;base64,")||data.length()>4000000){call.reject("Invalid receipt image");return;}new Thread(()->{try{byte[] raw=android.util.Base64.decode(data.substring(data.indexOf(',')+1),android.util.Base64.DEFAULT);Bitmap bmp=BitmapFactory.decodeByteArray(raw,0,raw.length);if(bmp==null||bmp.getWidth()>576||bmp.getHeight()>12000)throw new Exception("Invalid bitmap size");BluetoothAdapter a=BluetoothAdapter.getDefaultAdapter();if(a==null||!a.isEnabled())throw new Exception("Bluetooth disabled");BluetoothDevice d=a.getRemoteDevice(address);if(d.getBondState()!=BluetoothDevice.BOND_BONDED)throw new Exception("Pair printer first");try(BluetoothSocket socket=d.createRfcommSocketToServiceRecord(UUID.fromString("00001101-0000-1000-8000-00805F9B34FB"))){ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor();ScheduledFuture<?> timeout=timer.schedule(()->{try{socket.close();}catch(Exception ignored){}},45,TimeUnit.SECONDS);try{socket.connect();java.io.OutputStream out=socket.getOutputStream();out.write(new byte[]{27,64});int w=bmp.getWidth(),stride=(w+7)/8;for(int top=0;top<bmp.getHeight();top+=128){int h=Math.min(128,bmp.getHeight()-top);byte[] block=new byte[8+stride*h];block[0]=29;block[1]=118;block[2]=48;block[4]=(byte)stride;block[5]=(byte)(stride>>8);block[6]=(byte)h;block[7]=(byte)(h>>8);for(int y=0;y<h;y++)for(int x=0;x<w;x++){int c=bmp.getPixel(x,top+y);if((android.graphics.Color.red(c)*299+android.graphics.Color.green(c)*587+android.graphics.Color.blue(c)*114)/1000<170)block[8+y*stride+x/8]|=(byte)(128>>(x%8));}out.write(block);out.flush();}out.write(new byte[]{10,10});out.flush();}finally{timeout.cancel(false);timer.shutdownNow();bmp.recycle();}}call.resolve();}catch(Exception e){call.reject("Print not confirmed: "+e.getMessage());}}).start();}
}
