paths.repeat='M3 10a9 9 0 0 1 15-5l3 3m0-6v6h-6M21 14a9 9 0 0 1-15 5l-3-3m0 6v-6h6'
const templates=[
 ['ChatGPT Plus',3],['健身房月卡',4,'健身卡'],['哔哩哔哩大会员',5,'哔哩哔哩'],['iCloud+',3],
 ['网易云音乐',5],['QQ音乐',5],['爱奇艺',5],['腾讯视频',5,'订阅'],['优酷',5],['Apple Music',5],['Spotify',5],['Netflix',5],['YouTube Premium',5],
 ['Claude Pro',3],['Google AI Pro',3],['Microsoft 365',3],['WPS会员',3],['百度网盘',3],
 ['健身房年卡',4,'健身卡'],['手机话费',3,'话费'],['房租',3],['宽带费',3,'水电'],['自定义',3,'']]
const cycles={m:'每月',q:'每季度',y:'每年',w:'每周'}
function advance(s,d=s.next){
 let [y,m,n]=d.split('-').map(Number)
 if(s.freq==='w')return day(new Date(y,m-1,n+7))
 let index=m-1+({m:1,q:3,y:12})[s.freq]
 return day(new Date(y,index,Math.min(s.anchor,new Date(y,index+1,0).getDate())))
}
function project(from,to){
 let out=[]
 for(let s of plans)if(!s.off){
  for(let d=s.next;d<=to;d=advance(s,d)){
   if(d>=from)out.push({s,d})
  }
 }
 return out.sort((a,b)=>a.d.localeCompare(b.d))
}
function postDue(cutoff){
 let count=postMature(cutoff)
 for(let s of plans)while(!s.off&&s.next<=cutoff){
  if(!R.some(x=>x.plan===s.id&&x.scheduled===s.next)){
   let x={a:s.a,n:s.n,d:s.next,v:s.v,c:s.c,sub:subs[s.c].some(t=>t[0]===s.sub)?s.sub:s.c===5?'会员订阅':'',merchant:s.n,tags:'订阅',plan:s.id,scheduled:s.next,usd:s.usd,jpy:s.jpy,rate:s.rate}
   apply(x);R.unshift(x);count++
  }
  s.next=advance(s)
 }
 return count
}
function updateCycle(){
 let x=new Date(),fresh=day(x)
 if(fresh!==today){if(month===today.slice(0,7))month=fresh.slice(0,7);now=x;today=fresh}
 let count=postDue(today)
 if(count&&save()){toast('已自动记入 '+count+' 笔到期账单')}
 upcoming=expected(today,dateAgo(-29))
 if(lastRenewalSchedule===undefined)syncRenewals()
}
let upcoming=[]
const due=a=>a.removed?0:a.due+upcoming.reduce((v,p)=>v+(A[p.s.a]===a?p.s.v:0),0)
const planIcon=s=>s.n==='腾讯视频'&&!s.custom?'<span class="tile tv">'+I('play')+'</span>':icon(brands[s.n]?.[0]??s.c,serviceMarks.has(s.n)||Object.hasOwn(brands,s.n)?s.n:s.sub)
function planLink(){return btn(I('repeat')+' 定期扣款'+(plans.some(x=>!x.off)?' · '+plans.filter(x=>!x.off).length:''),'go(5)','planLink glass')}
// Only v (RMB cents) enters balances. Keep legacy USD cents and whole yen as labels.
function originalPrice(s){
 return s.usd?'US$'+fmt(s.usd):s.jpy?'JP¥'+(hide?'••••':s.jpy.toLocaleString('zh-CN')):''
}
const planAmount=s=>'<b>¥'+fmt(s.v)+'</b>'+(originalPrice(s)?'<small>原价 '+originalPrice(s)+'</small>':'')
function planRow(s,d){if(pendingOnce.includes(s))return slip(s,s.d,'onceDetail('+pendingOnce.indexOf(s)+')',true);return slip(s,d||s.next,'planDetail('+plans.indexOf(s)+',&quot;'+(d||s.next)+'&quot;)',true)}
function calendarPlans(events){return events.length?'<h3>预计扣款</h3>'+slipStrip(events.map(p=>planRow(p.s,p.d)).join('')):''}
function templateButton(t,i,slot=-1){
 let [n,c,sub=n]=t
 return btn((i===templates.length-1?'<span class="tile more">'+I('plus')+'</span>':planIcon({n,c,sub}))+'<span>'+n+'</span>','planEdit(-1,'+i+','+slot+')','tpl')
}
let planOrigin
function exitPlans(){
 const from=planOrigin
 planOrigin=null
 go(from?.page??3,from?.sel??-1,false,from)
}
function planPage(){
 let list=plans.slice().sort((a,b)=>Number(a.off)-Number(b.off)||a.next.localeCompare(b.next)),live=list.filter(s=>!s.off),billed=R.filter(x=>x.plan&&x.d.startsWith(today.slice(0,7)))
 return '<header>'+circle('close','exitPlans()','返回')+'<h1>定期扣款</h1>'+circle('plus','catalog()','添加订阅')+'</header><section class="planHero"><div class="flex">未来 30 天预计扣款 '+eye()+'</div>'+big(upcoming.reduce((n,p)=>n+p.s.v,0))+row('<span>'+live.length+' 项启用 · '+upcoming.length+' 笔待扣</span>','<span>本月已记 ¥'+fmt(total(billed))+'</span>')+'</section>'+
 (pendingOnce.length?'<h3>一次性待扣 / 待收</h3>'+onceList():'')+
 (list.length?'<h3>'+row('我的订阅',btn('年度预测 ›','yearSheet()','moreLink'))+'</h3>'+slipStrip(list.map(s=>planRow(s)).join('')):'')+
 '<h3>'+row('常用订阅',btn('全部服务 ›','catalog()','moreLink'))+'</h3><div class="box glass templateGrid">'+[0,1,2,3,4,7,16,22].map(i=>templateButton(templates[i],i)).join('')+'</div><p class="planNote">到期自动记一笔支出，未打开应用时下次补记。这里只管理账本，不会发起付款或更改会员。</p>'+(billed.length?'<h3>本月自动记账</h3>'+entries(billed):'')
}
function catalog(slot=-1){
 modal('选择服务',[[0,1,18,22],[2,4,5,6,7,8,9,10,11,12],[3,13,14,15,16,17],[19,20,21]].map((g,j)=>'<h3>'+['常用与自定义','影音会员','工具与云存储','固定生活费'][j]+'</h3><div class="templateGrid">'+g.map(i=>templateButton(templates[i],i,slot)).join('')+'</div>').join(''))
 dlg.scrollTop=0
}
function planEdit(i=-1,idx=22,slot=-1){
 const old=plans[i],t=templates[idx],custom=old?old.custom:idx===22,n=old?old.n:custom?'':t[0],c=old?old.c:t[1],price=old?.v??'',freq=old?.freq||(idx===18?'y':'m'),date=old&&!old.off?old.next:old&&old.next>=today?old.next:''
 const field=(name,choices,value)=>'<select name="'+name+'">'+Object.entries(choices).map(([k,v])=>'<option value="'+k+'" '+(k==value?'selected':'')+'>'+v+'</option>').join('')+'</select>'
 modal(old?'编辑定期扣款':custom?'自定义扣款':'添加定期扣款',
 (custom?'<input name="name" required maxlength="24" placeholder="如健身房私教课" value="'+esc(n)+'">':'<div class="serviceName">'+planIcon({n,c,sub:old?.sub||t[2]||n})+'<b>'+esc(n)+'</b></div>')+
 '<label>每次实扣（人民币）'+amount(price)+'</label>'+
 '<div class="fxRow"><label>外币原价（选填）'+field('currency',{CNY:'不记录',USD:'美元 USD',JPY:'日元 JPY'},old?.usd?'USD':old?.jpy?'JPY':'CNY')+'</label>'+
 '<label id="foreign"><span>原价</span><input name="original" type="number" min="0.01" max="99999999" step="0.01" inputmode="decimal" value="'+(old?.usd?old.usd/100:old?.jpy||'')+'"></label></div>'+
 '<p class="planNote" id="fxTip">以支付账单上的人民币金额为准。</p>'+
 '<div class="pair"><label>扣款周期'+field('freq',cycles,freq)+'</label><label>记入分类'+field('c',cats.slice(0,9),c)+'</label></div><label>扣款账户'+accounts(old?.a??2)+'</label>'+
 '<label>下次扣款日<input required name="next" type="date" min="'+today+'" max="9998-12-31" value="'+date+'"></label><p class="planNote" id="timing"></p>'+
 (old?.off?'<p>保存后恢复记账，暂停期间不会补记。</p>':''),
 f=>{
 const title=custom?f.name.trim():n,v=money(f.v)
 if(!title)return '请填服务名称'
 if(!Number.isSafeInteger(v)||v<1||v>9999999999)return '请填写人民币实扣金额'
 const usd=f.currency==='USD'?money(f.original):0,jpy=f.currency==='JPY'?Number(f.original):0
 if(f.currency!=='CNY'&&(!Number.isSafeInteger(usd+jpy)||usd+jpy<1))return '请填写外币原价，或选择不记录'
 const rate=old?.usd&&old.usd===usd&&v===old.v?old.rate:0
 let category=+f.c,sub=custom?'':old?old.sub:t[2]||n
 if(!custom&&category===templates.find(t=>t[0]===title)?.[1])sub=templates.find(t=>t[0]===title)[2]||title
 if(!subs[category].some(x=>x[0]===sub)&&!brands[sub])sub=''
 if(f.next===today&&old&&R.some(x=>x.plan===old.id&&x.scheduled===today))return '今天已记过，请选下一次扣款日'
 if(plans.some((s,j)=>j!==i&&!s.off&&s.n===title&&s.a===+f.a&&(s.next===f.next||R.some(x=>x.plan===s.id&&x.scheduled===f.next))))return '同一账户和日期已有这项服务'
 let item={id:old?.id||crypto.randomUUID(),n:title,custom,v,usd,jpy,rate,a:+f.a,c:category,sub,freq:f.freq,next:f.next,off:false,anchor:old&&old.next===f.next&&old.freq===f.freq?old.anchor:+f.next.slice(-2)}
 if(old)plans[i]=item;else plans.push(item)
 if(slot===0||slot===1)assignPin(slot,item.id?'p'+item.id:'')
 })
 const form=dlg.querySelector('form'),el=form.elements
 function refresh(){
 const unit=el.currency.value,foreign=unit!=='CNY',yen=unit==='JPY'
 const original=el.original
 if(original.dataset.unit&&original.dataset.unit!==unit){
   originals[original.dataset.unit]=original.value
   original.value=originals[unit]??''
 }
 original.dataset.unit=unit
 $('#foreign').hidden=!foreign;original.disabled=!foreign;original.required=foreign
 $('#foreign span').textContent=yen?'日元原价':'美元原价'
 original.step=original.min=yen?'1':'0.01'
 original.inputMode=yen?'numeric':'decimal'
 original.placeholder=yen?'JP¥ 0':'US$ 0.00'
 $('#fxTip').textContent=foreign?'外币原价仅供核对。每期按上方人民币金额记账，实扣有变可单独改那一笔。':'按人民币金额记账，实扣有变可单独改那一笔。'
 let immediate=el.next.value===today
 $('#timing').textContent=(immediate?'选了今天，保存后立即记一笔。':'从你选择的日期开始自动记账。')+(el.freq.value!=='w'&&+el.next.value.slice(-2)>28?'遇到短月会在月底记账。':'')+'不会实际扣费。'
 form.querySelector('.primary').textContent=immediate?'保存并记入今天':'保存'
 }
 const originals={}
 form.oninput=refresh;refresh();dlg.scrollTop=0
}
function planDetail(i,occurrence){
 const s=plans[i],history=R.filter(x=>x.plan===s.id).sort((a,b)=>b.d.localeCompare(a.d))
 modal('扣款详情','<div class="serviceName">'+planIcon(s)+'<b>'+esc(s.n)+'</b><span>'+planAmount(s)+'</span></div>'+
 (occurrence&&occurrence!==s.next?'<p class="planNote">所选日期 '+esc(occurrence)+' · 以下操作针对整个计划，如需跳过最近一期，请打开该期操作。</p>':'')+
 row(cycles[s.freq]+' · '+esc(A[s.a].n),s.off?'已暂停':'下次 '+s.next)+

 '<div class="planActions">'+btn(s.off?'恢复并编辑':'编辑','planEdit('+i+')','chip')+(s.off?'':btn('暂停','planAction('+i+',1)','chip')+(occurrence&&occurrence!==s.next?'':btn('跳过一次','planAction('+i+',2)','chip')))+btn('移除','planAction('+i+',3)','chip warn')+'</div>'+
 '<p class="planNote">仅调整今后的自动记账，已记账单会保留。取消实际续费需到对应服务办理。</p>'+(history.length?'<h3>已记账单</h3>'+entries(history):''))
 dlg.scrollTop=0
}
function planAction(i,k){
 const s=plans[i]
 modal(['','暂停自动记账？','跳过本次扣款？','移除定期扣款？'][k],'<p class="planNote">'+esc(s.n)+' · '+['','暂停期间不会补记。','下次改为 '+advance(s)+'。','保留历史账单，停止后续记账。'][k]+'</p>'+btn('确认','changePlan('+i+','+k+')',(k===3?'action warn':'action addTone')))
}
function changePlan(i,k){
 if(k===1)plans[i].off=true
 if(k===2)plans[i].next=advance(plans[i])
 if(k===3)plans.splice(i,1)
 if(!save())return $('#error').textContent=saveError
 dlg.close();render()
}
function checkDay(){
 if(!dlg.open&&day(new Date())!==today)render()
}
window.addEventListener('focus',checkDay)
document.addEventListener('visibilitychange',checkDay)
setInterval(checkDay,60000)

// Projection is read-only. The current partial month is not an annual sample.
function yearView(ref=today){
 const [y,m]=ref.split('-').map(Number)
 const keys=Array.from({length:12},(_,i)=>day(new Date(y,m+i,1)).slice(0,7))
 const from=keys[0]+'-01',end=day(new Date(y,m+12,0))
 const months=keys.map(key=>({key,v:0,count:0}))
 const services=new Map(),accounts=new Map()
 let rest=0,sum=0,count=0
 for(const {s,d} of expected(ref,end)){
  if(!s.id||pendingOnce.includes(s))continue
  if(d<from){rest+=s.v;continue}
  const slot=months[keys.indexOf(d.slice(0,7))]
  slot.v+=s.v;slot.count++;sum+=s.v;count++
  services.set(s,(services.get(s)||0)+s.v)
  accounts.set(s.a,(accounts.get(s.a)||0)+s.v)
 }
 if(!Number.isSafeInteger(sum)||!Number.isSafeInteger(rest))return null
 const ranked=map=>Array.from(map).sort((a,b)=>b[1]-a[1])
 return {months,services:ranked(services),accounts:ranked(accounts),sum,count,rest,average:Math.round(sum/12),peak:months.reduce((a,b)=>a.v>=b.v?a:b)}
}
function forecastSummary(v){
 if(!v)return '预测合计超出安全范围，请核对计划金额。'
 return v.months[0].key+' 至 '+v.months[11].key+' 预计 '+v.count+' 笔，共 '+yuan(v.sum)+'，月均 '+yuan(v.average)+'。'+
 (v.count?'最高月份 '+v.peak.key+'，预计 '+yuan(v.peak.v)+'。支出最多的计划是 '+v.services[0][0].n+'，共 '+yuan(v.services[0][1])+'。':'')
}
function yearSheet(){
 const v=yearView()
 if(!v)return toast(forecastSummary(v))
 const line=(n,value)=>row('<span>'+esc(n)+'</span>','<b>'+yuan(value)+'</b>')
 const panel=(name,html)=>'<h3>'+name+'</h3>'+box(html)
 modal('订阅预测','<p class="planNote">'+v.months[0].key+' 至 '+v.months[11].key+' · 仅含已启用的定期扣款，不含一次性待扣。按当前人民币金额估算，不改变余额。</p>'+
 box(line('未来 12 个月 · '+v.count+' 笔',v.sum)+line('月均',v.average)+line('本月剩余（另计）',v.rest))+
 btn('定期扣款提醒 ›','reminderMenu()','action')+
 (v.count?panel('按计划',v.services.map(([s,value])=>line(s.n,value)).join(''))+
 panel('按账户',v.accounts.map(([i,value])=>line(A[i].n,value)).join('')):'')+
 panel('逐月预计',v.months.map(x=>line(x.key+' · '+x.count+' 笔'+(x.v&&x.v===v.peak.v?' · 最高':''),x.v)).join('')))
 dlg.classList.add("annual");dlg.scrollTop=0
}
let lastRenewalSchedule
function reminderEvents(){
 const lead=[0,1,3,7].includes(prefs.advance)?prefs.advance:1
 const time=/^([01]\d|2[0-3]):[0-5]\d$/.test(prefs.at)?prefs.at:'09:00'
 const events=expected(today,stepDate(today,366)).filter(({s})=>s.id&&!pendingOnce.includes(s)).map(({s,d})=>[s.id,d])
 // An occurrence posted on opening this morning can still be due for a reminder today.
 for(const x of R)if(x.plan&&x.scheduled===today&&plans.some(s=>s.id===x.plan&&!s.off))events.push([x.plan,today])
 return events.map(([id,d])=>[d+'|'+id,d,stepDate(d,-lead)+'T'+time])
}
function syncRenewals(force=false){
 if(example||readError||!writerReady||!window.Duck?.renewals)return
 try{
  const raw=JSON.stringify(prefs.remind&&prefs.renewalConsent?reminderEvents():[])
  if(force||lastRenewalSchedule!==raw){
   if(!Duck.renewals(raw))throw Error()
   lastRenewalSchedule=raw
  }
 }catch{toast('系统未能安排提醒，请检查通知设置。',5000)}
}
