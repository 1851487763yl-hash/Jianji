// One selected month feeds chart, linked receipts and local answers.
const yuan=v=>'¥'+fmt(v)
function robot(){
 return '<svg viewBox="0 0 32 32" aria-hidden="true" class="bot"><path d="M16 8V4m-2 0h4M4 15v6m24-6v6M10 8h12a6 6 0 0 1 6 6v6a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6v-6a6 6 0 0 1 6-6Z"/><path d="M11 15v2m10-2v2m-8 4q3 2 6 0"/></svg>'
}
function expenses(key=month){return R.filter(x=>x.d.startsWith(key+'-')&&x.c<9&&x.v>0)}
function byValue(rows,key){
 const groups=new Map()
 for(const x of rows){
  const name=key(x)
  if(!name)continue
  if(!groups.has(name))groups.set(name,{name,sum:0,list:[]})
  const g=groups.get(name);g.list.push(x);g.sum+=x.v
 }
 return [...groups.values()].sort((a,b)=>b.sum-a.sum)
}
const merchantName=x=>careExact.get(merchantKey(x.merchant||""))||x.merchant||careName(x.n)||x.channel||(x.plan||brandNames.includes(x.n)||sourceNames.includes(x.n)?x.n:'')
function receiptGroup(name,rows){
 modal(esc(name),'<p class="planNote">'+month+' · '+rows.length+' 笔 · '+yuan(total(rows))+'</p>'+entries(rows))
}
function categoryDetail(i){receiptGroup(cats[i],expenses().filter(x=>x.c===i))}
function chart(rows){
 const sums=byValue(rows,x=>cats[x.c]),sum=total(rows)
 if(!sum)return '<div class="rEmpty">这个月还没有支出。'+btn('记一笔','record()','chip')+'</div>'
 let start=0
 const parts=hide?'<circle cx="60" cy="60" r="48" fill="none" stroke="#82918D" stroke-width="19"/>':sums.map(({sum:v,name})=>{
  const c=cats.indexOf(name),p=100*v/sum
  const html='<circle role="button" tabindex="0" aria-label="'+name+'明细" onclick="categoryDetail('+c+')" onkeydown="if(event.key===\'Enter\')this.onclick()" cx="60" cy="60" r="48" pathLength="100" fill="none" stroke="'+colors[c]+'" stroke-width="19" stroke-dasharray="'+Math.max(p*.8,p-.55)+' 100" stroke-dashoffset="'+(-start)+'"/>'
  start+=p;return html
 }).join('')
 return '<div class="chartGrid"><div class="ring"><svg viewBox="0 0 120 120">'+parts+'</svg>'+btn('<b>'+(hide?'••':Math.round(100*sums[0].sum/sum)+'%')+'</b><small>'+(hide?'已隐藏':sums[0].name)+'</small>','categoryDetail('+cats.indexOf(sums[0].name)+')','ringText')+'</div><div>'+sums.map(({name,sum:v})=>{
  const i=cats.indexOf(name)
  return btn('<i style="background:'+colors[i]+'"></i>'+name+'<strong>'+yuan(v)+'</strong>','categoryDetail('+i+')','legend')
 }).join('')+'</div></div>'
}
let placeMode='merchant',shownPlaces=[],placesOpen=false
const placeKeys={merchant:merchantName,channel:x=>x.channel,tags:x=>x.tags}
function placeRows(rows){
 const groups=placeMode==='tags'?rows.flatMap(x=>[...new Set((x.tags||'').split(/[、,，#\s]+/).filter(Boolean))].map(t=>({x,t,v:x.v}))):rows
 shownPlaces=byValue(groups,placeMode==='tags'?x=>x.t:placeKeys[placeMode])
 if(!shownPlaces.length)return '<div class="rEmpty">还没有对应记录，记账时可填写商家、平台或标签。</div>'
 const count=shownPlaces.length
 return (placeMode==='tags'?'<small>同一笔可含多个标签，各项不相加。</small>':'<small>'+(placeMode==='merchant'?'无商家时按平台归类，仅展示有来源的支出。':'仅展示标有平台的支出。')+'</small>')+
 shownPlaces.slice(0,placesOpen?count:5).map(({name,sum,list},i)=>{
  const x=placeMode==='tags'?list[0].x:list[0]
  const mark=placeMode==='merchant'?billIcon(x):placeMode==='tags'?tile(x.c):billIcon({c:x.c,n:name,channel:name})
  return btn(mark+'<span class="placeLabel"><span><b>'+esc(name)+'</b><small>'+list.length+' 次</small><strong>'+yuan(sum)+'</strong></span><i><em style="width:'+(hide?0:100*sum/shownPlaces[0].sum)+'%;background:'+colors[x.c]+'"></em></i></span>','placeDetail('+i+')','place')
 }).join('')+(count>5?btn(placesOpen?'收起':'展开其余 '+(count-5)+' 项','placesOpen=!placesOpen;drawPlaces()','allPlaces'):'')
}
function placeDetail(i){const g=shownPlaces[i];receiptGroup(g.name,placeMode==='tags'?g.list.map(x=>x.x):g.list)}
function drawPlaces(){document.getElementById('places').innerHTML=placeRows(expenses())}
function report(){
 const rs=R.filter(x=>x.d.startsWith(month+'-')),out=total(rs),inc=total(rs,true),rows=expenses(),[y,m]=month.split('-').map(Number)
 return head('报告',btn(robot()+'<span>问账</span>','chat()','askBot'))+
 '<div class="line">'+btn('上个月','shiftMonth(-1)','chip')+'<b>'+y+' 年 '+m+' 月</b>'+btn('下个月','shiftMonth(1)','chip')+'</div>'+
 box('本月支出'+big(out)+monthChange()+row('<small>收入 '+yuan(inc)+'</small>','<small>结余 '+yuan(inc-out)+'</small>')+claimReport(rs,out))+
 '<section class="rCard">'+row('<h3>花在哪儿</h3>','<small>点分类看明细</small>')+chart(rows)+'</section>'+
 '<section class="rCard">'+row('<h3>钱花在哪些地方</h3>','<select aria-label="消费来源" onchange="placeMode=this.value;placesOpen=false;drawPlaces()">'+opts({merchant:'商家',channel:'平台',tags:'标签'},placeMode)+'</select>')+'<div id="places">'+placeRows(rows)+'</div></section><h3>本月账单 · '+rs.length+' 笔</h3>'+entries(rs)
}
function reportSummary(){
 const rs=R.filter(x=>x.d.startsWith(month+'-')),rows=expenses(),due=monthDue(month)
 return month+' 已记支出 '+yuan(total(rows))+'，收入 '+yuan(total(rs,true))+'，结余 '+yuan(total(rs,true)-total(rows))+'。月预算 '+(limitFor(month)===null?'未留存':yuan(limitFor(month)))+'，待扣 '+yuan(dueSum(due))+'。\n'+byValue(rows,x=>cats[x.c]).map(g=>g.name+' '+yuan(g.sum)).join('，')
}
function questionMerchant(q){
 const names=R.filter(x=>x.c<9).flatMap(x=>[merchantName(x),x.channel]).concat(brandNames,sourceNames).filter(Boolean)
 return [...new Set(names)].sort((a,b)=>b.length-a.length).find(n=>q.toLowerCase().includes(n.toLowerCase()))
}
function localAnswer(q){
 if(/订阅|续费|定期/.test(q)&&/预测|全年|一年|年度|12个月|月均|最高/.test(q))return forecastSummary(yearView())
 const rs=R.filter(x=>x.d.startsWith(month+'-')),rows=expenses(),out=total(rows),inc=total(rs,true)
 const small=q.match(/^(?:这个月|本月|当月)?(?:小钱花在哪[里儿]?|小额(?:开销|支出|消费)(?:有多少|多少|花了多少|花在哪[里儿]?)?|(?:单笔)?(?:不超过|至多)([0-9]{1,5})元(?:的)?(?:支出|消费)(?:有多少|花了多少|多少)?)[？?。]?$/)
 if(small&&q.trim().length>2&&(!small[1]||+small[1]>0))return smallAnswer(rows,small[1]?+small[1]:50)
 const matchName=questionMerchant(q)
 const named=matchName?{name:matchName}:null
 const cat=cats.slice(0,9).find(n=>q.includes(n))||(/吃饭|饭钱|外卖|吃喝/.test(q)&&'餐饮')
 const kind=named?.name||cat
 if(!kind&&/花了|花费|消费了/.test(q)&&!/多少次|哪|最多|排名|总共|合计|一共|支出|收入|预算|订阅/.test(q)){
  const subject=q.split(/花了|花费|消费了/)[0].replace(/请问|我|在|这月|这个月|本月|当月|上个月|上月|累计|一共|总共|共|总|月内|\s/g,'')
  if(subject)return '没匹配到这个商家或分类。可以试试报告里显示的名称，或点商家排行看明细。'
 }
 const match=x=>named?(merchantName(x)===kind||x.channel===kind):cat?cats[x.c]===cat:true
 const items=rows.filter(match),cost=total(items)
 if(/上月|上个月|对比|多花|少花|环比/.test(q)){
  if(/上月|上个月/.test(q)&&!/[比和较]|差|多花|少花/.test(q)){
   const [y,m]=month.split('-').map(Number),prev=day(new Date(y,m-2,1)).slice(0,7),list=expenses(prev).filter(match)
   return prev+' '+(kind||'支出')+'共 '+list.length+' 笔，合计 '+yuan(total(list))+'。'
  }
  const cp=comparePeriod(month)
  if(!cp)return '所选月份还没到，暂时不能比较。'
  const list=r=>r.filter(x=>x.c<9&&match(x)),a=total(list(cp.a)),b=total(list(cp.b))
  if(!cp.b.some(x=>x.c<9))return cp.range+'，上个月这段时间没有支出记录，暂时无法比较。'
  const grow=cats.slice(0,9).map((n,c)=>[n,total(cp.a.filter(x=>x.c===c))-total(cp.b.filter(x=>x.c===c))]).sort((a,b)=>b[1]-a[1])[0]
  return cp.range+'。'+(kind||'总支出')+'分别为 '+yuan(a)+'、'+yuan(b)+'，'+changeText(a,b).replace('&lt;','<')+'。'+(!kind&&grow[1]>0?grow[0]+'涨得最多，多了 '+yuan(grow[1])+'。':'')
 }
 if(/订阅|待扣|续费|定期/.test(q)){
  const due=monthDue(month),paid=rows.filter(x=>x.plan)
  return '定期账单已记 '+yuan(total(paid))+'，还有 '+due.length+' 笔待扣，共 '+yuan(dueSum(due))+'。'+due.slice(0,5).map(x=>'\n'+x.d.slice(5)+' '+x.s.n+' '+yuan(x.s.v)).join('')
 }
 if(/预算|还[能可剩]|超支/.test(q)){
  const budget=limitFor(month)
  if(budget===null)return month+' 的预算未留存，已记支出 '+yuan(out)+'。'
  const left=budget-out,available=left-dueSum(monthDue(month))
  return '月预算 '+yuan(budget)+'，'+(left>=0?'剩余 ':'已超出 ')+yuan(Math.abs(left))+'。预留本月待扣后，'+(available>=0?'还可用 ':'缺口为 ')+yuan(Math.abs(available))+'。'
 }
 if(/结余|剩下|收入|存了|赚了/.test(q))return '收入 '+yuan(inc)+'，支出 '+yuan(out)+'，结余 '+yuan(inc-out)+'。借还本金和账户互转不计入收支。'
 if(!items.length)return '本月没有找到'+(kind||'')+'支出。'
 if(/最大一笔|最贵|大额/.test(q)){const x=items.reduce((a,b)=>a.v>b.v?a:b);return x.d+' 的「'+x.n+'」，共 '+yuan(x.v)+'。'}
 if(kind)return kind+'共 '+items.length+' 笔，合计 '+yuan(cost)+'，平均每笔 '+yuan(Math.round(cost/items.length))+'。'
 const groups=byValue(rows,/哪家|商家|店|品牌/.test(q)?merchantName:x=>cats[x.c])
 if(groups.length&&/省钱|节省|少花|省点/.test(q))return '支出最高的是'+groups[0].name+'，共 '+yuan(groups[0].sum)+'。若减少一成，可以省 '+yuan(Math.round(groups[0].sum*.1))+'。'
 if(/最多|排行|哪|花了|支出|分析|总结|复盘/.test(q))return '本月已记支出 '+yuan(out)+'。'+groups.slice(0,3).map(g=>'\n'+g.name+' · '+yuan(g.sum)+'，占 '+Math.round(g.sum*100/out)+'%').join('')
 return '本地问账能查分类、已标记的商家、收支、预算和订阅。试试「餐饮花了多少」或「最大一笔是什么」。也可以复制月报到 ChatGPT 继续问。'
}
function chat(){
 if(hide)return modal('金额已隐藏','<p>请先在概览点眼睛显示金额，再打开问账。</p>')
 modal('简记问账','<div class="chatTop">'+robot()+'<span>'+month+' · 本地分析<br><small>按账本计算，未连接云端 AI</small></span><button type="button" id="deviceAI" hidden onclick="useDeviceAI()">启用端侧 AI</button></div><div class="messages" aria-live="polite"></div><div class="asks">'+['钱花在哪儿','小钱花在哪','和上月比呢','预算还剩多少','还有哪些待扣'].map(q=>btn(q,'askLocal(this.textContent)','chip')).join('')+'</div><div class="askInput"><input name="question" autocomplete="off" maxlength="160" aria-label="账本问题" placeholder="比如，麦当劳花了多少？"><button class="primary" aria-label="发送问题" style="font-size:14px;min-width:52px">发送</button></div>'+btn('预览月报，复制给 ChatGPT','copyView()','copyReport'))
 dlg.classList.add('askSheet')
 const form=dlg.querySelector('form')
 form.onsubmit=e=>{e.preventDefault();askLocal(form.elements.question.value)}
 say('这份报告按已记账单计算。你想先看哪一项？')
 const toggle=form.querySelector('#deviceAI')
 if(window.LanguageModel?.availability)LanguageModel.availability(deviceOptions).then(a=>{if(a==='available')toggle.hidden=false}).catch(()=>{})
}
function say(text,own=false){
 const holder=dlg.querySelector('.messages'),p=document.createElement('p')
 p.className=own?'own':'reply';p.textContent=text;holder.append(p);holder.scrollTop=holder.scrollHeight
 return p
}
function askLocal(q){
 q=q.trim();if(!q)return
 const f=dlg.querySelector('form');say(q,true);f.elements.question.value=''
 const prev=f.dataset.topic
 const topic=questionMerchant(q)||cats.slice(0,9).find(n=>q.includes(n))||(/吃饭|饭钱|外卖|吃喝/.test(q)&&'餐饮')
 if(topic)f.dataset.topic=topic
 else if(prev&&/^(那|和|比|上个|上月|平均|几次)/.test(q)&&!/预算|订阅|收入|待扣|结余/.test(q))q=prev+q
 else delete f.dataset.topic
 if(f.deviceSession)return askDevice(f,q)
 say(localAnswer(q))
}
function copyView(){
 modal('月报摘要','<p class="planNote">只含月度分类合计和预算，不含商家、姓名、账户或逐笔记录。请核对后自行粘贴，不会自动发送。</p><textarea id="digest" readonly></textarea>'+btn('复制摘要','copyDigest()','action claimAlt')+'<a class="copyReport" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">打开 ChatGPT</a>'+btn('返回问账','chat()','copyReport'))
 $('#digest').value='请用简单的话分析我的收支，指出最大的支出和一项可行的节省办法。\n'+reportSummary()
}
async function copyDigest(){
 const field=$('#digest')
 try{await navigator.clipboard.writeText(field.value);toast('月报摘要已复制');if(dlg.contains(field))$('#error').textContent='已复制，可以粘贴到 ChatGPT。'}
 catch{field.focus();field.select();$('#error').textContent='请长按选中文字复制。'}
}
// Offer only a model already on the device and capable of Chinese.
const deviceOptions={expectedInputs:[{type:'text',languages:['zh']}],expectedOutputs:[{type:'text',languages:['zh']}]}
async function useDeviceAI(){
 const form=dlg.querySelector('form'),toggle=form.querySelector('#deviceAI')
 if(form.deviceSession){form.deviceSession.destroy();form.deviceSession=null;toggle.textContent='启用端侧 AI';say('已回到本地计算。');return}
 toggle.disabled=true
 try{
  const session=await LanguageModel.create(deviceOptions)
  if(!dlg.open||!form.isConnected){session.destroy();return}
  form.deviceSession=session
  toggle.textContent='关闭端侧 AI'
  dlg.addEventListener('close',()=>form.deviceSession?.destroy(),{once:true})
  say('端侧 AI 已开启。模型会依据当月分类合计和你的提问作答，请核对结果。')
 }catch{say('本机暂时无法启用模型，继续使用本地计算。')}
 finally{toggle.disabled=false}
}
async function askDevice(form,q){
 const placeholder=say('正在本机分析…')
 const submit=form.querySelector('.primary');submit.disabled=true
 try{placeholder.textContent='端侧 AI · '+await form.deviceSession.prompt('你是中文记账助手。只依据以下月报和上下文，用两三句话回答。缺少信息请直说。\n'+reportSummary()+'\n问题：'+q)}
 catch{placeholder.textContent='已改用本地计算。'+localAnswer(q)}
 finally{submit.disabled=false;const box=placeholder.parentElement;if(box)box.scrollTop=box.scrollHeight}
}
