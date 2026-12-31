paths.scan='M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M7 8h10v8H7zM3 12h18'
const fromKey=s=>new Date(s+'T12:00:00'),stepDate=(s,n)=>{let d=fromKey(s);d.setDate(d.getDate()+n);return day(d)}
function currentDay(){return chosen||today}
function setHomeDay(s){chosen=s===today?'':s}
function shortDay(s){
 const d=fromKey(s),delta=Math.round((fromKey(s)-fromKey(today))/86400000)
 return {delta,title:({'0':'今天','-1':'昨天',1:'明天'})[delta]||Math.abs(delta)+' 天'+(delta<0?'前':'后'),date:(d.getMonth()+1)+'月'+d.getDate()+'日',week:'周'+'日一二三四五六'[d.getDay()]}
}
function receiptHead(daily){
 const s=currentDay(),d=shortDay(s),r=R.filter(x=>x.d===s),val=total(r),n=r.filter(x=>x.c<9&&x.v>0).length
 let layers=''
 ;['#efbcae','#f9e3cf','#d7efde','#dae6fa','#fff8e8'].forEach((color,i)=>{for(let sign of [-1,1])layers+='<i class="stub" style="--c:'+color+';--tilt:'+sign*(18-i*2.5)+'deg;--dx:'+sign*(23-i*3.2)+'%;--dy:'+(16-i*2)+'%"></i>'})
 const items=ticketPlans()
 const bill=items.length?serviceTicket(items):btn(I('plus')+'<b>'+(n?'当日支出 · '+n+' 笔':r.length?'当日暂无支出':'今天还没记账'.replace('今天',d.delta?'这天':'今天'))+'</b><small>'+d.date+' '+d.week+'</small><span class="tear"></span><strong style="font-size:'+(fmt(val).length>10?20:fmt(val).length>7?25:32)+'px">¥'+fmt(val)+'</strong><small>点一下，记一笔</small>','record()','stub receipt')
 let ticks=''
 for(let k=-12;k<=12;k++){
  let key=stepDate(s,k),q=fromKey(key)
  ticks+='<button data-shift="'+k+'" aria-label="'+key+'" class="'+(k===0?'center ':'')+(key===today?'real ':'')+(daily.has(key)?'marked':'')+'"><span></span>'+q.getDate()+'<i></i></button>'
 }
 return '<header class="dHead"><button class="when" onclick="pickDate()"><b>'+d.title+'</b><span>'+d.week+' · '+(s.slice(0,4)!==today.slice(0,4)?s.slice(0,4)+'年':'')+'<em>'+d.date+'</em></span></button><a href="?book='+(example?'mine':'demo')+'" aria-label="切换账本">'+(example?'示例账本':'我的账本')+' <svg viewBox="0 0 12 8"><path d="M1 1l5 5 5-5"/></svg></a><button aria-label="搜索" onclick="searchAll()">'+I('search')+'</button><button aria-label="截图记账" onclick="scanMenu()">'+I('scan')+'</button><button aria-label="更多" onclick="dTools()"><svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></svg></button></header><div class="desk"><div class="fan">'+layers+bill+'</div>'+(chosen?btn('回今天','switchDate(today)','todayBtn'):'')+'</div><div class="ruler"><div class="dates">'+ticks+'</div></div>'
}
function pickDate(){dateSheet($('.when'),currentDay(),'1900-01-01','9998-12-31',false,(pane,s)=>{pane.close();switchDate(s)})}
function switchDate(s,offset=0){
 if(s<'1900-01-01'||s>'9998-12-31')s=currentDay()
 let delta=Math.round((fromKey(s)-fromKey(currentDay()))/86400000)
 if(!delta&&!offset)return
 const width=$('.dates')?.children[0].getBoundingClientRect().width||0
 setHomeDay(s);render()
 if(delta)pulse('select')
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 let strip=$('.dates'),amount=offset+(offset?delta:Math.max(-4,Math.min(4,delta)))*width
 strip.animate([{transform:'translateX('+amount+'px)'},{transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.75,.28,1)'})
 if(delta)$('.receipt').animate([{opacity:.6,transform:'translateX('+Math.sign(delta)*28+'px) rotate('+Math.sign(delta)*6+'deg)'},{opacity:1,transform:'none'}],{duration:265,easing:'ease-out'})
}
function mountDays(){
 let el=$('.ruler'),strip=$('.dates'),drag=null,queued=0
 el.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return
  drag={x:e.clientX,dx:0,k:0,drawn:0,target:e.target.closest('button'),w:strip.children[0].getBoundingClientRect().width}
  el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{if(!drag)return
  drag.dx=Math.max(-7*drag.w,Math.min(7*drag.w,e.clientX-drag.x))
  if(!queued)queued=requestAnimationFrame(()=>{
   queued=0
   if(!drag||!strip.isConnected)return
   strip.style.transform='translate3d('+drag.dx+'px,0,0)'
   if(drag.k!==drag.drawn){
    strip.querySelector('.center')?.classList.remove('center')
    strip.children[12+drag.k].classList.add('center')
    drag.drawn=drag.k;pulse('tick')
   }
  })
  drag.k=Math.round(-drag.dx/drag.w)
 }
 el.onpointerup=e=>{if(!drag)return
  cancelAnimationFrame(queued);queued=0;let {dx,k,target}=drag;drag=null
  if(Math.abs(dx)<7)k=Number(target?.dataset.shift||0)
  if(!k&&!dx){
   strip.style.transform='';strip.querySelector('.center')?.classList.remove('center');strip.children[12].classList.add('center')
  }else switchDate(stepDate(currentDay(),k),dx)
 }
 el.onpointercancel=el.onlostpointercapture=()=>{
  if(!drag)return
  cancelAnimationFrame(queued);queued=0;drag=null
  strip.style.transform=''
  strip.querySelector('.center')?.classList.remove('center')
  strip.children[12].classList.add('center')
 }
 el.onclick=e=>{if(e.detail===0&&e.target.closest('button'))switchDate(stepDate(currentDay(),+e.target.closest('button').dataset.shift))}
}

function dTools(){
 modal('账本工具', [['记一笔','record()'],['月度预算','setBudget()'],['定期扣款','go(5)'],['外观','lookMenu()'],['设置','settings()']].map(([t,f])=>btn(t+'<span>›</span>',f,'dtool')).join(''))
}
