paths.loan='M3 7h12l-3-3M21 17H9l3 3M5 13a3 3 0 1 1-.01 0M19 5a3 3 0 1 1-.01 0'
const subs=[
[['沙县小吃','sx'],['瑞幸咖啡','lk'],['麦当劳','mc'],['早餐','🍳'],['午餐','🍱'],['晚餐','🍜'],['零食','🍪'],['饮料','🥤'],['其他餐饮','🍽️']],
[['地铁','🚇'],['公交','🚌'],['打车','🚕'],['高铁','🚄'],['骑行','🚲'],['机票','✈️']],
[['衣服','👕'],['鞋子','👟'],['数码','🎧'],['摄影器材','📷'],['护肤','🧴']],
[['日用品','🧻'],['话费','📱'],['水电','💡'],['房租','🏠'],['医疗','💊']],
[['健身卡','🏋️'],['蛋白粉','🥛'],['运动装备','🎽'],['跑步','🏃']],
[['游戏','🎮'],['电影','🎬'],['旅行','🧳'],['订阅','🎟️']],
[['基本工资','💼'],['加班费','⏰'],['奖金','🏆']],
[['兼职','🛠️'],['红包','🧧'],['利息','🪙']]]
const marks={
mc:'<path fill="#ffca13" d="M6 49C6 26 11 9 20 9Q28 9 32 26Q36 9 44 9C53 9 58 26 58 49H50C50 31 47 13 44 13S35 31 35 46H29C29 31 23 13 20 13S14 31 14 49Z"/>',
lk:'<g stroke="white" stroke-width="2.3" fill="none" stroke-linecap="round"><path d="M27 28Q16 19 17 7M22 22Q10 19 8 11M18 15L24 9M30 28Q42 18 42 6M39 17Q49 16 52 9M35 22Q33 15 34 11"/></g><path fill="white" d="M14 56Q27 42 23 34Q15 35 11 26Q20 24 26 29L33 23L43 25L44 28L57 30Q58 36 51 37L39 40Q33 43 36 58Z"/><path fill="#153d99" d="M36 29l6 1-4 2Z"/>',
sx:'<circle cx="32" cy="32" r="27" fill="#fff0cd"/><circle cx="32" cy="32" r="24" fill="#d7211c"/><text x="32" y="44" font-size="36" font-weight="900" text-anchor="middle" fill="#fff4c9" font-family="KaiTi,serif">沙</text>'}
function icon(c,s){
 if(brandAssets.has(s)){
  const src='icons/local/'+brandAssets.get(s)
  return '<span class="tile subicon localLogo"><img alt="" draggable="false" src="'+src+'"></span>'
 }
 if(serviceMarks.has(s))return serviceIcon(serviceMarks.get(s))
 const mark=distinctMarks.get(c+'/'+s)
 if(mark)return habitIcon([s,null,...mark])
 if(c===0){const h=habitPack.find(t=>t[0]===s);if(h)return habitIcon(h)}if(Object.hasOwn(brands,s)&&brands[s][0]===c){let [,file,color]=brands[s];return '<span class="tile subicon" style="background:#'+color+'"><img alt="" draggable="false" src="icons/'+file+'.svg"></span>'}let v=({'沙县小吃':'sx','麦当劳':'mc','瑞幸咖啡':'lk'})[s]||subs[c]?.find(x=>x[0]===s)?.[1];if(!v)return tile(c)
return '<span class="tile subicon '+v+'">'+(marks[v]?'<svg aria-hidden="true" viewBox="0 0 64 64" style="width:100%;height:100%;stroke:none">'+marks[v]+'</svg>':v)+'</span>'}
function options(c,s=''){
 // A historic subcategory need not still be in this version's picker.
 const known=subs[c]
 const choices=typeof s==='string'&&s&&!known.some(([n])=>n===s)?[[s],...known]:known
 return '<option value="">不细分</option>'+choices.map(([n])=>'<option value="'+esc(n)+'" '+(n===s?'selected':'')+'>'+esc(categoryLabel(c,n))+'</option>').join('')
}
function removeEntry(i){
 const x=R[i]
 if(!x)return
 if(hide||x.refunds?.length||x.interest)return record(x.a,i)
 if(x.claim)return modal('这笔支出已关联报销','<p>请先核对到账记录。已到账的支出不能直接删除，未收款的申请可取消后解除关联。</p>'+claimEntry(i))
 modal('确定删除这笔账？',row('<b style="overflow-wrap:anywhere">'+esc(x.n)+'</b>','<span style="white-space:nowrap">'+(x.c<9?'−':'+')+'¥'+fmt(x.v)+'</span>')+
  '<p class="planNote" style="overflow-wrap:anywhere">'+esc(x.d)+' · '+esc(x.origin||A[x.a].n)+'<br>'+
  (x.history?'历史记录不影响当前余额。':'余额会一起恢复。')+(x.plan?'定期扣款计划不变。':'')+'</p>'+
  btn('取消','record('+x.a+','+i+')','action')+btn('确认删除','','action warn'))
 const confirm=dlg.querySelector('button.warn')
 confirm.onclick=()=>{
  if(!confirm.isConnected||!dlg.open)return
  if(R[i]!==x)return $('#error').textContent='账单已变动，请重新核对'
  apply(x,-1)
  R.splice(i,1)
  if(!save()){
   // A rollback replaces every row. Bind any retry to the restored record.
   removeEntry(i)
   $('#error').textContent=saveError
   return
  }
  confirm.onclick=null
  const revision=committedBook
  dlg.close();render()
  if(!saveError&&revision===committedBook)offerEntryUndo(x,i)
 }
}
function offerEntryUndo(x,i){
 const revision=committedBook,rows=R,notice=$('.toast'),duration=6000
 toast('已删除 1 笔账单',duration)
 const undo=document.createElement('button')
 undo.type='button';undo.textContent='撤销'
 undo.onclick=()=>{
  if(!undo.isConnected||notice.classList.contains('hidden'))return
  // Never replace the whole ledger or reinsert into a changed book.
  if(revision!==committedBook||rows!==R)return toast('账本已变动，无法撤销')
  R.splice(i,0,x);apply(x)
  if(!save())return
  render()
  if(!saveError)toast(x.history?'已恢复历史账单':'账单和余额已恢复')
 }
 notice.append(undo)
 setTimeout(()=>undo.remove(),duration)
}
function showSubs(k){
let area=$('.sublist');area.classList.remove('paged');area.innerHTML='';draft.sub=''
if(k===11)return
area.innerHTML=subs[k].map(([n],i)=>btn(icon(k,n)+esc(categoryLabel(k,n)),'selectSub('+i+')')).join('')
area.querySelectorAll('button').forEach(b=>b.type='button');area.scrollTop=0;area.closest('.entryOptions').scrollTop=0
}
function selectSub(i){
let c=draft.c,n=subs[c][i][0];draft.sub=draft.sub===n?'':n
$('#symbol').innerHTML=icon(c,draft.sub)+esc(categoryLabel(c,draft.sub)||cats[c])
document.querySelectorAll('.sublist button:not(.pager button)').forEach((b,j)=>b.setAttribute('aria-pressed',b.classList.toggle('picked',!!draft.sub&&i===j)))
}
function breakdown(c){
let rows=R.filter(r=>r.c===c&&r.d.startsWith(month)),items=[...new Set(rows.map(r=>r.sub||''))].map(n=>[n,total(rows.filter(r=>(r.sub||'')===n))]).sort((a,b)=>b[1]-a[1])
modal(cats[c]+' · '+month,items.map(([n,v])=>'<div class="entry">'+icon(c,n)+'<div>'+esc(n||'未细分')+'</div><b>¥'+fmt(v)+'</b></div>').join('')||'本月还没有记录')
}
let side=1
const outstanding=l=>l.v-l.paid.reduce((s,p)=>s+p.v,0),owed=t=>loans.filter(l=>l.t===t).reduce((s,l)=>s+outstanding(l),0)
function lending(){
let list=loans.map((l,i)=>[l,i]).filter(([l])=>side===0?!outstanding(l):l.t===side&&outstanding(l)).reverse()
return head('借款',eye(),'newLoan()')+'<div class="debtHero"><small>借款净额 · 待收减待还</small>'+big(owed(-1)-owed(1))+'<div class="row"><div>我还要还<b>¥'+fmt(owed(1))+'</b></div><div>我还要收<b>¥'+fmt(owed(-1))+'</b></div></div></div>'+btn('＋ 新增分期','newSplit()','action addTone')+'<div class="tabs">'+['我借入的','我借出的','已结清'].map((n,k)=>btn(n,'side='+[1,-1,0][k]+';render()',side===[1,-1,0][k]?'selected':'')).join('')+'</div>'+
(list.map(([l,i])=>{if(l.count)return splitCard(l,i);let left=outstanding(l);return '<section class="glass box">'+row('<b>'+esc(l.n)+'</b>','<small>'+l.d+' · '+(l.t===1?'借入':'借出')+'</small>')+'<div class="line"><span>'+(left?l.t===1?'待还':'待收':'已结清')+'</span><b style="font-size:24px">¥'+fmt(left||l.v)+'</b></div>'+bar(hide?0:(1-left/l.v)*100,l.t===1?'#396de6':'#178a77')+row('<small>本金 ¥'+fmt(l.v)+'</small>','<small class="'+(left&&l.end&&l.end<today?'warn':'')+'">'+(l.end?l.end+' 到期':'未设到期日')+'</small>')+'<div class="loanBtns">'+btn('查看明细','loanInfo('+i+')','chip')+(left?btn(l.t===1?'记还款':'记收款','repay('+i+')','chip'):'')+'</div></section>'}).join('')||box('<div class="empty">'+I('loan')+'<h3>'+(side===0?'还没有结清的借款':side===1?'暂时没有要还的钱':'暂时没有要收的钱')+'</h3><small>借还本金不计入日常收支</small></div>'))+btn('＋ 新增借款','newLoan()','primary')
}
function newLoan(){
modal('新增借款','<select name="t" aria-label="借款方向"><option value="1">我借入 · 钱进钱包</option><option value="-1" '+(side===-1?'selected':'')+'>我借出 · 钱出钱包</option></select><input required name="n" maxlength="24" placeholder="对方姓名或机构">'+amount()+'<label>收付款账户'+accounts(2)+'</label><label>借款日期<input required type="date" name="d" max="'+today+'" value="'+today+'"></label><label>到期日（选填）<input type="date" name="end"></label><input name="note" maxlength="80" placeholder="备注（选填）"><small>保存后会同步调整钱包余额。</small>',f=>{
if(!f.n.trim())return '请填对方姓名或机构';if(f.end&&f.end<f.d)return '到期日不能早于借款日期'
let l={...f,n:f.n.trim(),v:money(f.v),a:+f.a,t:+f.t,paid:[]};loans.push(l);A[l.a].v+=l.t*l.v;side=l.t
})}
function repay(i){let l=loans[i],left=outstanding(l)
modal((l.t===1?'还给 ':'收到来自 ')+esc(l.n),'<small>剩余本金 ¥'+fmt(left)+' · 可分次记录</small>'+amount(left)+'<label>收付款账户'+accounts(l.a)+'</label><label>日期<input type="date" required name="d" value="'+today+'" min="'+(l.paid.at(-1)?.d||l.d)+'" max="'+today+'"></label>',f=>{let v=money(f.v);if(v>left)return '金额超过剩余本金';A[f.a].v-=l.t*v;loans[i].paid.push({a:+f.a,v,d:f.d});if(!outstanding(loans[i]))side=0})}
function loanInfo(i){
let l=loans[i];modal(esc(l.n),'<p>'+esc(l.note||'')+'</p>'+[l,...l.paid].map((p,j)=>'<div class="entry"><div>'+(j?l.t===1?'还款':'收款':l.t===1?'借入':'借出')+'<small>'+p.d+' · '+esc(A[p.a].n)+'</small></div><b>¥'+fmt(p.v)+'</b></div>').join('')+btn(l.paid.length?'撤销最近一次还款或收款':'删除借款','undoLoan('+i+')','action warn'))}
function undoLoan(i){let l=loans[i];modal('确认撤销？','对应的钱包余额会一起恢复。'+btn('确认撤销','reverseLoan('+i+')','primary warn'))}
function reverseLoan(i){if(loans[i].count)return reverseSplit(i);let l=loans[i],p=l.paid.pop();if(p){A[p.a].v+=l.t*p.v;side=l.t}else{A[l.a].v-=l.t*l.v;loans.splice(i,1)}if(!save())return $('#error').textContent=saveError;dlg.close();render()}
