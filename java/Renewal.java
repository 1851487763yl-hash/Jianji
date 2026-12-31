package personal.duck.jianji.fusion;
import android.app.*;
import android.content.*;
import java.time.*;
import java.util.*;
import org.json.*;

// Store opaque occurrence keys and dates only. Never include ledger content in a notification.
public final class Renewal extends BroadcastReceiver {
 static final String CHANNEL="renewals";
 static final int ID=818;
 static NotificationManager manager(Context c){return c.getSystemService(NotificationManager.class);}
 static boolean allowed(Context c){
  NotificationManager m=manager(c);
  NotificationChannel ch=m.getNotificationChannel(CHANNEL);
  return m.areNotificationsEnabled()&&(ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE);
 }
 static synchronized boolean sync(Context c,String update){
  try{
   SharedPreferences db=c.getSharedPreferences("renewals",Context.MODE_PRIVATE);
   String raw=update==null?db.getString("schedule","[]"):update;
   JSONArray events=new JSONArray(raw);
   AlarmManager alarms=c.getSystemService(AlarmManager.class);
   PendingIntent alarm=PendingIntent.getBroadcast(c,ID,new Intent(c,Renewal.class),PendingIntent.FLAG_IMMUTABLE);
   if(update!=null)db.edit().putString("schedule",raw).apply();
   if(events.length()==0){alarms.cancel(alarm);manager(c).cancel(ID);return true;}
   long now=System.currentTimeMillis(),next=Long.MAX_VALUE;
   ZoneId zone=ZoneId.systemDefault();
   LocalDate today=LocalDate.now(zone);
   Set<String> done=new HashSet<>(db.getStringSet("done",Collections.emptySet()));
   Set<String> ready=new HashSet<>();
   for(int i=0;i<events.length();i++){
    JSONArray e=events.getJSONArray(i);
    String key=e.getString(0);
    if(done.contains(key)||LocalDate.parse(e.getString(1)).isBefore(today))continue;
    long time=LocalDateTime.parse(e.getString(2)).atZone(zone).toInstant().toEpochMilli();
    if(time<=now)ready.add(key);else next=Math.min(time,next);
   }
   if(next==Long.MAX_VALUE)alarms.cancel(alarm);
   else alarms.setWindow(AlarmManager.RTC_WAKEUP,next,600000L,alarm);
   if(!ready.isEmpty()&&allowed(c)){
    NotificationManager m=manager(c);
    m.createNotificationChannel(new NotificationChannel(CHANNEL,"定期扣款提醒",NotificationManager.IMPORTANCE_DEFAULT));
    PendingIntent open=PendingIntent.getActivity(c,ID,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE);
    m.notify(ID,new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_popup_reminder)
      .setContentTitle(c.getApplicationInfo().loadLabel(c.getPackageManager())+" · 定期扣款").setContentText(ready.size()+" 笔计划即将或已经到期，点击核对账本")
      .setContentIntent(open).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).build());
    done.addAll(ready);
   }
   String cutoff=today.minusDays(2).toString();
   done.removeIf(k->k.length()<10||k.substring(0,10).compareTo(cutoff)<0);
   db.edit().putStringSet("done",done).apply();
   return true;
  }catch(Exception error){return false;}
 }
 @Override public void onReceive(Context context,Intent intent){sync(context,null);}
}
