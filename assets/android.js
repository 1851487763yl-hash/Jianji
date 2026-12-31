// The only data crossing the native bridge are payment summaries, settings and user-selected files.
const nativeDuck=window.Duck
const modes={off:'关闭',ask:'逐笔确认',auto:'自动记账'}
let shownMissed=0,queueFault=false
function captureWarning(){
 const count=Number(nativeDuck?.missed?.()||0)
 return count?'累计 '+count+' 条支付提醒未能收录，请核对支付平台账单。':''
}
function captures(){
 try{
  const list=nativeDuck?JSON.parse(nativeDuck.queue()):[]
  if(!Array.isArray(list)||list.some(x=>!x||typeof x.id!=='string'||!x.id||![2,3].includes(x.a)||typeof x.name!=='string'||!Number.isSafeInteger(x.v)||x.v<1||!Number.isFinite(new Date(x.at).getTime())))throw Error()
  queueFault=false
  return list
 }catch{
  if(!queueFault)toast('支付提醒读取异常，已保留队列，请核对账单。',6500)
  queueFault=true
  return []
 }
}
function acknowledge(ids){
 try{if(nativeDuck.ack(ids)!==false)return true}catch{}
 seenCount=-1
 toast('提醒状态未能保存，请重新核对。已记入的账单无需重记。',6000)
 return false
}
let waiting=[],seenCount=-1
function duckBack(){
 const sub=Array.from(document.querySelectorAll('dialog[open]')).filter(x=>x!==dlg).pop()
 if(sub){if(sub.tryDismiss)sub.tryDismiss();else sub.close();return true}
 if(dlg.open){if(dlg.classList.contains('composer'))billMotion.close();else dlg.close();return true}
 if(page===5){exitPlans();return true}
 if(page===1&&yearMode){toggleYear();return true}
 if(page===1&&chosen){selectPaperDate('');return true}
 if(page===0&&chosen){switchDate(today);return true}
 if(page===3&&sel>=0){go(3);return true}
 if(page===0&&example){location.replace('?book=mine');return true}
 if(page===0)return false
 go(page===7?6:page===6?returnPage:page===5?3:0);return true
}
function tintDuck(){
 const night=document.body.classList.contains('night')
 nativeDuck?.tint(page===0?(night?'#43241b':'#743e2d'):(night?'#141b1c':'#faf8f4'),night||page===0)
}
function captureRow(){
 if(!nativeDuck||example)return ''
 let m=nativeDuck.mode()
 return prefRow('scan','通知记账','支付宝、微信支付 · 仅本机处理',m==='off'?'关闭':nativeDuck.allowed()?modes[m]:'待授权','captureMenu()')
}
function captureMenu(){
 const m=nativeDuck.mode(),a=nativeDuck.allowed()
 modal('通知记账',(captureWarning()?'<p class="warn">'+captureWarning()+'</p>':'')+'<p class="planNote">系统的通知使用权范围较广。简记只处理支付宝、微信支付的部分人民币付款与退款提醒，不保存通知原文，不联网。可以随时关闭并在系统里撤销授权。</p>'+
 '<label>识别模式<select name="capture">'+opts(modes,m)+'</select></label>'+
 '<p class="planNote">建议先试逐笔确认。自动模式会在打开账本时记入已识别的常见商家消费，按通知时间和支付渠道入账。退款、疑似重复和陌生商家需核对。隐藏通知、银行卡实际扣款渠道和部分格式可能识别不到。</p>'+
 btn(a?'已授权 · 管理系统权限':'前往系统授权','Duck.access()','action')+
 (waiting.length?btn('核对 '+waiting.length+' 条提醒','pendingList()','action'):'')+
 '<small>选择模式后点保存。仅处理启用后新收到的通知。</small>',
 f=>{nativeDuck.modeSet(f.capture)})
}
function captureBanner(){
 return waiting.length?btn(I('bell')+waiting.length+' 条待确认<span>查看支付提醒 ›</span>','pendingList()','scanStart pendingBar'):''
}
function unpack(x){
 const dt=new Date(x.at),d=day(dt),time=dt.toTimeString().slice(0,5)
 let {c}=classify(x.name||'');if(c>=9)c=-1
 return {...x,d,time,c:c<0?3:c,known:c>=0,n:x.name||'',sub:c<0?'':x.name}
}
function overlaps(x){
 const near=d=>Math.abs(Date.parse(d)-Date.parse(x.d))<=2*86400000
 const possible=y=>near(y.d)&&(y.n===x.name||y.a===x.a&&y.v===x.v)
 if(R.some(y=>y.plan&&possible(y))||plans.some(s=>!s.off&&possible({...s,d:s.next})))return true
 return R.some(y=>y.d===x.d&&y.c<9&&(y.v===x.v||y.v+refunded(y)===x.v||y.plan&&(y.n===x.name||y.a===x.a)))
}
function reminderEntry(x,n=x.n,c=x.c,a=x.a,v=x.v,d=x.d,time=x.time){
 return {...inferred(n),n,c,a,v,d,time,sub:subs[c].some(s=>s[0]===n)?n:'',notice:x.id}
}
function readPending(force=false){
 if(!writerReady||example||readError||!nativeDuck||dlg.open||document.hidden||page===7)return
 const queue=captures()
 const missed=Number(nativeDuck.missed?.()||0)
 if(missed>shownMissed){shownMissed=missed;toast(captureWarning(),7000)}
 if(queueFault)return
 if(!force&&queue.length===seenCount&&queue.every((x,i)=>waiting[i]?.id===x.id))return
 if(!queue.length&&!waiting.length){seenCount=0;return}
 updateCycle()
 const processed=[];waiting=[]
 const enabled=nativeDuck.mode()==='auto'&&nativeDuck.allowed()
 for(let raw of queue){
  let x=unpack(raw)
  if(R.some(y=>y.notice===x.id)){processed.push(x.id);continue}
  x.dup=overlaps(x)
  if(x.d>today||!x.auto||!enabled||!x.known||x.refund||x.dup||x.v>=100000||!A[x.a]||A[x.a].removed||A[x.a].n!==['支付宝','微信'][x.a-2]||queue.some(y=>y.refund&&y.v===x.v&&y.a===x.a)){
   waiting.push(x);continue
  }
  let item=reminderEntry(x)
  R.unshift(item);apply(item)
  if(save())processed.push(x.id)
  else waiting.push(x)
 }
 const confirmed=!processed.length||acknowledge(processed.join(','))
 if(confirmed&&processed.length&&missed===0)toast('已处理 '+processed.length+' 条支付提醒')
 seenCount=confirmed?waiting.length:-1
 if(force||processed.length||page===0||page===6)render()
}
function pendingList(){
 if(!waiting.length){dlg.close();return}
 modal('待确认 · '+waiting.length,waiting.map((x,i)=>btn(icon(x.c,x.sub)+'<div><b>'+esc(x.n||'商家待补充')+'</b><small>'+x.d.slice(5)+' '+x.time+' · '+(x.a===2?'支付宝':'微信')+'</small><small class="warn">'+(x.refund?'退款 · 请核对原支出':overlaps(x)?'可能与已有支出重复':'待核对')+'</small></div><b>¥'+fmt(x.v)+'</b>','checkPayment('+i+')','entry')).join(''))
 dlg.scrollTop=0
}
function finishPending(i){
 if(!acknowledge(waiting[i].id))return
 waiting.splice(i,1);seenCount=waiting.length
 render();pendingList()
}
function checkPayment(i){
 let x=waiting[i]
 const skip=btn('忽略这条提醒','finishPending('+i+')','action')
 if(x.refund){
  modal('退款提醒 · ¥'+fmt(x.v),'<p class="planNote">'+x.d+' '+x.time+' '+esc(x.n)+'<br>请在原账单里选择「原单退款」，避免算成收入。处理完再忽略提醒。</p>'+btn('查找原账单','searchAll()','action')+skip);return
 }
 modal('确认消费',(overlaps(x)?'<p class="warn">可能重复，请先核对。</p>':'')+amount(x.v)+'<input name="n" placeholder="填写商家" required maxlength="24" value="'+esc(x.n)+'"><select name="c">'+opts(cats.slice(0,9),x.c)+'</select>'+accounts(x.a)+'<input type="date" name="d" max="'+today+'" value="'+x.d+'" required><input type="time" name="time" value="'+x.time+'">'+skip, f=>{
  if(!f.d||f.d>today)return '请选择今天或以前的日期'
  if(!f.n.trim())return '请填写商家'
  if(R.some(y=>y.notice===x.id))return '此提醒已经入账，请关闭并重新查看'
  let item=reminderEntry(x,f.n.trim(),+f.c,+f.a,money(f.v),f.d,f.time)
  R.unshift(item);apply(item)
 },()=>{
  if(!acknowledge(x.id))return
  waiting.splice(i,1);seenCount=waiting.length
 })
}
function onDuckResume(){stylePrefs();checkDay();if(prefs.renewalConsent)syncRenewals(true);if(page!==7&&!dlg.open)readPending(true)}
if(nativeDuck)setInterval(()=>{if(!document.hidden&&!dlg.open&&page!==7)readPending()},8000)
