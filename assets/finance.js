// Ledger values are integer fen. Refunds reduce the original expense.
const refunded=x=>(x.refunds||[]).reduce((sum,r)=>sum+r.v,0)
function refundMenu(i){
 const x=R[i],history=x.refunds||[]
 modal('原单退款',row('<b>'+esc(x.n)+'</b>',esc(A[x.a].n))+
 '<p class="planNote">原价 ¥'+fmt(x.v+refunded(x))+' · 已退 ¥'+fmt(refunded(x))+'<br>'+(x.history?'历史退款只冲减原月支出，不改变当前余额。':'退款回到原账户，冲减原消费月份的支出。')+'</p>'+
 history.map(r=>row(r.d,'已退 ¥'+fmt(r.v))).join('')+
 (x.v?'<label>本次退款（最多 ¥'+fmt(x.v)+'）'+amount(x.v)+'</label><label>到账日<input type="date" name="d" min="'+x.d+'" max="'+today+'" value="'+today+'" required></label>':'<h3>已全额退款</h3>')+
 (history.length?btn('撤销最近一笔退款','undoRefund('+i+')','action warn'):'')+
 btn('返回账单','record(2,'+i+')','action'),x.v?f=>{
  const v=money(f.v),item=R[i]
  if(item.claim&&v>item.v-item.claim.limit)return '退款后支出将低于报销金额，请先核对回款并调整申请。'
  if(v<1||v>item.v)return '请检查退款金额'
  ;(item.refunds??=[]).push({v,d:f.d})
  item.v-=v;if(!item.history)A[item.a].v+=v
 }:null)
}
function undoRefund(i){
 const x=R[i],r=x.refunds.pop()
 if(!x.refunds.length)delete x.refunds
 x.v+=r.v;if(!x.history)A[x.a].v-=r.v
 if(save()){dlg.close();render();toast('已撤销退款')}else $('#error').textContent=saveError
}
function refundedEntry(i){
 const x=R[i]
 modal(esc(x.n),'<p>'+x.d+' · '+esc(A[x.a].n)+'</p>'+row('原价','¥'+fmt(x.v+refunded(x)))+row('已退','¥'+fmt(refunded(x)))+row('实际支出',big(x.v))+
 claimEntry(i)+btn('查看退款或继续退款','refundMenu('+i+')','action addTone')+'<small>如需修改原单，请先撤销关联退款。</small>')
}
function newSplit(){
 modal('新增分期','<p class="planNote">填写还没还的部分。建立分期只增加待还本金，不会往钱包里加钱。已计入信用卡欠款的本金请勿重复填写。</p>'+
 '<input required name="n" maxlength="22" placeholder="如 相机分期"><label>剩余本金（元）'+amount()+'</label><div class="pair"><label>剩余期数<input required type="number" name="count" value="12" min="1" max="360"></label><label>剩余总利息（元）<input required type="number" name="fee" min="0" max="999999" step=".01" value="0"></label></div><label>下次还款日<input name="next" type="date" required value="'+today+'" max="9900-12-31"></label><label>还款账户'+accounts(2)+'</label><small>按月均摊，尾差自动分配。每期手动确认后才扣余额，只有利息计入支出。</small>',f=>{
 const v=money(f.v),count=+f.count
 if(!f.n.trim()||v<count)return '请填写名称，每期本金至少 0.01 元'
 loans.push({n:f.n.trim(),t:1,v,count,fee:money(f.fee),a:+f.a,d:today,first:f.next,paid:[]});side=1
 })
}
function splitPart(l,k=l.paid.length){
 const share=v=>Math.round(v*(k+1)/l.count)-Math.round(v*k/l.count)
 const [y,m,d]=l.first.split('-').map(Number)
 return {v:share(l.v),fee:share(l.fee),d:day(new Date(y,m-1+k,Math.min(d,new Date(y,m+k,0).getDate())))}
}
function splitCard(l,i){
 const k=l.paid.length,p=splitPart(l),left=outstanding(l)
 return '<section class="glass box">'+row('<b>'+esc(l.n)+'</b>','<small>分期 · 已还 '+k+'/'+l.count+'</small>')+
 '<div class="line">'+row('剩余本金','<b>¥'+fmt(left)+'</b>')+'</div>'+bar(100*k/l.count,'#396de6')+
 '<p class="planNote">剩余利息 ¥'+fmt(l.fee-l.paid.reduce((s,t)=>s+t.fee,0))+(left?'<br>下期 '+p.d+' · ¥'+fmt(p.v+p.fee):' · 已结清')+'</p>'+
 row(btn('分期明细','splitInfo('+i+')','chip'),left?btn('记还款','paySplit('+i+')','chip'):'')+'</section>'
}
function splitInfo(i){
 const l=loans[i]
 modal(esc(l.n),'<p>本金 ¥'+fmt(l.v)+' · 总利息 ¥'+fmt(l.fee)+'</p>'+
 btn(l.paid.length?'撤销最近一次还款':'移除分期','undoLoan('+i+')','action warn')+
 Array.from({length:l.count},(_,k)=>{
  const paid=l.paid[k],p=paid||splitPart(l,k)
  return '<div class="entry"><div>第 '+(k+1)+' 期 · '+(paid?'已还':'待还')+'<small>'+p.d+' · 利息 ¥'+fmt(p.fee)+'</small></div><b>¥'+fmt(p.v+p.fee)+'</b></div>'
 }).join(''))
}
function paySplit(i){
 const l=loans[i],p=splitPart(l)
 modal('确认第 '+(l.paid.length+1)+' 期还款',big(p.v+p.fee)+'<p>本金 ¥'+fmt(p.v)+' · 利息 ¥'+fmt(p.fee)+'</p><label>付款账户'+accounts(l.a)+'</label><label>还款日期<input name="d" type="date" required value="'+today+'" max="'+today+'" min="'+(l.paid.at(-1)?.d||'1900-01-01')+'"></label>',f=>{
 const a=+f.a,id=crypto.randomUUID()
 A[a].v-=p.v+p.fee
 loans[i].paid.push({...p,d:f.d,a,id})
 if(p.fee)R.unshift({a,d:f.d,n:l.n+' · 分期利息',v:p.fee,c:3,sub:'',interest:id})
 if(!outstanding(loans[i]))side=0
 })
}
function reverseSplit(i){
 const l=loans[i],p=l.paid.pop()
 if(p){
  A[p.a].v+=p.v+p.fee
  R=R.filter(x=>x.interest!==p.id);side=1
 }else loans.splice(i,1)
 if(!save())return $('#error').textContent=saveError
 dlg.close();render()
}

function parseBackup(raw){
 const check=v=>{if(!v)throw Error('invalid backup')}
 // Android's native reader, unlike File.text(), can keep the UTF-8 BOM.
 let b=JSON.parse(raw.replace(/^\uFEFF/,''),(k,v)=>{
  check(!['__proto__','constructor','prototype'].includes(k))
  return v
 })
 if(b.format==='jianji-claims-1'){check(b.ledger?.claimVersion===1);b=b.ledger}
 claimValidate(b)
 const cents=v=>Number.isSafeInteger(v)&&v>=0
 const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>='1000-01-01'&&day(fromKey(d))===d
 const name=n=>typeof n==='string'&&n.trim().length>0
 const account=a=>Number.isInteger(a)&&a>=0&&a<b.A.length
 const cat=c=>Number.isInteger(c)&&c>=0&&c<cats.length
 const transaction=x=>account(x.a)&&date(x.d)&&cents(x.v)
 check(b.dimVersion===1&&cents(b.budget)&&b.budget>0&&[b.A,b.R,b.quick,b.extras,b.loans,b.plans].every(Array.isArray)&&b.A.length>=1)
 if(b.pendingOnce===undefined)b.pendingOnce=[]
 check(Array.isArray(b.pendingOnce)&&b.pendingOnce.every(x=>transaction(x)&&!b.A[x.a].removed&&x.v>0&&cat(x.c)&&name(x.n)&&!x.plan&&!x.interest&&!x.history&&!x.refunds&&(x.batch==null||Number.isSafeInteger(x.batch)&&x.batch>0)))
 if(b.moves===undefined)b.moves=[]
 check(Array.isArray(b.moves)&&b.moves.every(t=>transaction(t)&&t.v>0&&account(t.b)&&t.b!==t.a&&typeof t.note==='string'&&
  (t.voided===undefined||typeof t.voided==='boolean')))
 check(b.A.some(a=>!a.removed)&&b.quick.every(q=>!b.A[q[2]]?.removed)&&b.plans.every(p=>!b.A[p.a]?.removed))
 checkExtra(b.extras)
 for(const a of b.A)check(name(a.n)&&name(a.t)&&Number.isSafeInteger(a.v)&&cents(a.due))
 for(const x of b.R){
  check(transaction(x)&&cat(x.c)&&name(x.n))
  if(x.claim)check(x.d<=today&&x.claim.events.every(e=>e.d<=today))
  if(x.batch!=null)check(Number.isSafeInteger(x.batch)&&x.batch>0&&x.batch<8640000000000000&&!x.plan&&!x.interest&&(x.history||x.c<9||x.batchEdited===true))
  if(x.history){
   // Earlier XLS imports could leave a whitespace-only account name.
   if(typeof x.origin==='string'&&!x.origin.trim())x.origin='未标账户'
   check(x.history===true&&name(x.origin)&&name(x.sourceKey))
  }
  if(x.refunds!=null)check(Array.isArray(x.refunds)&&(!x.refunds.length||x.c<9)&&x.refunds.every(r=>date(r.d)&&r.d>=x.d&&cents(r.v)&&r.v>0))
  if(x.plan)check(name(x.plan)&&date(x.scheduled)&&(!x.rate||Number.isFinite(x.rate)))
 }
 for(const [c,v,a,n,s,meta] of b.quick){
  check(cat(c)&&account(a)&&name(n)&&cents(v)&&v>0)
  check(s==null||typeof s==='string')
  if(meta)check(typeof meta==='object'&&Object.keys(meta).every(k=>dims.includes(k)&&typeof meta[k]==='string'))
 }
 const ids=new Set()
 for(const p of b.plans){
  check(name(p.id)&&!ids.has(p.id)&&name(p.n)&&account(p.a)&&cat(p.c)&&p.c<9&&cents(p.v)&&p.v>0&&date(p.next)&&p.next>='1900-01-01'&&p.next<'9999'&&['m','q','w','y'].includes(p.freq)&&Number.isInteger(p.anchor)&&p.anchor>=1&&p.anchor<=31&&(!p.rate||Number.isFinite(p.rate)))
  ids.add(p.id)
 }
 const interest=new Map()
 for(const l of b.loans){
  check(transaction(l)&&name(l.n)&&[1,-1].includes(l.t)&&(!l.end||date(l.end))&&Array.isArray(l.paid)&&l.paid.every(transaction)&&outstanding(l)>=0)
  if(!l.count)continue
  check(l.t===1&&Number.isInteger(l.count)&&l.count>0&&l.count<=360&&l.count<=l.v&&l.paid.length<=l.count&&date(l.first)&&cents(l.fee))
  l.paid.forEach((p,k)=>{
   const part=splitPart(l,k)
   check(name(p.id)&&p.fee===part.fee&&p.v===part.v&&!interest.has(p.id))
   if(p.fee)interest.set(p.id,p)
  })
 }
 for(const r of b.R)if(r.interest){
  const p=interest.get(r.interest)
  check(p&&p.fee===r.v&&p.a===r.a&&p.d===r.d&&!r.refunds?.length)
  interest.delete(r.interest)
 }
 check(!interest.size)
 // Keep optional text fields as plain strings, even for hand-edited files.
 for(const x of [...b.R,...b.plans,...b.loans,...b.pendingOnce]){
  for(const k of ['sub','time','food','tags','channel','merchant','note'])check(x[k]==null||typeof x[k]==='string')
  if(x.usd!=null)check(cents(x.usd))
  if(x.jpy!=null)check(cents(x.jpy)&&!(x.usd&&x.jpy))
 }
 b.budgetHistory=budgetSeries(b)
 if(!safeBookAmounts(b))throw Error('unsafe-total')
 return b
}
const recoveryKey='jianji-before-import'
let pendingBackup=null,previewBase
function clearBackupPreview(){pendingBackup=null;previewBase=undefined}
dlg.addEventListener('close',()=>{if(!dlg.open)clearBackupPreview()})
function pickBackup(){if(window.Duck)return Duck.importJson();
 const input=document.createElement('input')
 input.type='file';input.accept='.json,application/json'
 input.onchange=async()=>{
  const f=input.files[0]
  if(!f)return
  try{
   if(f.size>backupLimit){$('#error').textContent='备份超过 10 MiB，未改动原账本。';return}
   previewBackup(await f.text())
  }catch{$('#error').textContent='无法读取文件，请检查文件权限或重新选择。'}
 }
 input.click()
}
function previousBook(){
 try{
  const raw=storageForBook().getItem(recoveryKey)
  if(raw)return previewBackup(raw,true)
 }catch{$('#error').textContent='无法读取回退副本，请检查存储权限。';return}
 $('#error').textContent='本机没有可找回的账本。'
}
function previewBackup(raw,previous=false){
 clearBackupPreview()
 try{pendingBackup=parseBackup(raw)}catch(err){
  if(err.message==='unsafe-total'){pendingBackup=null;$('#error').textContent='金额合计超出安全范围，未替换账本。';return}
  pendingBackup=null;$('#error').textContent='备份格式不兼容或数据不完整，原账本未改动。';return
 }
 previewBase=diskBook
 const b=pendingBackup
 let first='',last='',current=''
 for(const x of b.R){if(!first||x.d<first)first=x.d;if(x.d>last)last=x.d}
 for(const x of R)if(x.d>current)current=x.d
 const span=first===last?last:first+' 至 '+last
 const caution=R.length&&!last?'这份备份没有收支，恢复会清空当前流水。':current>last?'本机最新流水为 '+esc(current)+'，晚于这份备份。':''
 modal(previous?'核对回退副本':'核对备份',(caution?'<p class="warn">'+caution+'</p>':'')+
 (span?'<p class="planNote">备份流水日期 · '+span+'</p>':'')+
 box(row('账户',b.A.filter(a=>!a.removed).length+' 个')+row('收支',b.R.length+' 笔')+claimLine('报销',b.R.filter(x=>x.claim).length+' 笔')+row('待扣 / 待收',b.pendingOnce.length+' 笔')+row('转账记录',b.moves.length+' 笔')+row('定期扣款',b.plans.length+' 项')+row('借款与分期',b.loans.length+' 笔'))+
 '<p class="planNote">恢复会替换本机当前的 '+R.length+' 笔收支，不会合并。替换前会留一份本机副本，覆盖上次回退副本。到期账单会自动补记。</p>'+
 btn('先导出当前账本','exportBook()','action')+btn('取消','dataMenu()','action')+btn('确认替换并恢复','restoreBook()','action warn'))
}
function blankPreview(){
 pendingBackup=null
 previewBase=diskBook
 modal('新建空白账本？','<p class="planNote">新账本保留预算与分类，现金、银行卡、支付宝、微信的余额从零开始。</p>'+
 box(row('当前收支',R.length+' 笔')+row('转账记录',moves.length+' 笔')+row('账户',liveAccounts().length+' 个')+row('借款与定期扣款',(loans.length+plans.length)+' 项'))+
 '<p class="planNote">确认会替换整个账本，包括自己记的账和随手记。本机只保留上一次替换前的副本，会覆盖更早的副本。建议先导出备份。</p>'+
 btn('导出当前账本','exportBook()','action')+btn('取消','dataMenu()','action')+btn('确认替换为新账本','startBlank()','action warn'))
}
function startBlank(){
 const accounts=['现金','银行卡','支付宝','微信'].map((n,i)=>({n,t:['现金','储蓄卡','钱包','钱包'][i],v:0,due:0}))
 pendingBackup={A:accounts,R:[],quick:[],moves:[],plans:[],loans:[],pendingOnce:[],budget,budgetHistory:budgetSeries({budget}),extras,dimVersion}
 restoreBook(true)
}
// Compare the ledger, ignoring local display preferences and JSON key order.
// A second import of the same file must not overwrite the only rollback copy.
function sameLedger(b){
 function equal(x,y){
  if(x===y)return true
  if(!x||!y||typeof x!=='object'||typeof y!=='object'||Array.isArray(x)!==Array.isArray(y))return false
  if(Array.isArray(x))return x.length===y.length&&x.every((v,i)=>equal(v,y[i]))
  const keys=Object.keys(x).filter(k=>x[k]!==undefined)
  return keys.length===Object.keys(y).length&&keys.every(k=>Object.hasOwn(y,k)&&equal(x[k],y[k]))
 }
 return Object.entries({budget,budgetHistory,dimVersion,A,R,moves,quick,extras,loans,plans,pendingOnce}).every(([k,v])=>equal(v,b[k]))
}
function restoreBook(blank=false){
 if(!writerReady)return toast('只读页面不能恢复，请关闭其他页面后刷新。')
 if(readError)return toast('当前账本未完整读取，已停止替换。请先检查存储权限。')
 if(!pendingBackup)return
 let prior,raw
 try{
  if(previewBase!==diskBook||storageForBook().getItem('duckV2')!==diskBook){$('#error').textContent='核对期间账本已更新，请重新打开账本后再核对。';return}
  prior=storageForBook().getItem(recoveryKey)
  if(sameLedger(pendingBackup)){
   if(prior===null)storageForBook().setItem(recoveryKey,serializeBook())
   clearBackupPreview();dlg.close();toast('账本内容相同，已保留当前账本和回退副本。');return
  }
  raw=JSON.stringify({...pendingBackup,hide})
  storageForBook().setItem(recoveryKey,serializeBook())
 }catch{
  $('#error').textContent='无法留存原账本，已停止恢复。';return
 }
 readBook(raw)
 if(!save()){
  try{if(prior===null)storageForBook().removeItem(recoveryKey);else storageForBook().setItem(recoveryKey,prior)}catch{saveError+=" 回退副本未能复原，请先导出当前账本。"}
  $('#error').textContent=saveError;return
 }
 clearBackupPreview();loadExtra();opened.clear();recentQuick=null
 delete prefs.pins;persist();go(0)
 if(!saveError)toast(blank?'已新建空白账本':'已恢复账本')
}

window.duckImportChunks=function(){
 let blocks=[],offset=0
 try{
  for(;;){
   const part=Duck.backupPart(offset)
   if(!part)break
   blocks.push(part);offset+=part.length
   if(offset>backupLimit)throw Error()
  }
  if(!offset)throw Error()
  previewBackup(blocks.join(''))
 }catch{toast('读取备份失败，原账本未改动。')}
 finally{Duck.endImport()}
}
