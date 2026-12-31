// Keep ISO dates and native validation in the form. Only the button is interactive.
function syncDate(input){
 if(input.matches('.composer [name=d]'))dueHint()
 const b=input.nextElementSibling
 if(!b?.classList.contains('dateTrigger'))return
 const value=input.value.replaceAll('-','/')||'选日期'
 b.querySelector('span').textContent=value
 b.setAttribute('aria-label',b.dataset.caption+'，'+value)
}
function mountDates(){
 for(const field of dlg.querySelectorAll('input[type=date]:not([hidden])')){
  const b=document.createElement('button')
  b.type='button';b.className='dateTrigger'
  b.setAttribute('aria-haspopup','dialog')
  b.dataset.caption=field.getAttribute('aria-label')||field.closest('label')?.textContent.trim()||'记账日期'
  b.innerHTML='<span></span>'+I('cal')
  field.hidden=true;field.after(b);if(field.closest('label')){b.id='calendar-'+[...dlg.querySelectorAll('.dateTrigger')].indexOf(b);field.closest('label').htmlFor=b.id};syncDate(field)
  field.addEventListener('invalid',e=>{
   e.preventDefault()
   const msg=field.validity.valueMissing?'请选择'+b.dataset.caption:'日期不在允许范围内，请重新选择'
   b.setAttribute('aria-invalid','true')
   b.querySelector('span').textContent=msg
   b.focus()
   const warn=dlg.querySelector('#error')
   if(warn)warn.textContent=msg
  })
  field.addEventListener('input',()=>{
   if(b.hasAttribute('aria-invalid')){
    b.removeAttribute('aria-invalid')
    const warn=dlg.querySelector('#error')
    if(warn)warn.textContent=''
   }
   syncDate(field)
  })
  b.onclick=()=>dateSheet(b,field.value,field.min,field.max,!field.required,(pane,s)=>commitChoice(pane,field,s))
 }
}
function dateSheet(trigger,value,min,max,optional,finish){
 const lo=min||'1000-01-01',hi=max||'9998-12-31'
 const valid=s=>s>=lo&&s<=hi
 const seed=value||today
 let monthKey=(seed<lo?lo:seed>hi?hi:seed).slice(0,7),level=0
 const pane=makePicker(trigger.dataset.caption||'选择日期',trigger)
 pane.classList.add('dateSheet')
 const view=pane.querySelector('.choiceList')
 const pad=n=>String(n).padStart(2,'0')
 function button(text,label,fn,disabled=false,selected=false){
  const b=document.createElement('button')
  b.type='button';b.textContent=text;b.disabled=disabled
  b.setAttribute('aria-label',label)
  if(selected)b.setAttribute('aria-pressed','true')
  b.onclick=()=>{pulse('select');fn()}
  return b
 }
 function draw(focus=false){
  const y=+monthKey.slice(0,4),m=+monthKey.slice(5),base=Math.floor(y/12)*12
  const title=[y+' 年 '+m+' 月',y+' 年',base+' – '+(base+11)+' 年'][level]
  const nav=document.createElement('div');nav.className='dateNav'
  function shift(dir){
   const dest=level===0?day(new Date(y,m-1+dir,1)).slice(0,7):Math.max(1000,level===1?y+dir:base+12*dir)+'-01'
   const disabled=level===0?dest<lo.slice(0,7)||dest>hi.slice(0,7):
    level===1?y+dir<+lo.slice(0,4)||y+dir>+hi.slice(0,4):dir<0?base<=+lo.slice(0,4):base+11>=+hi.slice(0,4)
   return button(dir<0?'‹':'›',(dir<0?'上':'下')+['个月','一年','一组年份'][level],()=>{monthKey=dest;draw(true)},disabled)
  }
  const toggle=button(title+' ⌄',title+['，选择月份','，选择年份','，返回月份'][level],()=>{level=level===2?1:level+1;draw(true)})
  nav.append(shift(-1),toggle,shift(1))
  const grid=document.createElement('div')
  grid.className='dateGrid'+(level?' wide':'')
  if(!level){
   for(const w of '一二三四五六日'){
    const text=document.createElement('small');text.textContent=w;grid.append(text)
   }
   const offset=(new Date(y,m-1,1).getDay()+6)%7
   for(let i=0;i<offset;i++)grid.append(document.createElement('i'))
   const count=new Date(y,m,0).getDate()
   for(let i=1;i<=count;i++){
    const s=monthKey+'-'+pad(i)
    const b=button(i,s,()=>finish(pane,s),!valid(s),value===s)
    if(s===today)b.setAttribute('aria-current','date')
    grid.append(b)
   }
  }else for(let i=0;i<12;i++){
   const key=level===1?y+'-'+pad(i+1):String(base+i)
   const label=level===1?(i+1)+' 月':key+' 年'
   const disabled=+key.slice(0,4)<1000||+key.slice(0,4)>9998||key<lo.slice(0,key.length)||key>hi.slice(0,key.length)
   grid.append(button(label,label,()=>{monthKey=level===1?key:key+'-01';level--;draw(true)},disabled,value.startsWith(key)))
  }
  view.replaceChildren(nav,grid)
  if(focus)toggle.focus({preventScroll:true})
 }
 const foot=document.createElement('div');foot.className='dateFoot'
 if(optional)foot.append(button('清除','清除日期',()=>finish(pane,'')))
 for(const [offset,label] of [[-1,'昨天'],[0,'今天'],[1,'明天']]){
  const s=stepDate(today,offset)
  foot.append(button(label,label,()=>finish(pane,s),!valid(s),value===s))
 }
 pane.append(foot);draw();pane.showModal()
}
