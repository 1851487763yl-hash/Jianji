// One bounds read per touch. Let the native navigation handler own the gesture.
(()=>{
 const less=matchMedia('(prefers-reduced-motion:reduce), (prefers-reduced-transparency:reduce)')
 let nav,id,box,frame,x,y
 function paint(){
  frame=0
  nav.style.setProperty('--glowX',x+'px')
  nav.style.setProperty('--glowY',y+'px')
  nav.classList.add('lit')
 }
 function move(e){
  if(!nav||e.pointerId!==id)return
  x=e.clientX-box.left;y=e.clientY-box.top
  if(!frame)frame=requestAnimationFrame(paint)
 }
 function stop(e){
  if(!nav||(e.pointerId!=null&&e.pointerId!==id))return
  cancelAnimationFrame(frame);frame=0
  nav.classList.remove('lit');nav=null
 }
 document.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!e.isPrimary||less.matches)return
  stop({})
  nav=e.target.closest('footer nav')
  if(!nav)return
  id=e.pointerId;box=nav.getBoundingClientRect();move(e)
 },{passive:true})
 document.addEventListener('pointermove',move,{passive:true})
 for(const type of ['pointerup','pointercancel','blur','resize'])window.addEventListener(type,stop,{passive:true})
})()
