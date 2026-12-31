let yearMode=false,opened=new Set()
// Millisecond timelines run on the display clock. Discard interrupted transitions.
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)')
let entryAnimation,navSettled,lastTabTime=-Infinity
function beginNavigation(){
 // If another tap interrupts the sliding highlight, snap to the newest target.
 const now=performance.now()
 const interrupted=now-lastTabTime<320
 lastTabTime=now
 const footer=document.querySelector('footer')
 clearTimeout(navSettled)
 footer.classList.toggle('immediate',interrupted)
 if(interrupted){
  entryAnimation?.cancel?.()
  navSettled=setTimeout(()=>footer.classList.remove('immediate'),320)
 }
 return interrupted
}
function enterPage(previous,next){
 entryAnimation?.cancel?.()
 if(lessMotion.matches)return
 const main=$('main')
 const entering=main.querySelector(':scope > header, :scope > .timeline > header')
 if(!entering?.animate)return
 const offset=next>previous?10:-10
 entryAnimation=entering.animate([{opacity:.68,transform:'translate3d('+offset+'px,0,0)'},{opacity:1,transform:'none'}],{duration:190,easing:'cubic-bezier(.2,.76,.25,1)'})
}
lessMotion.addEventListener('change',()=>{if(lessMotion.matches)entryAnimation?.cancel?.()})
let glint=0
document.addEventListener('pointermove',e=>{
 if(glint||e.pointerType==='touch'||lessMotion.matches||!e.target.closest?.('.card,.mini,.round,nav,.search,.seg'))return
 glint=requestAnimationFrame(()=>{
  glint=0
  const t=e.target.closest?.('.card,.mini,.round,.glass,nav,.search,.seg,.quick')
  if(!t?.isConnected)return
  const r=t.getBoundingClientRect()
  t.style.setProperty('--mx',e.clientX-r.x+'px');t.style.setProperty('--my',e.clientY-r.y+'px')
 })
},{passive:true})
function effects(){
 const nav=$('nav'),active=page===5?3:page
 nav.style.setProperty('--tab',active)
 Array.from(nav.children).forEach((b,i)=>{
  b.classList.toggle('on',i===active)
  if(i===active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 })
 document.querySelectorAll('.mini').forEach(wirePin)
}
function toggleYear(){
 yearMode=!yearMode;chosen='';pulse('select');render();scrollTo(0,0)
}
function jumpMonth(m){
 month=m?month.slice(0,5)+String(m).padStart(2,'0'):today.slice(0,7)
 yearMode=false;chosen='';pulse('select');render();scrollTo(0,0)
}
function moveCal(n){shiftMonth(yearMode?n*12:n)}
let draft
// A text keyboard can cover the bottom of the layout viewport on phones.
// Give it the numeric pad's space, without scrolling the whole dialog.
let inputFrame=0
function fitEntry(){
 if(!dlg.open||!dlg.classList.contains('composer'))return
 const view=window.visualViewport,field=dlg.querySelector('.inputs [name=n]')
 const typing=field&&document.activeElement===field&&view&&Math.abs(view.scale-1)<.02&&
  (innerHeight-view.height>90||innerHeight<460&&innerWidth<600)
 dlg.classList.toggle('editingText',!!typing)
 if(typing){
  dlg.style.setProperty('--typing-height',Math.round(view.height)+'px')
  dlg.style.setProperty('--typing-top',Math.round(view.offsetTop)+'px')
 }
}
function updateEntry(){
 if(inputFrame||!dlg.open||!dlg.classList.contains('composer'))return
 inputFrame=requestAnimationFrame(()=>{inputFrame=0;fitEntry()})
}
window.visualViewport?.addEventListener('resize',updateEntry)
window.visualViewport?.addEventListener('scroll',updateEntry)
dlg.addEventListener('focusin',updateEntry)
dlg.addEventListener('focusout',updateEntry)
function compose(a=2){
freshRound();draft={mode:0,c:0,num:'',terms:[]}
dlg.className='composer'
dlg.innerHTML='<form><div class="top">'+circle('close','billMotion.close()','关闭')+'<div class="seg">'+['支出','收入','转账'].map((n,i)=>btn(n,'mode('+i+')')).join('')+'</div><div id="symbol"></div><output></output></div><div class="entryOptions"><div class="keys"></div><div class="subHead"><b>二级分类</b><button type="button" class="quickPlus" onclick="newSub(draft.c,\'compose\')">＋ 新增分类</button></div><div class="dGrid"><div class="sublist"></div></div><section class="dimBox"><div class="shortcutList"></div><details class="dimPanel"><summary class="dimTitle">平台 / 商家 / 标签 / 报销</summary>'+dimFields()+'</details></section></div><div class="inputs">'+accounts(a)+'<input name="d" type="date" required value="'+(chosen||(page===1&&month<today.slice(0,7)?month+'-01':today))+'"><input maxlength="24" name="n" aria-label="备注" enterkeyhint="done" placeholder="备注"></div><p id="error" class="warn"></p><div class="pad">'+['1','2','3','⌫','4','5','6','×','＋','7','8','9','÷','−','.','0','再记','完成'].map(n=>btn(n,"keypad('"+n+"')",n==='完成'?'done':n==='再记'?'again':n==='⌫'?'erase':'')).join('')+'</div></form>'
dlg.querySelectorAll('button').forEach(b=>b.type='button');dlg.querySelector('form').onsubmit=e=>e.preventDefault();mode(0);mountDates();dlg.showModal();dlg.scrollTop=0;billMotion.open()
 const panel=dlg.querySelector('.dimPanel')
 panel.querySelector('summary').onclick=e=>{e.preventDefault();openDimensions()}
 dlg.querySelector('[name=d]').addEventListener('input',dueHint)
 dueHint()
 dlg.querySelector('.inputs [name=n]').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.target.blur()}
 }
}
function mode(m){if(m!==draft.mode)freshRound();if(m!==0)delete draft.reimburse;draft.mode=m;summaryDims();$('.entryOptions').scrollTop=0;$('.keys').scrollLeft=0;draft.c=[0,9,11][m];$('.seg').style.setProperty('--tab',m);document.querySelectorAll('.seg button').forEach((b,i)=>b.classList.toggle('selected',m===i))
setMoveMode(m===2)
if(m!==2)$('.keys').innerHTML=cats.map((n,k)=>(m?k>=9:k<9)?btn(tile(k).replace('background:', '--icon:')+n,'choose('+k+')'):'').join('')
$('.subHead').hidden=m===2;$('.inputs input[name=d]').max=m===2?today:'';choose(draft.c)}
function choose(k){if(k!==draft.c||k>=9)clearShortcut();draft.c=k;showSubs(k);$('.dimBox').hidden=k>=9;$('.shortcutList').innerHTML=k<9?shortcuts(k):'';$('.dimBox').oninput=summaryDims;document.querySelectorAll('.keys button').forEach(b=>b.type='button');dlg.style.setProperty('--tone',k===0?'#aa653d':colors[k]||'#446996');$('#symbol').innerHTML=(k===11?'<span class="tile">'+I('swap')+'</span>':tile(k))+(cats[k]||'转账');document.querySelectorAll('.keys button').forEach((b,i)=>b.classList.toggle('selected',k!==11&&i===k%9));display()}
// Accumulate rational yuan, rounding only once at the ledger boundary.
function entryCents({terms,num}){
 let total=0n,base=1n,part=0n,den=1n,last='＋'
 for(const item of [...terms,...(num?[{num}]:[])]){
  const [whole,frac='']=item.num.split('.')
  const cents=BigInt(whole+frac.padEnd(2,'0'))
  if(last==='÷'){
   if(!cents)return {error:'不能除以 0'}
   part*=100n;den*=cents
  }else if(last==='×'){
   part*=cents;den*=100n
  }else{
   total=total*den+part*base;base*=den
   part=last==='−'?-cents:cents;den=100n
  }
  last=item.op
 }
 const n=total*den+part*base,d=base*den
 const v=((n<0n?-n:n)*200n+d)/(2n*d)
 if(v>999999999n)return {error:'金额超出范围'}
 return {value:Number(v)*(n<0n?-1:1)}
}
function display(){
 dueHint()
 const {terms,num}=draft,out=$('output')
 $('#error').textContent=''
 out.classList.toggle('calculating',!!terms.length)
 if(!terms.length){out.textContent='¥ '+numberView(num||'0.00');return}
 const formula=document.createElement('small'),result=document.createElement('span')
 formula.textContent=terms.map(t=>numberView(t.num)+' '+t.op+' ').join('')+numberView(num)+(num?' =':'')
 const {value,error}=entryCents(draft)
 result.textContent=error||'¥ '+numberView((value/100).toFixed(2))
 out.replaceChildren(formula,result)
 formula.scrollLeft=formula.scrollWidth
}
function keypad(n){
 if(!dlg.classList.contains('composer')||draft.locked)return
 if(n!=='完成'&&n!=='再记')return enterKey(n)
 const target=draft
 target.locked=true
 try{return enterKey(n)}finally{if(!target.done)target.locked=false}
}
function enterKey(n){if(!dlg.open||billMotion.busy())return
let d=draft,error=s=>{pulse('fail');$('#error').textContent=s}
if(n!=='完成'&&n!=='再记')pulse('key')
if(n==='⌫'){if(d.num)d.num=d.num.slice(0,-1);else if(d.terms.length)d.num=d.terms.pop().num}
else if(/^[0-9.]$/.test(n)){let next=d.num+n;if(/^\d{0,7}(\.\d{0,2})?$/.test(next))d.num=next==='.'?'0.':next.replace(/^0(?=\d)/,'')}
else if(['＋','−','×','÷'].includes(n)){
 if(!d.num){if(d.terms.length)d.terms[d.terms.length-1].op=n}
 else{
  if(d.terms.length>=24)return error('算式太长，请先完成这笔记账')
  const check=entryCents(d)
  if(check.error==='不能除以 0')return error(check.error)
  d.terms.push({num:d.num,op:n});d.num=''
 }
}else if(n==='完成'||n==='再记'){
if(d.terms.length&&!d.num)return error('请补全算式')
const {value:v,error:problem}=entryCents(d)
if(problem)return error(problem)
if(v<=0)return error('请输入大于 0 的金额')
{let f=new FormData(dlg.querySelector('form')),a=+f.get('a'),date=f.get('d')
let savedRow=null;const future=d.mode!==2&&date>today
const status=future?(d.mode===0?'已存待扣':'已存待收')+'，余额未变动':'已保存'
if(d.mode===2){let err=postMove(f,v);if(err)return error(err)}
else{if(!date)return error('请选择日期');let meta=d.mode===0?getDims(Object.fromEntries(f)):{};let x={...meta,a,c:d.c,d:date,time:entryTime(date),sub:d.sub,n:f.get('n').trim()||meta.merchant||meta.channel||categoryLabel(d.c,d.sub)||cats[d.c],v};if(d.mode===0&&d.reimburse){
 if(future)return error('未来支出入账后才能报销，请修改日期或取消报销勾选')
 const {limit,note}=d.reimburse
 if(limit>v)return error('申报金额不能超过本笔支出')
 claimMake(x,limit||v,note,false)
 }x.uid=newUid();savedRow=x;postOrWait(x);if(page===0)setHomeDay(date);if(page===1||page===2&&!future){month=date.slice(0,7);if(chosen)chosen=date}}
if(!save())return error(saveError);d.done=n==='完成'
render();pulse('ok')
if(d.done)billMotion.close(true)
else{
 d.num='';d.terms=[];d.future='';delete d.reimburse;d.autoDims={}
 $('.inputs input[name=n]').value=''
 document.querySelectorAll('.dimBox input').forEach(el=>el.value='')
 summaryDims();display();$('#error').textContent=''
}
if(!saveError)receiptFeedback(savedRow,!d.done,status)
return}}
display()}
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.className=''})
dlg.addEventListener('keydown',e=>{if(!dlg.classList.contains('composer')||e.isComposing||e.key==='Enter'&&(e.repeat||e.target.closest('button,summary'))||e.target.matches('input,select,.dateTrigger,.pickAccount,.reverse,.seg button,.top button'))return;let n=({Backspace:'⌫',Enter:'完成','+':'＋','-':'−','*':'×','/':'÷'})[e.key]||e.key;if(/^[0-9.]$/.test(n)||['⌫','完成','＋','−','×','÷'].includes(n)){e.preventDefault();keypad(n)}})
