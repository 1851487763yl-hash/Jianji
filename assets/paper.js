// Scheduled occurrences have two independent dates: the original schedule
// prevents duplicate projection, the posted date decides which month owns it.
function expected(from,to){
 const booked=new Set(R.filter(x=>x.plan).map(x=>x.plan+'|'+x.scheduled))
 return project(from,to).filter(x=>!booked.has(x.s.id+'|'+x.d)).concat(pendingOnce.filter(x=>x.c<9&&x.d>=from&&x.d<=to).map(s=>({s,d:s.d}))).sort((a,b)=>a.d.localeCompare(b.d))
}
function monthDue(key){
 const [y,m]=key.split('-').map(Number)
 return expected(key+'-01',day(new Date(y,m,0)))
}
const dueSum=events=>events.reduce((sum,e)=>sum+e.s.v,0)
function ticketPlans(){
 const d=currentDay()
 return R.filter(x=>x.plan&&x.c<9&&x.d===d).map(s=>({s,posted:true,d})).concat(expected(d,d))
}
function ticketList(){
 const items=ticketPlans()
 modal(shortDay(currentDay()).date+' · 账单',slipStrip(items.map(({s,posted,d})=>posted?
 slip(s,d,'record('+s.a+','+R.indexOf(s)+')'):planRow(s,d)).join(''))+
 '<p class="planNote">已记表示账本已有记录。实际扣款以支付平台为准。</p>'+btn('管理定期扣款','go(5)','action'))
}
function serviceTicket(items){
 const {s}=items[0],count=items.length,d=shortDay(currentDay())
 const amount=fmt(dueSum(items)),posted=items.filter(t=>t.posted).length
 const label=posted===count?'已记':posted?'已记与待扣':'待扣'
 const sub=label+(count===1&&originalPrice(s)&&!s.refunds?.length?' · '+originalPrice(s):' · 查看明细')
 return btn('<span class="ticketLogos">'+items.slice(0,3).map(x=>planIcon(x.s)).join('')+'</span><b>'+(count>1?count+' 项账单':esc(s.n))+'</b><small>'+d.date+' '+d.week+'</small><span class="tear"></span><strong style="font-size:'+Math.min(16,133/(amount.length+1))+'cqw">¥'+amount+'</strong><small>'+sub+'</small>','ticketList()','stub receipt statement')
}
function openMonth(){
 go(1,-1,true)
}
function paperSummary(date,rs){
 const events=monthDue(date.slice(0,7)),spent=total(rs),future=dueSum(events)
 const count=rs.filter(x=>x.c<9).length
 const label=Number(date.slice(5,7))+'月'+(events.length?'预计合计':'已记支出')
 return '<section class="paperSummary">'+row('<span>'+label+' '+eye()+'</span>',btn('本月明细','openMonth()','allPaper'))+
 row(big(spent+future),'<small>收入 +¥'+fmt(total(rs,true))+'</small>')+
 (events.length?btn('<div>已记支出 · '+count+' 笔<b>¥'+fmt(spent)+'</b></div><div>待扣 · '+events.length+' 笔<b>¥'+fmt(future)+'</b></div>','openMonth()','ticket breakdownPaper'):'')+'</section>'
}
function selectPaperDate(d){
 chosen=chosen===d?'':d;pulse('select');render()
}
function dateCell(d,rows,events){
 const services=events.map(x=>x.s).concat(rows.filter(x=>x.plan&&x.c<9))
 const n=Number(d.slice(-2)),out=total(rows),income=total(rows,true)
 const cash=v=>hide?'••':v>=100000?(v/100000).toFixed(1)+'k':v%100&&v<1000?(v/100).toFixed(2):v<1000?String(v/100):String(Math.round(v/100))
 const body=services.length?'<span class="dayMark">'+planIcon(services[0])+'</span>'+(services.length>1?'<i>'+services.length+'</i>':''):
 rows.length?'<small>'+(out?cash(out):income?'+'+cash(income):'0')+'</small>':''
 const meta=[d,d===today?'今天':'',rows.length?rows.length+' 笔已记':'',events.length?events.length+' 笔待扣':'',...services.map(s=>s.n)].filter(Boolean)
 return '<button aria-label="'+esc(meta.join('，'))+'" aria-pressed="'+(chosen===d)+'" class="'+(d===today?'isToday ':'')+(services.length?'branded ':'')+(services.length>1?'pile ':'')+(events.length?'dueDay':'')+'" onclick="selectPaperDate(\''+d+'\')"><span>'+n+'</span>'+body+'</button>'
}
function calendar(){
 const [y,m]=month.split('-').map(Number)
 const rs=R.filter(x=>x.d.startsWith(yearMode?y+'-':month+'-'))
 const events=yearMode?expected(y+'-01-01',y+'-12-31'):monthDue(month)
 const value=dueSum(events),spent=total(rs)
 const title=yearMode?y+'年':(today.startsWith(y+'-')?'':y+'年')+m+'月'
 const arrow=(n,label)=>'<button aria-label="'+label+'" class="round" onclick="moveCal('+n+')">'+(n<0?'‹':'›')+'</button>'
 let h=head(title,btn(yearMode?'月':'年','toggleYear()','round')+arrow(-1,yearMode?'上一年':'上个月')+arrow(1,yearMode?'下一年':'下个月'))
 h+='<section class="sum"><span>'+(events.length?'预计合计':'已记支出')+' · '+(rs.filter(x=>x.c<9).length+events.length)+' 笔</span>'+row(big(spent+value),'<span>待扣 ¥'+fmt(value)+'</span>')+row('<small>已记支出 ¥'+fmt(spent)+'</small>','<small>收入 ¥'+fmt(total(rs,true))+'</small>')+'</section>'
 if(yearMode)return h+'<div class="months">'+Array.from({length:12},(_,k)=>{
  const key=y+'-'+String(k+1).padStart(2,'0'),r=rs.filter(x=>x.d.startsWith(key)),p=events.filter(x=>x.d.startsWith(key))
  return btn('<b>'+(k+1)+'月</b><small>已记 ¥'+fmt(total(r))+'</small>'+(p.length?'<small>待扣 ¥'+fmt(dueSum(p))+'</small>':''),'jumpMonth('+(k+1)+')','glass'+(month===key?' monthSelected':''))
 }).join('')+'</div>'+btn('回到本月','jumpMonth(0)','action monthNow')
 const days=new Map()
 for(let i=1;i<=new Date(y,m,0).getDate();i++)days.set(month+'-'+String(i).padStart(2,'0'),{rows:[],due:[]})
 for(const r of rs)days.get(r.d)?.rows.push(r)
 for(const e of events)days.get(e.d)?.due.push(e)
 const grid=[...'一二三四五六日'].map(w=>'<small>'+w+'</small>').join('')+'<i></i>'.repeat((new Date(y,m-1,1).getDay()+6)%7)+Array.from(days,([d,g])=>dateCell(d,g.rows,g.due)).join('')
 const focus=days.get(chosen),rows=focus?.rows||rs,pending=focus?.due||events
 const info=focus?shortDay(chosen):null
 const incoming=pendingOnce.filter(x=>x.c>=9&&x.d.startsWith(focus?chosen:month))
 const dayTitle=info?info.date+' '+info.week+(chosen===today?' · 今天':''):m+'月账单'
 return h+'<section class="paperCal">'+grid+'</section><div class="paperActions">'+btn(focus?'查看整月':'今天',focus?"selectPaperDate('')":"month=today.slice(0,7);selectPaperDate(today)",'chip')+
 btn('定期扣款','go(5)','chip')+btn('＋ 记一笔','record()','chip')+'</div><h3 class="paperTitle">'+row(dayTitle,'<small>支出 ¥'+fmt(total(rows))+'</small>')+'</h3>'+
 onceList(incoming)+(pending.length?'<div class="dueLabel">'+row('<span>待扣 · '+pending.length+' 笔</span>','<span>¥'+fmt(dueSum(pending))+'</span>')+'</div>'+slipStrip(pending.map(e=>planRow(e.s,e.d)).join('')):'')+
 (rows.length?'<div class="dueLabel">'+row('<span>已记 · '+rows.length+' 笔</span>',total(rows,true)?'收入 +¥'+fmt(total(rows,true)):'')+'</div>'+entries(rows):pending.length||incoming.length?'':box('暂无账单'))
}
