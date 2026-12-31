// Only animate the current composer. Other screens reuse the same <dialog>.
const billMotion=(()=>{
 let pointer=null,origin=0,tracking=false,progress=0,timer=0,frame=0,system=false
 const state=s=>{dlg.dataset.entry=s}
 const active=()=>dlg.open&&dlg.classList.contains('composer')
 const busy=()=>dlg.dataset.entry==='exit'
 const topmost=()=>active()&&!document.querySelector('dialog[open]:not(.composer)')
 let samples=[],speed=0,springId=0,asking=false,travel=0
 function dirty(){
  return !!(draft.num||draft.terms.length||draft.reimburse||dlg.querySelector('[name=n]').value.trim()||
    dims.some(k=>dlg.querySelector('[name='+k+']')?.value.trim()))
 }
 function ask(owner,discard){
  if(asking||!owner.open)return
  asking=true
  document.activeElement?.blur()
  const q=document.createElement('dialog')
  q.className='discard'
  q.innerHTML='<h2>放弃这笔？</h2><p>当前填写的内容还没有保存。</p><button autofocus class="primary">继续编辑</button><button class="drop">放弃修改</button>'
  document.body.append(q)
  let done=false
  function choice(drop){
   if(done)return
   done=true;q.close();q.remove();asking=false
   if(drop&&owner.open)discard()
  }
  q.tryDismiss=()=>choice(false)
  q.oncancel=e=>{e.preventDefault();choice(false)}
  q.onclose=()=>choice(false)
  q.onclick=e=>{
   const r=q.getBoundingClientRect()
   if(e.target.closest('button'))choice(e.target.classList.contains('drop'))
   else if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)choice(false)
  }
  q.showModal()
 }
 function guard(pane){
  const read=()=>JSON.stringify([...pane.querySelectorAll('input,textarea')].map(i=>[i.value,i.checked]))
  const initial=read()
  pane.tryDismiss=()=>read()===initial?pane.close():ask(pane,()=>pane.close())
  pane.oncancel=e=>{e.preventDefault();pane.tryDismiss()}
 }
 function stop(){cancelAnimationFrame(springId);springId=0}
 function settle(done){
  stop()
  const base=travel,alpha=progress,zoom=parseFloat(dlg.style.getPropertyValue("--zoom"))||1;let x=travel,v=speed,last=performance.now()
  const end=()=>{
   stop();travel=speed=progress=0
   if(active()&&!busy()){state('restore');done?.()}
  }
  if(lessMotion.matches||!x||document.hidden)return end()
  function tick(t){
   if(!active()||busy())return
   let dt=Math.min(.032,(t-last)/1000);last=t
   while(dt>0){
    const h=Math.min(.004,dt)
    v+=(-700*x-1.8*Math.sqrt(700)*v)*h;x+=v*h;dt-=h
   }
   travel=Math.max(0,x);progress=Math.min(1,alpha*travel/base)
   paint();dlg.style.setProperty("--zoom",1-(1-zoom)*Math.min(1,travel/base))
   if(Math.abs(x)<.5&&Math.abs(v)<10)end()
   else springId=requestAnimationFrame(tick)
  }
  springId=requestAnimationFrame(tick)
 }
 function sample(e){
  const t=e.timeStamp
  samples.push([t,e.clientY])
  while(samples.length>1&&t-samples[0][0]>80)samples.shift()
  speed=(e.clientY-samples[0][1])*1000/Math.max(1,t-samples[0][0])
 }
 function reset(){
  stop();speed=travel=0
  clearTimeout(timer);cancelAnimationFrame(frame);frame=0
  pointer=null;tracking=system=false;progress=0
  delete dlg.dataset.entry
  for(const key of ['--pull','--zoom','--alpha','--shade','--exit-y'])dlg.style.removeProperty(key)
 }
 function open(){
  reset()
  if(lessMotion.matches)return
  state('start')
  // Establish both starting styles once, never measure while dragging.
  getComputedStyle(dlg,'::backdrop').opacity
  state('enter')
 }
 function finish(){
  if(!busy())return
  if(active())dlg.close()
  reset()
 }
 function close(saved=false){
  if(asking||busy()||!active())return
  if(!saved&&dirty()){
   const prompt=()=>ask(dlg,()=>close(true))
   if(tracking||system||springId){
    restore(prompt)
   }else prompt()
   return
  }
  stop()
  if(!active()||busy())return
  cancelAnimationFrame(frame);frame=0;pointer=null;tracking=system=false
  if(dlg.dataset.entry==='drag')dlg.style.setProperty('--exit-y',(parseFloat(dlg.style.getPropertyValue('--pull'))+48)+'px')
  state('exit')
  if(lessMotion.matches||document.hidden)return finish()
  timer=setTimeout(finish,230)
 }
 function restore(done){
  cancelAnimationFrame(frame);frame=0;pointer=null;system=tracking=false
  if(active()&&!busy())settle(done)
 }
 function paint(){
  frame=0
  if(!topmost()||busy())return
  state('drag')
  dlg.style.setProperty('--pull',travel+'px')
  dlg.style.setProperty('--zoom',1-(system?.06:.04)*progress)
  dlg.style.setProperty('--alpha',1-.48*progress)
  dlg.style.setProperty('--shade',1-progress)
 }
 function pull(p){
  progress=Math.min(1,Math.max(0,p))
  travel=system?48*progress:160*(p>1?1+.3*(p-1):Math.max(0,p))
  if(!frame)frame=requestAnimationFrame(paint)
 }
 function back(action,p){
  if(action==='cancel'){if(system)restore();return}
  if(!topmost()||busy()||lessMotion.matches)return
  if(action==='start'){stop();speed=0;system=true;pointer=null;tracking=false}
  if(system){const t=Math.cbrt(p);pull(t*t*(3-2*t))}
 }
 dlg.addEventListener('pointerdown',e=>{
  if(!topmost()||busy()||system||!e.isPrimary||e.button!==0||!e.target.closest('.top')||
     e.target.closest('button,input,select,small,.seg'))return
  if(dlg.classList.contains('editingText')||document.activeElement?.matches('.inputs [name=n]')){document.activeElement.blur();return}
  samples=[];sample(e)
  pointer=e.pointerId;origin=e.clientY;tracking=false
 })
 dlg.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return
  sample(e)
  const distance=e.clientY-origin
  if(!tracking){
   if(distance<8)return
   stop();tracking=true;dlg.setPointerCapture(pointer)
  }
  if(!lessMotion.matches)pull((distance-8)/160)
 })
 dlg.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer)return
  pointer=null
  if(tracking){sample(e);if(speed>=500||(e.clientY-origin>=104&&speed> -100))close();else restore()}
 })
 for(const type of ['pointercancel','lostpointercapture'])dlg.addEventListener(type,e=>{
  if(pointer===e.pointerId)restore()
 })
 dlg.addEventListener('transitionend',e=>{
  if(e.target===dlg&&!e.pseudoElement&&e.propertyName==='transform'&&busy())finish()
 })
 dlg.addEventListener('cancel',e=>{if(active()){e.preventDefault();close()}})
 dlg.addEventListener('close',()=>{if(!dlg.open)reset()})
 for(const type of ['keydown','click'])dlg.addEventListener(type,e=>{
  if(busy()&&active()){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(busy())finish();else if(system||tracking)restore()}})
 lessMotion.addEventListener('change',()=>{if(busy())finish();else if(active())restore()})
 return {open,close,busy,back,guard}
})()
window.billBackProgress=billMotion.back
