function pinItems(){
 return [...plans.map((p,i)=>({key:'p'+p.id,p,i,name:p.n})),...liveAccounts().map(i=>({key:'a'+i,a:A[i],i,name:A[i].n}))]
}
function activePins(items=pinItems()){
 const list=[0,1].map(k=>items.find(o=>o.key===prefs.pins?.[k]))
 for(let k of [0,1])if(!list[k])list[k]=[5,4,2,3,...liveAccounts()].map(i=>items.find(o=>o.key==='a'+i)).find(x=>x&&!list.includes(x))
 return list
}
function assignPin(k,key){
 const keys=activePins().map(x=>x?.key)
 if(keys[1-k]===key)keys[1-k]=keys[k]
 keys[k]=key
 prefs.pins=keys;persist()
 opened.delete(key)
}
function pickPin(k,i){
 const item=pinItems()[i]
 if(!item)return
 assignPin(k,item.key);pulse('select');dlg.close();render()
}
function pinMenu(k){
 const items=pinItems(),selected=activePins(items)
 const option=(x,i)=>{
  const {p,a}=x
  const tag=x===selected[k]?'✓ 当前':x===selected[1-k]?'换位':'›'
  return btn((p?planIcon(p):brand(x.i).split('<b>')[0]+'</div>')+'<div><b>'+esc(x.name)+'</b><small>'+esc(p?p.off?'已暂停':cycles[p.freq]+' · '+p.next:a.t)+'</small></div><span>'+tag+'</span>','pickPin('+k+','+i+')','entry pinChoice'+(x===selected[k]?' chosenPin':''))
 }
 modal('更换'+(k?'右':'左')+'侧卡片','<p class="planNote">选择要显示的订阅或账户。选中另一侧的卡片会交换位置。</p><h3>订阅与定期扣款</h3>'+items.map((x,i)=>x.p?option(x,i):'').join('')+btn('＋ 添加订阅并显示','catalog('+k+')','action addTone')+'<h3>钱包账户</h3>'+items.map((x,i)=>x.a?option(x,i):'').join('')+btn('恢复两张默认卡片','resetPins()','action'))
 dlg.scrollTop=0
}
function resetPins(){delete prefs.pins;persist();opened.clear();dlg.close();render()}
function miniPins(){
 return activePins().map((item,k)=>{
  if(!item)return btn('＋ 选择卡片','pinMenu('+k+')','glass box')
  const {a,p,i}=item
  const tint=p?[4,3,2,0,1][i%5]:i
  const label=p?'<div class="brand">'+planIcon(p)+'<b>'+esc(p.n)+'</b></div>':brand(i)
  const amount=big(p?p.v:a.v).replace('class="big"',fmt(p?p.v:a.v).length>9?'class="big longMoney"':'class="big"')
  const caption=p?(p.off?'已暂停':cycles[p.freq]+' · '+p.next.slice(5).replace('-','月')+'日扣款'):gap(a)?'还差 ¥'+fmt(gap(a)):'余额充足'
  return '<div class="pinWrap"><button data-slot="'+k+'" class="mini '+(tint%7===5&&!bankOf(a)?'dark':'')+'" '+(p?style(tint):cardStyle(i))+'>'+label+amount+'<small>'+caption+'</small></button><button aria-label="更换'+(k?'右':'左')+'侧卡片" class="pinMore" onclick="pinMenu('+k+')">•••</button></div>'
 }).join('')
}
function wirePin(el,k){
 k=Number(el.dataset.slot??k)
 const {name,key,p,i}=activePins()[k]
 let press=null,block=false,m=null
 const revealPin=()=>{
  opened.add(key);el.classList.add('peeled');el.setAttribute('aria-label','打开'+name+'，长按更换')
  el.querySelector('.film')?.remove();el.querySelector('.sheetTab')?.remove();m=null
 }
 if(!prefs.film||opened.has(key))revealPin()
 else{
  el.insertAdjacentHTML('beforeend','<div class="film"><span class="grip">撕膜</span></div>')
  el.setAttribute('aria-label',name+'，滑动撕膜，长按更换')
  m=filmMotion(el,el.querySelector('.film'),revealPin)
 }
 const stop=()=>{clearTimeout(press?.timer);press=null}
 el.motion={dispose(){stop();m?.dispose()}}
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  stop();block=false;el.setPointerCapture(e.pointerId)
  press={x:e.clientX,y:e.clientY,start:e,timer:e.target.closest('.sheetTab')?null:setTimeout(()=>{
   if(!el.isConnected||dlg.open)return
   block=true;stop();pulse('select');pinMenu(k)
  },480)}
 }
 el.onpointermove=e=>{
  if(!press)return
  const dx=press.x-e.clientX,dy=Math.abs(press.y-e.clientY)
  if(Math.hypot(dx,dy)>8){clearTimeout(press.timer);block=true}
  if(!m&&dy>10){stop();return}
  if(!press.drag&&Math.hypot(dx,dy)>8&&m){press.drag=true;m.start(press.start)}
  if(press.drag)m?.move(e)
 }
 el.onpointerup=()=>{if(press?.drag)m?.release();stop()}
 el.onpointercancel=el.onlostpointercapture=()=>{if(!press)return;block=true;if(press.drag)m?.release(true);stop()}
 el.onclick=e=>{
  if(block&&e.detail){block=false;return}
  if(m){m.finish();return}
  pulse('select');if(p)planDetail(i);else go(3,i)
 }
}
