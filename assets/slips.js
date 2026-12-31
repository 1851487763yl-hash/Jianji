// Each receipt is one button: the two edges only decorate the tear.
function slipDate(d){
 if(d===today)return '今天'
 if(d===stepDate(today,-1))return '昨天'
 if(d===stepDate(today,1))return '明天'
 return (d.slice(0,4)!==today.slice(0,4)?d.slice(0,4)+'年':'')+Number(d.slice(5,7))+'月'+Number(d.slice(-2))+'日'
}
function slip(x,d,action,pending=false){
 const income=!pending&&x.c>=9
 const tint=income?'#259d74':pending?(originalPrice(x)?'#6480cc':colors[x.c]):colors[x.c]
 const title=(x.refunds?.length?(x.v?'部分退款 · ':'已全退 · '):'')+(x.food||x.n)
 const meta=[...new Set([x.plan?'定期':'',x.channel,x.merchant,x.food?x.n:'',x.sub,x.tags].filter(n=>n&&n!==title))].join(' · ')
 const when=x.history?slipDate(d)+' '+x.time+' · '+x.origin:pending?(x.off?'已暂停':slipDate(d)+' · '+(cycles[x.freq]||'一次性')):slipDate(d)+(x.time?' '+x.time:'')
 const account=A[x.a],badge=brand(x.a).split('<b>')[0]+'</div>'
 const amount=(pending?'':income?'+':'−')+'¥'+fmt(x.v)
 const caption=x.claim?claimStatus(x.claim):pending&&x.off?'已暂停':(pending||x.plan)&&!x.refunds?.length&&originalPrice(x)?originalPrice(x):pending?'预计扣款':cats[x.c]
 const emblem=pending||x.plan?planIcon(x):billIcon(x)
 const description=[title,when,meta,account.n,amount,caption].filter(Boolean).join('，')
 return '<button data-entry="'+(action.startsWith('record(')?action.match(/,(\d+)\)$/)?.[1]??'':'')+'" type="button" class="slip'+(income?' credit':'')+(x.plan?' postedPlan':'')+(pending&&x.off?' paused':'')+'" aria-label="'+esc(description)+'" style="--ink:'+tint+';--digits:'+amount.length+'" onclick="'+action+'">'+
 '<span class="slipBody">'+emblem+'<span class="slipText"><b>'+esc(title)+'</b><span class="slipMeta"><span>'+esc(when)+'</span><i title="'+esc(account.n)+'">'+badge+'</i></span></span>'+(x.plan?'<span class="paperStamp">'+(x.refunds?.length?(x.v?'部分退':'已退'):'已记')+'</span>':'')+'</span>'+
 '<span class="slipEnd"><b>'+amount+'</b><span>'+esc(caption)+'</span></span></button>'
}
function slipStrip(html){return '<div class="slipStrip">'+html+'</div>'}
function slipPage(ids){
 const chunk=ids.slice(0,14),rest=ids.slice(14)
 return chunk.map(i=>{const x=R[i];return slip(x,x.d,'record('+x.a+','+i+')')}).join('')+
 (rest.length?'<button type="button" class="chip pageMore" data-ids="'+rest.join(',')+'" onclick="moreSlips(this)">继续加载 · 还有 '+rest.length+' 笔</button>':'')
}
function entries(rs,lazy=false,index=null){
 if(!rs.length)return box('暂无记录')
 // A day usually has only a few receipts. Avoid indexing the whole ledger for those.
 if(!index&&rs.length>12){
  index=new Map()
  for(let i=0;i<R.length;i++)index.set(R[i],i)
 }
 const ids=rs.slice().sort((a,b)=>(b.d+(b.time||'')).localeCompare(a.d+(a.time||''))).map(x=>index?index.get(x):R.indexOf(x))
 return lazy?'<div class="slipStrip" data-lazy="'+ids.join(',')+'"></div>':slipStrip(slipPage(ids))
}
function moreSlips(button){
 if(!button.isConnected)return
 slipObserver?.unobserve(button)
 button.outerHTML=slipPage(button.dataset.ids.split(',').map(Number))
}
document.addEventListener('toggle',e=>{
 const d=e.target
 if(!d.open||!d.matches('.dimGroup'))return
 const list=d.querySelector('[data-lazy]')
 if(list){list.innerHTML=slipPage(list.dataset.lazy.split(',').map(Number));delete list.dataset.lazy}
},true)
const slipObserver=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(events=>{
 for(const e of events)if(e.isIntersecting)moreSlips(e.target)
},{rootMargin:'320px'})
if(slipObserver)new MutationObserver(changes=>{
 for(const change of changes)for(const [nodes,method] of [[change.addedNodes,'observe'],[change.removedNodes,'unobserve']]){
  for(const node of nodes)if(node.nodeType===1){
   if(node.matches('.pageMore'))slipObserver[method](node)
   else if(node.childElementCount)node.querySelectorAll('.pageMore').forEach(b=>slipObserver[method](b))
  }
 }
}).observe(document.body,{childList:true,subtree:true})
function pendingSlips(){
 const live=plans.filter(x=>!x.off).sort((a,b)=>a.next.localeCompare(b.next))
 const waiting=pendingOnce.length?'<h3>一次性待扣 / 待收</h3>'+onceList():''
 if(!live.length)return waiting
 return waiting+'<h3>'+row('待扣账单',btn(live.length+' 个周期账单 ›','go(5)','moreLink'))+'</h3>'+slipStrip(live.slice(0,3).map(s=>planRow(s)).join(''))
}
