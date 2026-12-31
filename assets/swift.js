function newUid(){return Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')}
let recentRows=[],receiptTimer,receiptRemaining,receiptStart
function clearReceipt(){
 clearTimeout(receiptTimer)
 document.getElementById('savedReceipt')?.remove()
}
function freshRound(){
 clearReceipt()
 recentRows=[]
 document.getElementById('rapidRow')?.remove()
}
function resumeReceipt(){
 const bar=document.getElementById('savedReceipt')
 if(!bar||window.Duck?.screenReader?.()||document.hidden||bar.matches(':focus-within')||bar.dataset.held)return
 clearTimeout(receiptTimer)
 receiptStart=performance.now()
 receiptTimer=setTimeout(clearReceipt,receiptRemaining)
}
function pauseReceipt(){
 clearTimeout(receiptTimer)
 receiptRemaining=Math.max(0,receiptRemaining-(performance.now()-receiptStart))
}
document.addEventListener('visibilitychange',()=>document.hidden?pauseReceipt():resumeReceipt())
function actionKey(parent,label,fn){
 const b=document.createElement('button')
 b.type='button';b.textContent=label;b.onclick=fn;parent.append(b)
 return b
}
function syncCarry(){
 const b=document.getElementById('carryPlatform')
 if(!b)return
 const prev=recentRows.slice().reverse().find(x=>x.c<9&&!x.undone)
 const field=dlg.querySelector('[name=channel]'),name=prev?.channel
 b.hidden=!name||draft.mode!==0||!!field.value&&field.value!==name
 b.textContent=b.hidden?'':field.value?name+' ×':'+ 沿用 '+name
 b.onclick=()=>{
  field.value=field.value?'':name
  if(draft.autoDims)delete draft.autoDims.channel
  summaryDims()
 }
}
function receiptFeedback(x,rapid,status){
 freshNotice()
 function freshNotice(){clearReceipt();document.getElementById('rapidRow')?.remove()}
 if(!x||x.claim){
  const msg=x?status:'已转账 · 钱包可查看记录'
  if(rapid)$('#error').textContent=msg
  else toast(msg)
  return
 }
 const future=x.d>today,rows=future?pendingOnce:R
 const state={c:x.c,channel:x.channel,undone:false}
 if(rapid)recentRows.push(state)
 let snapshot=JSON.stringify(x),revision=committedBook,index,locked=false
 const bar=document.createElement('div')
 bar.className='swiftBar';bar.setAttribute('role','status')
 if(rapid){
  const row=document.createElement('div');row.id='rapidRow'
  row.append(bar);actionKey(row,'',()=>{}).id='carryPlatform'
  $('.entryOptions').after(row);syncCarry()
 }else{
  bar.id='savedReceipt';document.body.append(bar)
  bar.onpointerdown=e=>{pauseReceipt();bar.dataset.held='1'}
  bar.onpointerup=bar.onpointercancel=bar.onpointerleave=()=>{delete bar.dataset.held;receiptRemaining=5000;resumeReceipt()}
  bar.onfocusin=pauseReceipt
  bar.onfocusout=()=>queueMicrotask(resumeReceipt)
 }
 function change(edit){
  if(locked||!bar.isConnected)return
  const i=rows.findIndex(t=>t.uid===x.uid)
  if(rows!==(future?pendingOnce:R)||revision!==committedBook||
    (state.undone?i!==-1:i<0||JSON.stringify(rows[i])!==snapshot)){
   bar.textContent='账单已变动，请查看详情';return
  }
  if(edit){if(!hide){clearReceipt();if(future)onceDetail(i);else record(x.a,i)}return}
  locked=true
  if(state.undone)rows.splice(index,0,x)
  else{index=i;rows.splice(i,1)}
  if(!future)apply(x,state.undone?1:-1)
  if(!save()){bar.textContent=saveError;return}
  revision=committedBook;state.undone=!state.undone
  render();locked=false;paint();syncCarry()
 }
 function paint(){
  bar.replaceChildren()
  const label=document.createElement('span')
  const type=future?(x.c<9?'已设待扣':'已设待收'):rapid?'已存':x.c<9?'已记支出':'已记收入'
  label.textContent=state.undone?'已撤销':type+' '+(hide?'···':'¥'+fmt(x.v))
  bar.append(label)
  if(!state.undone){
   const meta=document.createElement('small')
   meta.textContent=cats[x.c]+(rapid?'':' · '+A[x.a].n);bar.append(meta)
   if(!rapid&&!hide)actionKey(bar,'修改',()=>change(true))
  }
  actionKey(bar,state.undone?'恢复':'撤销',()=>change(false))
  if(!rapid){
   actionKey(bar,'×',clearReceipt).setAttribute('aria-label','关闭提示')
   receiptRemaining=5000;resumeReceipt()
  }
 }
 paint()
}
function copyBill(i){
 const x=R[i]
 if(hide||!x||!x.v||A[x.a].removed)return toast('请先核对金额与账户')
 dlg.close();compose(x.a);mode(x.c>=9?1:0);choose(x.c)
 const f=dlg.querySelector('form').elements
 f.d.value=today;syncDate(f.d);dueHint()
 draft.num=(x.v/100).toFixed(2)
 const j=subs[x.c].findIndex(t=>t[0]===x.sub)
 if(j>=0)selectSub(j)
 f.n.value=x.n
 for(const k of dims)f[k].value=x[k]||''
 summaryDims();display()
}

// Keep only search UI state in this tab. Historic rows may predate uid.
let returnSearch=null
const searchKey='jj.search.816.'+location.pathname+location.search
function locationKey(x){
 if(!x)return ''
 if(x.uid)return x.uid
 let hash=0
 for(const ch of JSON.stringify(x))hash=(Math.imul(hash,31)+ch.charCodeAt(0))|0
 return 'legacy'+hash
}
function visibleBills(){return [...dlg.querySelectorAll('#results .slip')]}
function billRow(el){return el&&R[Number(el.dataset.entry)]}
function captureSearch(el){
 const list=visibleBills()
 el=el||list.find(b=>b.getBoundingClientRect().bottom>dlg.getBoundingClientRect().top)
 const i=list.indexOf(el)
 return {filters:{...searchFilter},query:$('.searchInput input').value,
  since:$('#since').value,until:$('#until').value,hidden:$('#searchMore').hidden,
  count:list.length,scroll:dlg.scrollTop,keys:[el,list[i+1],list[i-1]].map(b=>locationKey(billRow(b))),
  offset:el?.getBoundingClientRect().top-dlg.getBoundingClientRect().top}
}
function restoreSearch(s){
 searchAll()
 Object.assign(searchFilter,s.filters)
 $('.searchInput input').value=s.query
 for(const k of ['since','until']){const input=document.getElementById(k);input.value=s[k];syncDate(input)}
 $('#searchMore').hidden=s.hidden
 paintFilters()
 let count=0
 while(count<s.count&&$('#results .pageMore')){
  moreSlips($('#results .pageMore'));count+=14
 }
 const list=visibleBills()
 const target=s.keys.filter(Boolean).map(key=>list.find(b=>locationKey(billRow(b))===key)).find(Boolean)
 $('.searchInput input').blur()
 dlg.scrollTop=s.scroll
 if(target)dlg.scrollTop+=target.getBoundingClientRect().top-dlg.getBoundingClientRect().top-s.offset
 if(s.row&&!list.some(b=>billRow(b)===s.row)&&R.includes(s.row))toast('该笔已移出当前筛选')
}
function rememberSearch(el){
 returnSearch=captureSearch(el)
 returnSearch.row=billRow(el)
}
dlg.addEventListener('click',e=>{
 const el=e.target.closest('#results .slip')
 if(el&&el.dataset.entry)rememberSearch(el)
},true)
dlg.addEventListener('close',()=>{
 if(dlg.open||!returnSearch)return
 const s=returnSearch;returnSearch=null
 restoreSearch(s)
})
window.addEventListener('pagehide',()=>{
 try{
  const s=dlg.open&&$('#results')?captureSearch():returnSearch
  if(s)sessionStorage.setItem(searchKey,JSON.stringify({...s,row:undefined}))
  else sessionStorage.removeItem(searchKey)
 }catch{}
})
window.addEventListener('load',()=>{
 try{
  const s=sessionStorage.getItem(searchKey)
  sessionStorage.removeItem(searchKey)
  if(s)setTimeout(()=>{if(!dlg.open&&!readError&&writerReady)restoreSearch(JSON.parse(s))},350)
 }catch{}
})
let hold,originPoint
function stopHold(){clearTimeout(hold)}
dlg.addEventListener('pointerdown',e=>{
 stopHold()
 const el=e.target.closest('.slip[data-entry]')
 if(!el||!el.dataset.entry||hide||e.button!==0)return
 originPoint=[e.clientX,e.clientY]
 const x=billRow(el)
 hold=setTimeout(()=>{
  if(!el.isConnected||!x||billRow(el)!==x||hide)return
  if(el.closest('#results'))rememberSearch(el)
  const i=R.indexOf(x)
  if(i<0)return
  pulse('select')
  modal('账单操作',btn('修改','record('+x.a+','+i+')','action')+
   (x.v&&!x.interest?btn('复制为新账单','copyBill('+i+')','action'):'')+
   btn('删除','removeEntry('+i+')','action warn'))
 },540)
})
dlg.addEventListener('pointermove',e=>{
 if(originPoint&&Math.hypot(e.clientX-originPoint[0],e.clientY-originPoint[1])>9)stopHold()
})
for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,stopHold,true)
function trackEdit(old,item){
 if(returnSearch?.row!==old)return
 returnSearch.row=item
 returnSearch.keys[0]=locationKey(item)
}
