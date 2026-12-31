package personal.duck.jianji.fusion;
import android.app.Notification;
import android.content.*;
import android.service.notification.*;
import org.json.*;
import java.util.*;
public class PaymentListener extends NotificationListenerService {
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("capture",Context.MODE_PRIVATE);}
 @Override public void onNotificationPosted(StatusBarNotification event){
  String pkg=event.getPackageName();
  int account="com.eg.android.AlipayGphone".equals(pkg)?2:"com.tencent.mm".equals(pkg)?3:-1;
  if(account<0)return;
  String mode=prefs(this).getString("mode","off");if("off".equals(mode))return;
  Notification n=event.getNotification();
  if(n==null||n.extras==null||(n.flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
  String title=String.valueOf(n.extras.getCharSequence(Notification.EXTRA_TITLE,""));
  // Never interpret a personal WeChat conversation as a payment receipt.
  if(account==3&&!title.matches("^(微信支付|微信支付凭证|微信支付助手)$"))return;
  if(account==2&&!title.matches(".*(支付宝|支付成功|付款成功|交易提醒|扣款成功|消费提醒|账单提醒|退款).*"))return;
  CharSequence content=n.extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
  if(content==null)content=n.extras.getCharSequence(Notification.EXTRA_TEXT,"");
  Payment p=Payment.parse(title+" "+content);
  if(p==null)return;
  try{
   JSONObject item=new JSONObject().put("id",UUID.randomUUID().toString()).put("a",account).put("v",p.cents).put("name",p.shop).put("refund",p.refund).put("at",event.getPostTime()).put("auto","auto".equals(mode));
   synchronized(PaymentListener.class){
    SharedPreferences sp=prefs(this);
    JSONArray arr=new JSONArray(sp.getString("queue","[]"));

    for(int i=arr.length()-1;i>=0;i--){
     JSONObject x=arr.getJSONObject(i);
     if(!p.shop.isEmpty()&&p.shop.equals(x.optString("name"))&&x.getLong("at")==event.getPostTime()&&x.getInt("a")==account&&x.getInt("v")==p.cents&&x.getBoolean("refund")==p.refund)return;
    }
    if(arr.length()>=500){missed(this);return;}
    sp.edit().putString("queue",arr.put(item).toString()).apply();
   }
  }catch(JSONException malformed){missed(this);}
 }
 static synchronized void missed(Context c){
  SharedPreferences sp=prefs(c);
  sp.edit().putLong("missed",sp.getLong("missed",0)+1).apply();
 }
 static synchronized boolean ack(Context c,String ids){
  Set<String> done=new HashSet<>(Arrays.asList(ids.split(",")));
  try{
   SharedPreferences sp=prefs(c);JSONArray arr=new JSONArray(sp.getString("queue","[]")),left=new JSONArray();
   for(int i=0;i<arr.length();i++){JSONObject x=arr.getJSONObject(i);if(!done.contains(x.getString("id")))left.put(x);}
   return sp.edit().putString("queue",left.toString()).commit();
  }catch(JSONException malformed){return false;}
 }
}
