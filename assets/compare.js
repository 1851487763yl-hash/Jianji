// Compare the elapsed part of this month, or two complete past months.
function comparePeriod(key,asOf=today){
 const current=asOf.slice(0,7)
 if(key>current)return null
 const [y,m]=key.split('-').map(Number)
 const prev=day(new Date(y,m-2,1)).slice(0,7)
 const partial=key===current
 const last=partial?+asOf.slice(-2):31
 const cutoff=Math.min(last,new Date(y,m-1,0).getDate())
 const pick=(monthKey,end)=>R.filter(x=>x.d.startsWith(monthKey+'-')&&+x.d.slice(-2)<=end)
 const a=pick(key,last),b=pick(prev,cutoff)
 const range=(k,d)=>Number(k.slice(5))+'月'+(partial?'1–'+d+'日':'')
 return {a,b,label:partial?'上月同期':'上月',range:range(key,last)+' 对比 '+range(prev,cutoff)}
}
function changeText(value,base){
 const difference=value-base
 if(!difference)return '持平'
 const pct=base?Math.abs(difference)*100/base:0
 return (difference>0?'多花':'少花')+' ¥'+fmt(Math.abs(difference))+(base?' · '+(pct<.1?'&lt;0.1':pct.toFixed(1))+'%':'')
}
function monthChange(){
 if(hide)return ''
 const period=comparePeriod(month)
 if(!period)return ''
 const {a,b,label,range}=period
 if(!b.some(x=>x.c<9)||!a.some(x=>x.c<9))
  return '<div class="compareNote">'+(!b.some(x=>x.c<9)?label:'本月')+'暂无支出记录，暂不比较</div>'
 const current=total(a),before=total(b)
 const items=cats.slice(0,9).map((n,c)=>{
  const sum=rows=>total(rows.filter(x=>x.c===c))
  const now=sum(a),prior=sum(b)
  return {n,now,prior,d:now-prior}
 }).filter(x=>x.d).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))
 const tone=d=>d>0?'costUp':d<0?'costDown':''
 return '<details class="monthlyDelta"><summary><span>较'+label+'</span><b class="'+tone(current-before)+'">'+changeText(current,before)+'</b></summary>'+
 '<div class="changeBody"><small>'+range+' · 按已记账单</small><div class="changeLine"><span>支出</span><span>'+label+'</span><span>本月</span><span>变化</span></div>'+
 (items.map(x=>'<div class="changeLine"><b>'+esc(x.n)+'</b><span>'+fmt(x.prior)+'</span><span>'+fmt(x.now)+'</span><b class="'+tone(x.d)+'">'+(x.d>0?'+':'−')+fmt(Math.abs(x.d))+'</b></div>').join('')||'<small>各分类支出均持平</small>')+
 '<small>单位为元，仅列出有变化的分类</small></div></details>'
}
