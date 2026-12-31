// Validate the candidate before replacing the last committed snapshot.
function safeBookAmounts(b){
 const ok=Number.isSafeInteger
 let positive=0,negative=0,income=0,expense=0,dueTotal=0
 for(const a of b.A){
  if(!ok(a.v)||!ok(a.due)||!ok(dueTotal+=a.due))return false
  if(a.removed)continue
  if(a.v>0?!ok(positive+=a.v):!ok(negative+=a.v))return false
 }
 for(const list of [b.R,b.pendingOnce||[]]){
  for(const x of list){
   if(!ok(x.v)||x.v<0)return false
   if(x.c>=9?!ok(income+=x.v):!ok(expense+=x.v))return false
   let gross=x.v
   for(const r of x.refunds||[])if(!ok(r.v)||!ok(gross+=r.v))return false
  }
 }
 return ok(b.budget)&&ok(b.budget-expense)&&ok(dueTotal-negative)
}
const backupLimit=10*1024*1024
let writerReady=true
function startLedger(start){
 if(example||!navigator.locks)return start()
 writerReady=false
 let release,started=false
 const once=()=>{if(!started){started=true;start()}}
 function acquire(){
  navigator.locks.request('jianji-duckV2-writer',{ifAvailable:true},lock=>{
   if(!lock){once();toast('其他页面正在使用账本。本页只读，请关闭另一页后刷新。',6000);return}
   writerReady=true
   return new Promise(resolve=>{release=resolve;once()})
  }).catch(()=>{writerReady=false;once();toast('无法取得账本写入权限，请刷新。')})
 }
 addEventListener('pagehide',()=>{writerReady=false;release?.()})
 addEventListener('pageshow',e=>{if(e.persisted)acquire()})
 acquire()
}

// Only record known effective months. Never infer a limit for older receipts.
function budgetSeries(book){
 const history=book.budgetHistory
 if(history===undefined)return {[today.slice(0,7)]:book.budget}
 if(!history||typeof history!=='object'||Array.isArray(history))throw Error('budget history')
 const keys=Object.keys(history).sort()
 if(!keys.length||keys.some(k=>!/^\d{4}-(0[1-9]|1[0-2])$/.test(k)||!Number.isSafeInteger(history[k])||history[k]<=0))throw Error('budget history')
 if(history[keys.at(-1)]!==book.budget)throw Error('budget mismatch')
 return history
}
function limitFor(key){
 const start=Object.keys(budgetHistory).sort().reverse().find(k=>k<=key)
 return start?budgetHistory[start]:null
}
function changeLimit(v){
 const key=today.slice(0,7)
 if(!Number.isSafeInteger(v)||v<=0)return '请填写有效预算'
 if(Object.keys(budgetHistory).some(k=>k>key))return '有更晚的预算记录，请检查系统日期'
 budget=v;budgetHistory[key]=v
}
