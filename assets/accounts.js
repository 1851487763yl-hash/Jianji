// Keep original array positions because existing transactions reference them.
function liveAccounts(){return A.map((a,i)=>i).filter(i=>!A[i].removed)}
function otherAccount(i){return liveAccounts().find(k=>k!==i)}
function accountActions(i,allowDelete=true){
 const count=A.filter(a=>a.removed).length
 return '<div class="accountActions">'+btn('＋ 新增账户','account(-1)','action addTone')+
 (count?btn('恢复已删除账户 · '+count,'restoreAccounts()','action'):'')+
 (allowDelete?btn('删除账户','reviewRemoval('+i+')','action warn'):'')+'</div>'
}
function reviewRemoval(i){
 if(claimTargets(i))return modal('账户关联了报销','<p>此账户有垫付或收款记录，请保留账户以便对账。</p>'+btn('查看报销','claimList()','action claimAlt'))
 const a=A[i],targets=liveAccounts().filter(k=>k!==i)
 if(!a||a.removed)return
 if(!targets.length)return modal('保留一个记账账户','<p>这是最后一个账户。请先新增或恢复一个账户，再删除它。</p>'+accountActions(i,false))
 const shortcuts=quick.filter(x=>x[2]===i),subscriptions=plans.filter(s=>s.a===i)
 const waiting=pendingOnce.filter(x=>x.a===i).length,linked=shortcuts.length+subscriptions.length+waiting
 modal('删除「'+esc(a.n)+'」？','<p class="planNote">余额 ¥'+fmt(a.v)+' 将移出净资产，手动待扣金额也会隐藏。保留 '+R.filter(x=>x.a===i).length+' 笔历史账单，可在其他账户的编辑页恢复。</p>'+
 (linked?'<label>'+shortcuts.length+' 个随手记、'+subscriptions.length+' 项定期扣款、'+waiting+' 笔待扣或待收改用<select name="replacement"><option value="">请选择接替账户</option>'+targets.map(k=>'<option value="'+k+'">'+esc(A[k].n)+'</option>').join('')+'</select></label><small>只更改今后的记账账户。恢复时不会自动改回。</small>':'')+
 btn('取消','account('+i+')','action')+btn('确认删除','removeAccount('+i+')','action warn'))
}
function removeAccount(i){if(claimTargets(i))return reviewRemoval(i)
 const targets=liveAccounts().filter(k=>k!==i)
 if(!targets.length||!A[i]||A[i].removed)return
 const field=dlg.querySelector('[name=replacement]')
 if(quick.some(q=>q[2]===i)||plans.some(p=>p.a===i)||pendingOnce.some(p=>p.a===i)){
  if(!field?.value||!targets.includes(+field.value))return $('#error').textContent='请先选择接替账户'
  const conflict=plans.find(p=>p.a===i&&!p.off&&plans.some(t=>t.a===+field.value&&!t.off&&t.n===p.n&&t.next===p.next))
  if(conflict)return $('#error').textContent='接替账户在 '+conflict.next+' 已有「'+conflict.n+'」，请先核对定期扣款或换一个账户。'
  for(const q of quick)if(q[2]===i)q[2]=+field.value
  for(const p of [...plans,...pendingOnce])if(p.a===i)p.a=+field.value
 }
 A[i].removed=true
 if(!save())return $('#error').textContent=saveError
 revealed=sel=-1;opened.clear();recentQuick=null
 dlg.close();render();toast('已删除账户，历史账单已保留')
}
function restoreAccounts(){
 modal('恢复已删除账户','<p class="planNote">恢复后，余额会重新计入净资产。已改用其他账户的扣款和随手记保持不变。</p>'+
 A.map((a,i)=>a.removed?btn(row('<b>'+esc(a.n)+'</b>','<span>恢复</span>')+'<small>'+esc(a.t)+' · ¥'+fmt(a.v)+'</small>','restoreAccount('+i+')','action'):'').join(''))
}
function restoreAccount(i){
 if(!A[i]?.removed)return
 delete A[i].removed
 if(!save())return $('#error').textContent=saveError
 dlg.close();sel=i;revealed=-1;render();toast('已恢复账户')
}
