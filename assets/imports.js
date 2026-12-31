// Different services may describe the same payment differently. Flag a match
// for review only, never erase or merge a record solely because it looks similar.
function paymentKey(x){
 if(!x.time||!x.d)return ''
 return [x.d,x.time.slice(0,5),x.c>=9?'in':'out',x.v+refunded(x)].join('|')
}
function scanMatch(x,i){
 if(!x.d||!x.v)return ''
 const key=paymentKey(x)
 const similar=y=>y.c<9&&y.d===x.d&&(y.v===x.v||y.v+refunded(y)===x.v)&&(
  y.time&&x.time?y.time.slice(0,5)===x.time.slice(0,5):
  y.n===x.n||y.sub===x.n||!!x.sub&&x.sub===y.sub&&(!y.n||!x.n))
 const prior=R.find(similar)||pendingOnce.find(similar)||scans.slice(0,i).find(y=>y.checked&&similar(y))
 if(!prior)return ''
 return '疑似重复 · '+(key&&paymentKey(prior)===key?'同一分钟同金额':'同日同金额')+'「'+(prior.n||'未命名')+'」'
}
function nextBatch(){
 // Keep IDs unique even if two imports happen within a millisecond.
 const used=new Set([...R,...pendingOnce].map(x=>x.batch))
 let id=Date.now()
 while(used.has(id))id++
 return id
}
function batchDate(id){
 const d=new Date(id)
 return day(d)+' '+[d.getHours(),d.getMinutes(),d.getSeconds()].map(n=>String(n).padStart(2,'0')).join(':')
}
function canRevert(x){
 return !x.claim&&!x.batchEdited&&!x.refunds?.length&&!x.plan&&!x.interest&&(x.history||!A[x.a].removed)
}
function importHistory(){
 const groups=new Map()
 for(const x of [...R,...pendingOnce])if(x.batch){
  if(!groups.has(x.batch))groups.set(x.batch,[])
  groups.get(x.batch).push(x)
 }
 const list=[...groups].sort((a,b)=>b[0]-a[0])
 modal('导入记录','<p class="planNote">仅显示新版导入且仍有账单的批次。已修改或有退款的账单会保留。</p>'+
 (list.length?'<div class="moveList">'+list.map(([id,items])=>
 btn('<span><b>'+(items[0].history?'XLS 旧账':'截图记账')+' · '+items.length+' 笔</b><small>'+batchDate(id)+'</small></span><span>查看 ›</span>','batchInfo('+id+')','moveItem')).join('')+'</div>':box('暂无可查看的导入记录'))+
 btn('返回数据','dataMenu()','action'))
}
function batchInfo(id){
 const rows=[...R,...pendingOnce].filter(x=>x.batch===id),eligible=rows.filter(canRevert)
 if(!rows.length)return importHistory()
 const changed=rows.length-eligible.length
 modal(rows[0].history?'XLS 旧账':'截图记账','<p class="planNote">'+batchDate(id)+' · 现有 '+rows.length+' 笔</p>'+
 box(row('净支出','¥'+fmt(total(rows.filter(x=>!pendingOnce.includes(x)))))+(rows.some(x=>x.c>=9)?row('收入','¥'+fmt(total(rows,true))):''))+
 (changed?'<p class="planNote">有 '+changed+' 笔已编辑、关联退款或付款账户已删除，撤销时会保留。</p>':'')+
 (eligible.length?btn('撤销导入 · '+eligible.length+' 笔','confirmBatchUndo('+id+')','action warn'):'')+
 btn('返回导入记录','importHistory()','action')+entries(rows.filter(x=>!pendingOnce.includes(x)))+onceList(rows.filter(x=>pendingOnce.includes(x))))
}
function confirmBatchUndo(id){
 const rows=[...R,...pendingOnce].filter(x=>x.batch===id&&canRevert(x))
 if(!rows.length)return importHistory()
 const byAccount=new Map()
 for(const x of rows)if(!x.history&&!pendingOnce.includes(x))byAccount.set(x.a,(byAccount.get(x.a)||0)+(x.c<9?x.v:-x.v))
 modal('撤销这 '+rows.length+' 笔？','<p class="planNote">只移除 '+batchDate(id)+' 导入且未修改的账单。其他批次和手记都保留。</p>'+
 box(row('支出减少','¥'+fmt(total(rows.filter(x=>!pendingOnce.includes(x)))))+(total(rows,true)?row('收入减少','¥'+fmt(total(rows,true))):''))+
 (byAccount.size?'<h3>余额变动</h3>'+[...byAccount].map(([i,v])=>row(esc(A[i].n),(v>=0?'+':'−')+'¥'+fmt(Math.abs(v)))).join(''):'<p>钱包余额不变。</p>')+
 btn('返回核对','batchInfo('+id+')','action')+btn('确认撤销','undoBatch('+id+')','action warn'))
}
function undoBatch(id){
 if(!Number.isSafeInteger(id)||id<1)return
 const drop=new Set([...R,...pendingOnce].filter(x=>x.batch===id&&canRevert(x)))
 if(!drop.size)return importHistory()
 for(const x of drop)if(!pendingOnce.includes(x))apply(x,-1)
 pendingOnce=pendingOnce.filter(x=>!drop.has(x))
 R=R.filter(x=>!drop.has(x))
 dropUnusedArchive(id)
 if(!save())return $('#error').textContent=saveError
 if(sel>=A.length)sel=-1
 dlg.close();render();toast('已撤销 '+drop.size+' 笔导入记录')
}

// Only add a local clock time when recording the current day. A backdated
// meal should not acquire the time at which the user entered it.
function entryTime(date){
 const now=new Date()
 return day(now)===date?now.toTimeString().slice(0,5):''
}
function dropUnusedArchive(batch){
 const i=A.length-1,a=A[i]
 // Remove only the untouched trailing placeholder that this batch created.
 // All other account indices must remain stable for old receipts and pins.
 if(!a.archive||a.createdByBatch!==batch||a.removed||a.v||a.due||a.bank||a.n!=='历史账单'||a.t!=='导入记录'||liveAccounts().length<2)return
 if(claimTargets(i)||R.some(x=>x.a===i)||moves.some(x=>x.a===i||x.b===i)||quick.some(q=>q[2]===i)||plans.some(p=>p.a===i)||pendingOnce.some(p=>p.a===i)||
    loans.some(l=>l.a===i||l.paid.some(p=>p.a===i))||prefs.pins?.includes('a'+i))return
 A.pop()
}
