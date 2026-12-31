package personal.duck.jianji.fusion;
import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import org.json.JSONObject;

public class MainActivity extends Activity {
 private static final String ORIGIN="https://appassets.androidplatform.net/";
 private String startupColor(){
  return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)==android.content.res.Configuration.UI_MODE_NIGHT_YES?"#43241b":"#743e2d";
 }
 private WebView web;
 private static final int BACKUP_LIMIT=10*1024*1024;
 private volatile String incoming;
 private static final class TooLarge extends IOException {}
 private View topBand;
 private boolean interactive;
 private final Runnable endBoost=()->refreshHint(false);
 // Only vote during motion. Leave exact Hz, thermal and battery policy to Android.
 private void refreshHint(boolean active){
  if(web==null || Build.VERSION.SDK_INT<35 || active==interactive)return;
  if(active && (getSystemService(PowerManager.class).isPowerSaveMode()
      || !android.animation.ValueAnimator.areAnimatorsEnabled()))return;
  web.setRequestedFrameRate(active? View.REQUESTED_FRAME_RATE_CATEGORY_HIGH
                                  : View.REQUESTED_FRAME_RATE_CATEGORY_DEFAULT);
  interactive=active;
 }
 @Override public boolean dispatchTouchEvent(MotionEvent e){
  if(web!=null && Build.VERSION.SDK_INT>=35){
   int a=e.getActionMasked();
   if(a==MotionEvent.ACTION_DOWN){
    web.removeCallbacks(endBoost);
    refreshHint(true);
   }else if(a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_CANCEL){
    web.removeCallbacks(endBoost);
    if(interactive)web.postDelayed(endBoost,a==MotionEvent.ACTION_CANCEL?300:1250);
   }
  }
  return super.dispatchTouchEvent(e);
 }
 private ValueCallback<Uri[]> chooser;
 private byte[] backup;
 private void run(String js){runOnUiThread(()->{if(web!=null)web.evaluateJavascript(js,null);});}
 private void msg(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
 private void launch(Intent it,int id){
  try{startActivityForResult(it,id);}catch(Exception e){onActivityResult(id,0,null);msg("系统未提供此功能");}
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
  web.setVerticalScrollBarEnabled(false);web.setHorizontalScrollBarEnabled(false);
  web.setBackgroundColor(Color.parseColor(startupColor()));
  frame.setBackgroundColor(Color.parseColor(startupColor().equals("#43241b")?"#141b1c":"#faf8f4"));
  frame.addView(web);
  topBand=new View(this);topBand.setBackgroundColor(Color.parseColor(startupColor()));
  frame.addView(topBand,new android.widget.FrameLayout.LayoutParams(-1,0));
  setContentView(frame);
  if(Build.VERSION.SDK_INT>=29)getWindow().setStatusBarContrastEnforced(false);
  if(Build.VERSION.SDK_INT>=30){
   getWindow().setDecorFitsSystemWindows(false);
   frame.setOnApplyWindowInsetsListener((v,w)->{
    android.graphics.Insets in=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    android.widget.FrameLayout.LayoutParams lp=(android.widget.FrameLayout.LayoutParams)web.getLayoutParams();
    lp.setMargins(in.left,in.top,in.right,in.bottom);web.setLayoutParams(lp);
    topBand.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1,in.top));
    return WindowInsets.CONSUMED;
   });
   frame.requestApplyInsets();
  }
  WebSettings opt=web.getSettings();
  opt.setJavaScriptEnabled(true);opt.setDomStorageEnabled(true);
  opt.setAllowContentAccess(false);opt.setAllowFileAccess(false);
  opt.setBlockNetworkLoads(true);opt.setTextZoom(100);
  web.addJavascriptInterface(new Bridge(),"Duck");
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !(r.getUrl().toString().startsWith(ORIGIN)&&"/index.html".equals(r.getUrl().getPath()));}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    Uri uri=r.getUrl();String path=uri.getPath();
    if(uri.toString().startsWith(ORIGIN)&&path!=null&&path.matches("/[a-zA-Z0-9./_+\\-]+")&&!path.contains("..")){
     String type=path.endsWith(".webp")?"image/webp":path.endsWith(".png")?"image/png":path.endsWith(".js")?"application/javascript":path.endsWith(".html")?"text/html":path.endsWith(".css")?"text/css":path.endsWith(".svg")?"image/svg+xml":"application/octet-stream";
     try{return new WebResourceResponse(type,path.endsWith(".gz")||type.startsWith("image/")?null:"UTF-8",getAssets().open(path.substring(1)+(path.endsWith(".gz")?".bin":"")));}
     catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","utf-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(chooser!=null)chooser.onReceiveValue(null);
    chooser=cb;
    Intent it=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
    for(String mime:params.getAcceptTypes())if(mime.startsWith("image/"))it.setType("image/*");
    it.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);launch(it,11);return true;
   }
  });
  if(Build.VERSION.SDK_INT>=33)backCleanup=Back33.install(this);
  web.loadUrl(ORIGIN+"index.html");
 }
 @Override public void onResume(){super.onResume();if(web!=null){web.onResume();run("window.onDuckResume?.()");}}
 @Override public void onPause(){if(web!=null){web.removeCallbacks(endBoost);refreshHint(false);web.onPause();}super.onPause();}
 private Runnable backCleanup;
 private void navigateBack(){
  if(web==null)return;
  web.evaluateJavascript("window.duckBack?.()",v->{if(web!=null&&!"true".equals(v))moveTaskToBack(true);});
 }
 @Override public void onBackPressed(){navigateBack();}
 // Isolate platform classes so Android 8-12 can load the activity.
 private static class Back33 {
  static Runnable install(MainActivity owner){
   android.window.OnBackInvokedCallback cb;
   if(Build.VERSION.SDK_INT>=34)cb=new Back34(owner);
   else cb=owner::navigateBack;
   android.window.OnBackInvokedDispatcher dispatcher=owner.getOnBackInvokedDispatcher();
   dispatcher.registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,cb);
   return ()->dispatcher.unregisterOnBackInvokedCallback(cb);
  }
 }
 private static class Back34 implements android.window.OnBackAnimationCallback {
  final MainActivity owner;
  Back34(MainActivity owner){this.owner=owner;}
  private void send(String phase,float progress){
   owner.run("window.billBackProgress?.('"+phase+"',"+progress+")");
  }
  public void onBackStarted(android.window.BackEvent event){send("start",event.getProgress());}
  public void onBackProgressed(android.window.BackEvent event){send("move",event.getProgress());}
  public void onBackCancelled(){send("cancel",0);}
  public void onBackInvoked(){owner.navigateBack();}
 }
 @Override public void onDestroy(){if(backCleanup!=null)backCleanup.run();if(chooser!=null)chooser.onReceiveValue(null);web.removeCallbacks(endBoost);web.destroy();web=null;super.onDestroy();}
 @Override protected void onActivityResult(int id,int code,Intent result){
  super.onActivityResult(id,code,result);
  if(code!=RESULT_OK)result=null;
  Uri u=result==null?null:result.getData();
  if(id==11&&chooser!=null){
   ArrayList<Uri> photos=new ArrayList<>();
   if(result!=null&&result.getClipData()!=null){
    ClipData data=result.getClipData();for(int j=0;j<data.getItemCount();j++)photos.add(data.getItemAt(j).getUri());
   }else if(u!=null)photos.add(u);
   photos.removeIf(p->p==null||!"content".equals(p.getScheme()));
   chooser.onReceiveValue(photos.isEmpty()?null:photos.toArray(new Uri[0]));chooser=null;
  }
  if(id==12){
   byte[] bytes=backup;backup=null;
   if(u==null)return;
   if(bytes==null){msg("请重新导出");return;}
   try(OutputStream out=getContentResolver().openOutputStream(u,"wt")){out.write(bytes);}
   catch(Exception e){msg("未能写入备份");return;}msg(bytes.length>BACKUP_LIMIT?"救援副本已导出，超过本版恢复上限":"账本备份已保存");
  }
  if(id==13&&u!=null&&"content".equals(u.getScheme())){
   try(InputStream in=getContentResolver().openInputStream(u);ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buf=new byte[8192];int n;
    while((n=in.read(buf))>0){if(out.size()+n>BACKUP_LIMIT)throw new TooLarge();out.write(buf,0,n);}
    incoming=out.toString("UTF-8");
    run("window.duckImportChunks()");
   }catch(TooLarge e){msg("超过 10 MiB，原账本未改动");
   }catch(Exception e){msg("读取失败，请检查文件权限或重新选择");}
  }
 }
 @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
  super.onRequestPermissionsResult(code,names,results);
  if(code==818){
   if(results.length>0&&results[0]==0)Renewal.sync(this,null);
   else msg("系统通知未授权，定期扣款仍会照常记账");
  }
 }
 public final class Bridge {
  @JavascriptInterface public boolean screenReader(){return ((android.view.accessibility.AccessibilityManager)getSystemService(ACCESSIBILITY_SERVICE)).isTouchExplorationEnabled();}
  @JavascriptInterface public boolean isTrial(){return false;}
  @JavascriptInterface public boolean renewalEnabled(){return Renewal.allowed(MainActivity.this);}
  @JavascriptInterface public boolean renewals(String schedule){return Renewal.sync(MainActivity.this,schedule);}
  @JavascriptInterface public void requestRenewals(){
   runOnUiThread(()->{
    if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=0)
     requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},818);
    else if(!Renewal.allowed(MainActivity.this))msg("请在系统设置中开启简记的定期扣款通知");
   });
  }
  @JavascriptInterface public String backupPart(int offset){
   String s=incoming;
   if(s==null||offset<0||offset>=s.length())return "";
   int end=Math.min(offset+65536,s.length());
   if(end<s.length()&&Character.isHighSurrogate(s.charAt(end-1)))end--;
   return s.substring(offset,end);
  }
  @JavascriptInterface public void endImport(){incoming=null;}
  @JavascriptInterface public void exportJson(String json){runOnUiThread(()->{
   backup=json.getBytes(StandardCharsets.UTF_8);
   launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,(isTrial()?"简记体验版-":"简记-")+System.currentTimeMillis()+".json"),12);
  });}
  @JavascriptInterface public void importJson(){runOnUiThread(()->launch(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),13));}
  @JavascriptInterface public void haptic(int kind,int level){
   if(Settings.System.getInt(getContentResolver(),Settings.System.HAPTIC_FEEDBACK_ENABLED,1)==0)return;
   Vibrator v=getSystemService(Vibrator.class);if(v==null||!v.hasVibrator())return;
   int power=new int[]{70,145,235}[Math.max(0,Math.min(level,2))];
   int ms=new int[]{7,11,6,16,22,20}[Math.max(0,Math.min(kind,5))];
   if(kind==5)v.vibrate(VibrationEffect.createWaveform(new long[]{0,ms,54,ms},new int[]{0,power,0,power},-1));
   else v.vibrate(VibrationEffect.createOneShot(ms+(level-1)*2,power));
  }
  @JavascriptInterface public void tint(String hex,boolean dark){runOnUiThread(()->{
   if(!hex.matches("#[0-9a-fA-F]{6}"))return;
   int top=Color.parseColor(hex);
   boolean night=hex.equals("#43241b")||hex.equals("#141b1c");
   int bottom=Color.parseColor(night?"#141b1c":"#faf8f4");
   topBand.setBackgroundColor(top);
   ((View)topBand.getParent()).setBackgroundColor(bottom);
   getWindow().setStatusBarColor(top);getWindow().setNavigationBarColor(bottom);
   if(Build.VERSION.SDK_INT<30)getWindow().getDecorView().setSystemUiVisibility((dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR)|(night?0:View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR));
   if(Build.VERSION.SDK_INT>=30){
    WindowInsetsController c=getWindow().getInsetsController();
    int mask=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
    if(c!=null)c.setSystemBarsAppearance((dark?0:WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS)|(night?0:WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS),mask);
   }
  });}
  @JavascriptInterface public void access(){runOnUiThread(()->launch(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS),14));}
  @JavascriptInterface public boolean allowed(){return Build.VERSION.SDK_INT>=27&&getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(new ComponentName(MainActivity.this,PaymentListener.class));}
  @JavascriptInterface public String mode(){return PaymentListener.prefs(MainActivity.this).getString("mode","off");}
  @JavascriptInterface public void modeSet(String value){if(value.matches("off|ask|auto"))PaymentListener.prefs(MainActivity.this).edit().putString("mode",value).commit();}
  @JavascriptInterface public long missed(){return PaymentListener.prefs(MainActivity.this).getLong("missed",0);}
  @JavascriptInterface public String queue(){return PaymentListener.prefs(MainActivity.this).getString("queue","[]");}
  @JavascriptInterface public boolean ack(String ids){return PaymentListener.ack(MainActivity.this,ids);}
 }
}
