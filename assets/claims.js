// A claim belongs to one posted expense. Only actual receipts affect account balances.
// x.v already excludes refunds. No receipt is added to income or pendingOnce.
const claimId=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('')
const claimPaid=c=>c.events.reduce((v,e)=>v+(e.undo?-e.v:e.v),0)
const claimLeft=c=>c.status==='sent'?c.limit-claimPaid(c):0
const claimStatus=c=>c.status==='closed'?'已结束':c.status==='rejected'?'已驳回':c.status==='draft'?'待提交':claimPaid(c)===c.limit?'已报销':claimPaid(c)?'部分到账':'待到账'
const claimEligible=x=>!!x&&x.c<9&&x.v>0&&!x.history&&!x.interest&&x.d<=today&&!A[x.a].removed
const claimOpen=c=>c.status==='draft'||claimLeft(c)>0
const claimLine=(text,value)=>row('<span>'+text+'</span>','<b>'+value+'</b>')
const claimAmount=v=>'¥'+fmt(v)
const claimTotal=rows=>rows.reduce((v,x)=>v+claimLeft(x.claim),0)
const claimRows=()=>R.filter(x=>x.claim)
const claimById=id=>R.find(x=>x.claim?.id===id)
const claimTargets=i=>R.some(x=>x.claim&&(x.a===i||x.claim.events.some(e=>e.a===i)))
function claimValidate(book){
 const seen=new Set()
 const check=ok=>{if(!ok)throw Error('invalid claim')}
 const unique=id=>{check(typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)&&!seen.has(id));seen.add(id)}
 const dateOK=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&day(new Date(d+'T12:00:00'))===d
 check(book.claimVersion===undefined||book.claimVersion===1)
 check(!(book.pendingOnce||[]).some(x=>'claim' in x||'expenseId' in x))
 for(const x of book.R){
  if('expenseId' in x)unique(x.expenseId)
  if(!('claim' in x))continue
  const c=x.claim
  check(book.claimVersion===1&&c&&x.expenseId&&x.expenseId===c.expenseId&&x.c<9&&!x.history&&!x.interest&&dateOK(x.d))
  check(Number.isInteger(x.a)&&book.A[x.a]&&!book.A[x.a].removed)
  unique(c.id)
  check(Number.isSafeInteger(c.limit)&&c.limit>0&&c.limit<=x.v&&typeof c.note==='string'&&c.note.length<=60)
  check(['draft','sent','closed','rejected'].includes(c.status)&&Array.isArray(c.events))
  const open=new Map()
  let paid=0
  for(const e of c.events){
   unique(e.id)
   check(e.claimId===c.id&&Number.isInteger(e.a)&&book.A[e.a]&&!book.A[e.a].removed&&Number.isSafeInteger(e.v)&&e.v>0&&dateOK(e.d)&&e.d>=x.d)
   if('undo' in e){
    const target=open.get(e.undo)
    check(target&&target.v===e.v&&target.a===e.a&&e.d>=target.d)
    open.delete(e.undo);paid-=e.v
   }else{open.set(e.id,e);paid+=e.v}
   check(Number.isSafeInteger(paid))
  }
  check(paid>=0&&paid<=c.limit&&(!paid||c.status==='sent'||c.status==='closed'))
 }
}
function claimMake(x,v,note,sent){
 x.expenseId??=claimId()
 x.claim={id:claimId(),expenseId:x.expenseId,limit:v,note,status:sent?'sent':'draft',events:[]}
}
function claimDraftFields(){
 const c=draft.reimburse
 return '<section class="claimDraft"><label class="claimSwitch">这笔要报销<input type="checkbox" role="switch" name="reimburse" '+(c?'checked':'')+'></label>'+
 '<div class="claimOpts" '+(c?'':'hidden')+'><label>申报金额（元）<input type="number" min="0.01" max="9999999.99" step="0.01" inputmode="decimal" name="limit" value="'+(c?.limit?c.limit/100:'')+'" placeholder="留空即全额报销"></label>'+
 '<label>报销对象或备注<input name="claimNote" maxlength="60" value="'+esc(c?.note||'')+'" placeholder="选填，如公司差旅"></label>'+
 '<small>保存为待提交，到账后在钱包登记。</small></div></section>'
}
function claimDraftRead(pane){
 const field=pane.querySelector('[name=limit]')
 if(!pane.querySelector('[name=reimburse]').checked){delete draft.reimburse;return true}
 if(!field.reportValidity())return false
 draft.reimburse={limit:field.value?money(field.value):0,note:pane.querySelector('[name=claimNote]').value.trim()}
 return true
}
function claimWalletLink(){
 const n=claimRows().filter(x=>claimOpen(x.claim)).length
 return btn('报销'+(n?' · '+n:''),'claimList()','chip claimLink')
}
function claimRow(x){
 const c=x.claim,p=claimPaid(c)
 const text=claimLeft(c)?'待收 '+claimAmount(claimLeft(c)):p?'已收 '+claimAmount(p):'申报 '+claimAmount(c.limit)
 return btn('<span><b>'+esc(x.n)+'</b><small>'+x.d+' · '+esc(c.note||A[x.a].n)+'</small></span><span><b>'+text+'</b><small>'+claimStatus(c)+'</small></span>',"claimView('"+c.id+"')",'claimRow')
}
function claimList(closed=false){
 const all=claimRows(),open=all.filter(x=>claimOpen(x.claim)),done=all.filter(x=>!claimOpen(x.claim))
 const list=closed?done:open
 const tab=(name,flag,count)=>'<button type="button" aria-pressed="'+(closed===flag)+'" onclick="claimList('+flag+')">'+name+' '+count+'</button>'
 modal('报销','<div class="claimSummary"><small>待到账 · 不计入余额</small><strong>'+claimAmount(claimTotal(open))+'</strong><small>待提交 '+open.filter(x=>x.claim.status==='draft').length+' 笔</small></div>'+
 '<div class="claimTabs">'+tab('未结清',false,open.length)+tab('已结束',true,done.length)+'</div>'+
 (list.length?list.map(claimRow).join(''):'<p class="claimEmpty">'+(closed?'暂无已结束的报销':'暂无待处理的报销。可在支出中勾选「这笔要报销」，或从已有支出补记。')+'</p>')+
 btn('从已有支出添加','claimPick()','action claimAlt'))
}
function claimPick(){
 const list=R.map((x,i)=>({x,i})).filter(({x})=>!x.claim&&claimEligible(x))
 modal('选择垫付支出','<label>筛选支出<input type="search" placeholder="商家、备注或日期" id="claimSearch"></label><div id="claimPickList"></div>'+btn('返回报销','claimList()','action claimAlt'))
 const input=$('#claimSearch')
 const paint=()=>{
  const q=input.value.trim().toLowerCase()
  const rows=list.filter(({x})=>[x.n,x.d,x.merchant,x.sub].join(' ').toLowerCase().includes(q))
  $('#claimPickList').innerHTML=rows.length?rows.map(({x,i})=>btn('<span><b>'+esc(x.n)+'</b><small>'+x.d+' · '+esc(A[x.a].n)+'</small></span><b>'+claimAmount(x.v)+'</b>','claimEdit('+i+')','claimRow')).join(''):'<p class="claimEmpty">暂无符合条件的已入账支出</p>'
 }
 input.oninput=paint;paint()
}
function claimEntry(i){
 const x=R[i]
 if(x?.claim)return btn('报销进度 · '+claimStatus(x.claim),"claimView('"+x.claim.id+"')",'action claimAlt')
 return claimEligible(x)?btn('标记报销','claimEdit('+i+')','action claimAlt'):''
}
function claimShowError(msg){$('#error').textContent=msg;pulse('fail')}
function claimCommit(next,msg){
 if(!save()){claimShowError(saveError);return}
 render();next();pulse('ok')
 const info=dlg.querySelector('.claimHint')
 if(info)info.textContent=msg
}
// Use the common modal, but bind the commit to the current expense, even after save rollback.
function claimForm(title,content,label,handler){
 modal(title,content+'<button type="submit" class="primary">'+label+'</button>')
 dlg.classList.add('claimForm')
 const form=dlg.querySelector('form')
 form.onsubmit=e=>{
  e.preventDefault()
  if(!form.isConnected)return
  const err=handler(Object.fromEntries(new FormData(form)))
  if(err)claimShowError(err)
 }
}
function claimEdit(i){
 const x=R[i],c=x?.claim
 if(!claimEligible(x))return claimList()
 if(hide)return claimHidden()
 claimForm(c?'调整报销':'标记报销',
 '<p class="claimDesc">'+esc(x.n)+' · '+x.d+'<br>可报销 '+claimAmount(x.v)+'</p>'+
 '<label>申报金额（元）'+amount(c?.limit||x.v)+'</label><label>报销对象或备注<input maxlength="60" name="note" placeholder="选填" value="'+esc(c?.note||'')+'"></label>'+
 (!c||!claimPaid(c)?toggle('sent','已提交报销',c?.status==='sent'):'')+
 btn('取消',c?"claimView('"+c.id+"')":'record(2,'+i+')','action claimAlt'),'保存报销',f=>{
  const v=money(f.v),item=R[i],cur=item?.claim
  if(!claimEligible(item)||cur?.id!==c?.id||item.d!==x.d||item.v!==x.v)return '原账单已变化，请重新打开'
  if(!Number.isSafeInteger(v)||v<=0||v>item.v||cur&&v<claimPaid(cur))return '申报额不能小于已到账金额，也不能超过实际支出'
  if(cur)Object.assign(cur,{limit:v,note:f.note.trim(),status:claimPaid(cur)||f.sent?'sent':'draft'})
  else claimMake(item,v,f.note.trim(),!!f.sent)
  claimCommit(()=>claimView(item.claim.id),'已保存报销')
 })
}
function claimHidden(){modal('金额已隐藏','<p>请先在概览或钱包点眼睛显示金额，再登记或调整报销。</p>')}
function claimView(id){
 const x=claimById(id)
 if(!x)return claimList()
 const c=x.claim,p=claimPaid(c),left=claimLeft(c),i=R.indexOf(x)
 const call=(fn,more='')=>fn+"('"+id+"'"+more+")"
 const act=(t,fn,more='',cl='action claimAlt')=>btn(t,call(fn,more),cl)
 const status=(t,s,cl)=>act(t,'claimSet',",'"+s+"'",cl)
 const undone=new Set(c.events.map(e=>e.undo))
 const history=c.events.slice().reverse().map(e=>'<div class="claimEvent"><span>'+e.d+' · '+esc(A[e.a].n)+'<small>'+(e.undo?'撤销到账':undone.has(e.id)?'已撤销':'到账')+'</small></span><b>'+(e.undo?'−':'+')+claimAmount(e.v)+'</b>'+(!e.undo&&!undone.has(e.id)?act('撤销','claimUndo',",'"+e.id+"'",'chip'):'')+'</div>').join('')
 modal('报销详情','<div class="claimSummary"><small>'+claimStatus(c)+' · '+x.d+'</small><strong>'+esc(x.n)+'</strong>'+(c.note?'<small>'+esc(c.note)+'</small>':'')+'</div>'+
 '<div class="claimFacts">'+claimLine('支出金额',claimAmount(x.v))+claimLine('申报金额',claimAmount(c.limit))+claimLine('已到账',claimAmount(p))+claimLine('待到账',claimAmount(left))+claimLine('个人自付',claimAmount(x.v-p))+'</div>'+
 '<p class="claimHint" role="status">实际到账后才增加余额，不计入收入。</p>'+
 (c.status==='draft'?status('标记已提交','sent','action addTone'):'')+
 (left?act('记到账','claimReceive','','action addTone'):'')+
 (history?'<h3>到账记录</h3>'+history:'')+
 (p<c.limit?btn(c.status==='rejected'||c.status==='closed'?'重新申请':'调整报销','claimEdit('+i+')','action claimAlt'):'')+
 (left&&!p?status('标记驳回','rejected'):'')+
 (claimOpen(c)?status(p?'结束剩余报销':'取消申请','closed'):'')+
 (!p&&!claimOpen(c)?status('解除原单关联','remove','action warn'):'')+
 btn('查看原支出','record(2,'+i+')','action claimAlt')+btn('返回报销列表','claimList('+!claimOpen(c)+')','action claimAlt'))
}
function claimSet(id,state){
 const x=claimById(id),c=x?.claim
 if(!c)return
 if(state==='remove'){
  if(claimPaid(c)||claimOpen(c))return
  modal('解除报销关联？','<p>将移除这张已结束的申请及其撤销记录，保留原支出，账户余额不变。</p>'+btn('确认解除',"claimRemove('"+id+"')",'action warn')+btn('取消',"claimView('"+id+"')",'action claimAlt'));return
 }
 if(state==='sent'&&c.status!=='draft'||state==='rejected'&&(claimPaid(c)||!claimLeft(c))||state==='closed'&&!claimOpen(c)||!['sent','rejected','closed'].includes(state))return
 c.status=state
 claimCommit(()=>claimView(id),'状态已更新，余额未变动')
}
function claimRemove(id){
 const x=claimById(id)
 if(!x||claimOpen(x.claim)||claimPaid(x.claim))return
 delete x.claim
 claimCommit(()=>claimList(),'关联已解除')
}
function claimReceive(id){
 if(hide)return claimHidden()
 const x=claimById(id)
 if(!x||!claimLeft(x.claim))return
 const left=claimLeft(x.claim)
 claimForm('登记到账','<p class="claimDesc">'+esc(x.n)+' · 待到账 '+claimAmount(left)+'</p>'+
 '<label>本次到账（元）'+amount(left)+'</label><label>收款账户'+accounts(x.a)+'</label>'+
 '<label>到账日期<input name="d" type="date" value="'+today+'" min="'+x.d+'" max="'+today+'" required></label>'+
 '<p class="claimHint">仅登记已收到的款项，支持分次到账。</p><label class="claimCheck" hidden><input type="checkbox" name="checked">已核实为另一笔到账</label>'+
 btn('取消',"claimView('"+id+"')",'action claimAlt'),'确认到账',f=>{
  const item=claimById(id),v=money(f.v),a=+f.a,d=f.d
  if(!item||!Number.isSafeInteger(v)||v<1||v>claimLeft(item.claim))return '金额必须大于零且不超过待到账金额'
  if(!d||d<item.d||d>today||!A[a]||A[a].removed||!Number.isSafeInteger(A[a].v+v))return '请核对账户和到账日期'
  const dup=R.some(y=>y.a===a&&y.d===d&&y.c>=9&&y.v===v||y.claim?.events.some(e=>!e.undo&&e.a===a&&e.d===d&&e.v===v&&!y.claim.events.some(r=>r.undo===e.id)))
  if(dup&&!f.checked){dlg.querySelector('.claimCheck').hidden=false;return '该账户当天已有同额收入或回款，请先核对，避免重复记入。'}
  item.claim.events.push({id:claimId(),claimId:id,v,a,d})
  A[a].v+=v
  claimCommit(()=>claimView(id),'已到账 '+claimAmount(v)+'，余额已更新')
 })
 const form=dlg.querySelector('form')
 form.oninput=e=>{if(e.target.name!=='checked'){form.elements.checked.checked=false;form.querySelector('.claimCheck').hidden=true}}
}
function claimUndo(id,eventId){
 const c=claimById(id)?.claim,e=c?.events.find(v=>v.id===eventId)
 if(!e||e.undo||c.events.some(v=>v.undo===eventId))return
 if(hide)return claimHidden()
 claimForm('撤销这笔到账？','<p class="claimDesc">'+esc(A[e.a].n)+' 将扣回 '+claimAmount(e.v)+'，本笔重新计入待到账。仅用于纠正误记。</p>'+
 btn('取消',"claimView('"+id+"')",'action claimAlt'),'确认撤销',()=>{
  const claim=claimById(id)?.claim
  if(!claim||claim.events.some(v=>v.undo===eventId)||e.d>today||!Number.isSafeInteger(A[e.a].v-e.v))return '请重新核对到账记录'
  claim.events.push({id:claimId(),claimId:id,d:today,a:e.a,v:e.v,undo:e.id})
  claim.status='sent';A[e.a].v-=e.v
  claimCommit(()=>claimView(id),'已撤销，账户余额已恢复')
 })
}
function claimReport(rs,out){
 const affected=rs.filter(x=>x.claim)
 let received=0
 for(const x of claimRows())for(const e of x.claim.events)if(e.d.startsWith(month+'-'))received+=e.undo?-e.v:e.v
 if(!affected.length&&!received)return ''
 const self=out-affected.reduce((n,x)=>n+claimPaid(x.claim),0)
 return '<div class="claimReport">'+claimLine('个人自付',claimAmount(self))+claimLine('本月报销净到账',claimAmount(received))+'<small>自付按支出月扣除截至目前已收报销。到账按收款月统计，扣除当月撤销，不计入收入。</small></div>'
}
