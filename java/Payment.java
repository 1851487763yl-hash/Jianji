package personal.duck.jianji.fusion;
import java.util.regex.*;
import java.math.BigDecimal;
final class Payment {
 // Read the entire currency token before validating grouping. Never take a
 // prefix (or a suffix before 元) of a malformed amount.
 static final Pattern AMOUNT=Pattern.compile("(?:[¥￥]|人民币)\\s*([0-9][0-9.,]*)|(?<![0-9.,])([0-9][0-9.,]*)\\s*元");
 static final Pattern NUMBER=Pattern.compile("(?:[0-9]{1,7}|[0-9]{1,3},[0-9]{3}|[0-9],[0-9]{3},[0-9]{3})(?:\\.[0-9]{1,2})?");
 static final String[] NAMES={"麦当劳","瑞幸咖啡","沙县小吃","肯德基","星巴克","美团","饿了么","滴滴出行","京东","淘宝","拼多多","网易云音乐","哔哩哔哩","ChatGPT Plus"};
 int cents;String shop="";boolean refund;
 static Payment parse(String text){
  if(text==null||text.length()>500||text.matches("(?s).*(验证码|动态码|口令|红包|转账|待付款|付款码|收款到账|收款成功|支付失败|免密签约|待支付|付款申请|余额不足|支付请求|输入密码|未支付|已取消|USD|美元|日元|港币).*"))return null;
  Payment p=new Payment();
  p.refund=text.matches("(?s).*(退款|已退回|撤销).*");
  if(!p.refund&&!text.matches("(?s).*(支付成功|付款成功|成功支付|成功付款|已支付|已付款|已扣款|消费成功|扣款成功|支出人民币).*"))return null;
  text=text.replaceAll("(?<=[0-9])，(?=[0-9])",",").replaceAll("(?<=[0-9]),(?![0-9])","，");
  if(text.matches("(?s).*[0-9][,，.]?\\s+[0-9].*"))return null;
  Matcher m=AMOUNT.matcher(text);if(!m.find())return null;
  String v=m.group(1)==null?m.group(2):m.group(1);
  if(m.find()||!NUMBER.matcher(v).matches())return null;
  v=v.replace(",","");
  p.cents=new BigDecimal(v).movePointRight(2).intValueExact();
  if(p.cents<=0)return null;
  for(String n:NAMES)if(text.contains(n)){if(!p.shop.isEmpty()){p.shop="";return p;}p.shop=n;}
  if(text.contains("金拱门"))p.shop="麦当劳";
  if(text.contains("瑞幸"))p.shop="瑞幸咖啡";
  return p;
 }
}
