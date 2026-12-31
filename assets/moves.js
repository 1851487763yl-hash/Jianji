// Transfers are one event with two balance changes. Never add either leg to R.
function transfer(){
 if(liveAccounts().length<2)return modal('转账需要两个账户',accountActions(sel,false))
 compose(sel);mode(2)
}
function setMoveMode(on){
 const inputs=$('.inputs'),source=inputs.querySelector('[name=a]'),keys=$('.keys')
 inputs.classList.toggle('moving',on)
 keys.classList.toggle('moving',on)
 if(!on)return
 const from=+source.value,to=otherAccount(from)
 if(to==null){
  keys.innerHTML='<p class="planNote">转账需要两个账户，请先在钱包添加账户。</p>'
  return
 }
 const field=(i,name,label)=>'<div class="moveField"><small>'+label+'</small>'+accounts(i,name)+'</div>'
 keys.innerHTML='<div class="movePair">'+field(from,'from','转出账户')+
 '<button type="button" aria-label="互换账户" class="round reverse">'+I('swap')+'</button>'+
 field(to,'to','转入账户')+'</div><small>只调整两个账户的余额，不计入收支。</small>'
 const left=keys.querySelector('[name=from]'),right=keys.querySelector('[name=to]')
 function paint(a,b){
  for(const [field,i] of [[left,a],[right,b],[source,a]]){
   field.value=i
   const trigger=field.nextElementSibling
   trigger.querySelector(':scope > span').textContent=A[i].n
   if(field!==source){
    trigger.setAttribute('aria-label',(field===left?'转出':'转入')+'账户，'+A[i].n)
    trigger.querySelector('.brand')?.remove()
    trigger.insertAdjacentHTML('afterbegin',brand(i).split('<b>')[0]+'</div>')
   }
  }
  draft.from=a;draft.to=b
 }
 left.onchange=()=>paint(+left.value,left.value===right.value?draft.from:+right.value)
 right.onchange=()=>paint(left.value===right.value?draft.to:+left.value,+right.value)
 keys.querySelector('.reverse').onclick=()=>paint(+right.value,+left.value)
 paint(from,to)
}
function moveFunds(a,b,v,sign){
 const debit=A[a].v-sign*v,credit=A[b].v+sign*v
 if(!Number.isSafeInteger(debit)||!Number.isSafeInteger(credit))return false
 A[a].v=debit;A[b].v=credit
 return true
}
function postMove(f,v){
 const a=+f.get('from'),b=+f.get('to'),d=f.get('d'),note=f.get('n').trim()
 if(!f.has('from')||!f.has('to')||a===b||![a,b].every(i=>liveAccounts().includes(i)))return '请选择两个不同的可用账户'
 if(!d||d<'1000-01-01'||d>today||day(fromKey(d))!==d)return '请选择今天或以前的转账日期'
 if(!Number.isSafeInteger(v)||v<1||!moveFunds(a,b,v,1))return '请检查转账金额'
 moves.unshift({a,b,d,v,note})
}
function moveTitle(t){
 return esc(A[t.a].n)+' → '+esc(A[t.b].n)
}
function moveHistory(limit=16){
 const list=moves.map((t,i)=>({t,i})).sort((a,b)=>b.t.d.localeCompare(a.t.d))
 modal('转账记录','<p class="planNote">仅调整钱包余额，不计入收支。旧版转账没有保存明细。</p>'+
 (list.length?'<div class="moveList">'+list.slice(0,limit).map(({t,i})=>
 btn('<span><b>'+moveTitle(t)+'</b><small>'+t.d+(t.note?' · '+esc(t.note):'')+'</small></span><span>¥'+fmt(t.v)+'<small>'+(t.voided?'已撤销':'查看 ›')+'</small></span>','moveDetail('+i+')','moveItem'+(t.voided?' voided':''))).join('')+'</div>':box('还没有转账记录'))+
 (list.length>limit?btn('显示更多','moveHistory('+(limit+32)+')','action'):''))
}
function moveDetail(i){
 const t=moves[i],blocked=A[t.a].removed||A[t.b].removed
 modal(t.voided?'转账已撤销':'转账详情',box('<b>'+moveTitle(t)+'</b>'+big(t.v)+'<small>'+t.d+(t.note?' · '+esc(t.note):'')+'</small>')+
 (!t.voided?'<p class="planNote">'+(blocked?'请先恢复已删除的账户，再撤销转账。':'撤销后，'+esc(A[t.a].n)+' 加回 ¥'+fmt(t.v)+'，'+esc(A[t.b].n)+' 扣除 ¥'+fmt(t.v)+'。请核对之后是否手动调过余额。')+'</p>':'')+
 btn('返回记录','moveHistory()','action')+
 (!t.voided&&!blocked?btn('确认撤销这笔转账','reverseMove('+i+')','action warn'):''))
}
function reverseMove(i){
 const t=moves[i]
 if(!t||t.voided||A[t.a].removed||A[t.b].removed)return
 if(!moveFunds(t.a,t.b,t.v,-1))return $('#error').textContent='余额超出范围，撤销失败'
 t.voided=true
 if(!save())return $('#error').textContent=saveError
 render();moveHistory();toast('已撤销转账')
}
