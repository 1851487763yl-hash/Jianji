// Pending entries are stored separately. Only the posting transaction changes R and A.
function postOrWait(x){
 if(x.d>today){pendingOnce.unshift(x);return true}
 R.unshift(x);apply(x);return false
}
function postMature(cutoff){
 const ready=pendingOnce.filter(x=>x.d<=cutoff)
 if(!ready.length)return 0
 pendingOnce=pendingOnce.filter(x=>x.d>cutoff)
 for(const x of ready.sort((a,b)=>a.d.localeCompare(b.d))){R.unshift(x);apply(x)}
 return ready.length
}
function onceList(list=pendingOnce){
 return [...list].sort((a,b)=>a.d.localeCompare(b.d)).map(x=>btn(billIcon(x)+'<span>'+esc(x.n)+'<small>'+x.d+' · '+esc(A[x.a].n)+'</small></span><b>'+(x.c<9?'待扣':'待收')+' ¥'+fmt(x.v)+'</b>','onceDetail('+pendingOnce.indexOf(x)+')','onceRow')).join('')
}
function onceDetail(i){
 const x=pendingOnce[i];if(!x)return
 const type=x.c<9?'待扣':'待收'
 modal(type+' · '+esc(x.n),'<p>'+esc(A[x.a].n)+' · '+esc(cats[x.c])+' · ¥'+fmt(x.v)+'</p><p class="planNote">到期当天或之后首次打开账本时记入，不会发起真实支付。</p><label>记账日期<input type="date" required name="date" value="'+x.d+'"></label>'+btn('取消这笔'+type,'cancelOnce('+i+')','action warn'),f=>{
 if(!f.date||f.date<=today)return '请选择未来日期，今天的账单请直接记账'
 x.d=f.date;if(x.batch)x.batchEdited=true
 })
}
function cancelOnce(i){
 if(!pendingOnce[i])return
 pendingOnce.splice(i,1);if(!save())return
 dlg.close();render();toast('已取消，余额未变动')
}
function openDimensions(){
 const target=dlg.querySelector('.dimPanel'),pane=document.createElement('dialog')
 pane.className='moreDims'
 pane.innerHTML='<h2>更多信息</h2>'+dimFields(getDims(Object.fromEntries(new FormData(target.closest('form')))))+claimDraftFields()+'<button class="primary" type="button">完成</button>'
 document.body.append(pane)
 pane.querySelector('[name=reimburse]').onchange=e=>{pane.querySelector('.claimOpts').hidden=!e.target.checked}
 pane.querySelector('button.primary').onclick=()=>{
  if(!claimDraftRead(pane))return
  for(const key of dims)target.querySelector('[name='+key+']').value=pane.querySelector('[name='+key+']').value
  summaryDims();pane.close()
 }
 pane.onclose=()=>pane.remove();pane.showModal();billMotion.guard(pane)
}
function numberView(v){
 const [whole,part]=String(v).split('.')
 return whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(part===undefined?'':'.'+part)
}
function dueHint(){
 const date=dlg.querySelector('.inputs [name=d]')?.value
 const b=dlg.querySelector('.pad .done')
 if(b)b.textContent=date>today&&draft.mode!==2?(draft.mode===0?'存待扣':'存待收'):'完成'
}
