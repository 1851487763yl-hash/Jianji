// Use original R references so tapping a filtered receipt still edits the right row.
let searchFilter,searchSnapshot
function searchIndex(){
 if(searchSnapshot?.rows===R&&searchSnapshot.version===committedBook)return searchSnapshot.items
 const items=R.map((x,id)=>({x,id,sort:x.d+(x.time||''),refund:refunded(x)}))
 items.sort((a,b)=>b.sort.localeCompare(a.sort))
 searchSnapshot={rows:R,version:committedBook,items}
 return items
}
dlg.addEventListener('close',()=>{if(!dlg.open)searchSnapshot=null})
function searchAll(){
 searchSnapshot=null
 searchFilter={period:0,kind:0,account:-1,cat:-1}
 modal('搜索账单','<div class="searchInput">'+I('search')+
 '<input autofocus type="search" aria-label="搜索账单" placeholder="搜商家、分类、金额或退款" oninput="findRows(this.value)"></div>'+
 '<div class="filterBar" id="periods"></div>'+
 '<div id="searchMore" hidden>'+
 '<div class="filterBar" id="kinds"></div>'+
 '<div class="fineFilters">'+btn('全部账户',"filterOptions(this,'account')",'chip')+btn('全部分类',"filterOptions(this,'cat')",'chip')+'</div>'+
 '<div class="dateBounds"><label>开始日期<input type="date" id="since"></label><label>结束日期<input type="date" id="until"></label></div></div>'+
 '<div class="searchTotals" aria-live="polite"></div><div id="results"></div>')
 for(const el of [$("#since"),$("#until")])el.onchange=()=>changePeriod(4)
 paintFilters()
}
function filterOptions(trigger,key){
 const accounts=key==='account',title=accounts?'账户':'分类'
 const pane=makePicker('筛选'+title,trigger),list=pane.querySelector('.choiceList')
 const options=accounts?A:cats
 const item=(id,icon,name,note)=>choiceRow(list,icon,name,note,id===searchFilter[key],()=>{
  searchFilter[key]=id
  pane.close()
  paintFilters()
 })
 item(-1,'<i></i>','全部'+title,'')
 options.forEach((x,i)=>accounts?item(i,brand(i).split('<b>')[0]+'</div>',x.n,x.removed?'已删除':x.t):item(i,tile(i),x,''))
 pane.showModal()
}
function changePeriod(i){
 searchFilter.period=i
 if(i!==4)for(const el of [$('#since'),$('#until')]){el.value='';syncDate(el)}
 if(i===4&&!$('#since').value&&!$('#until').value)searchFilter.period=0
 paintFilters()
}
function toggleFilters(){
 const panel=$('#searchMore')
 panel.hidden=!panel.hidden
 paintFilters()
}
function resetFilters(){
 Object.assign(searchFilter,{kind:0,account:-1,cat:-1})
 changePeriod(0)
}
function paintFilters(){
 const {period,kind,account,cat}=searchFilter
 const n=Number(!!kind)+Number(account!==-1)+Number(cat!==-1)+Number(period===4)
 const chips=(items,k,code)=>items.map((s,i)=>'<button type="button" class="chip'+(i===k?' active':'')+'" aria-pressed="'+(i===k)+'" onclick="'+code(i)+'">'+s+'</button>').join('')
 $('#periods').innerHTML=chips(['全部','近7天','本月','上月'],period,i=>'changePeriod('+i+')')+
 '<button type="button" aria-expanded="'+!$('#searchMore').hidden+'" class="chip'+(n?' active':'')+'" onclick="toggleFilters()">筛选'+(n?' '+n:(' '+($('#searchMore').hidden?'⌄':'⌃')))+'</button>'
 $('#kinds').innerHTML=chips(['全部收支','支出','收入','有退款'],kind,i=>'searchFilter.kind='+i+';paintFilters()')
 const fields=dlg.querySelectorAll('.fineFilters button')
 fields[0].textContent=(A[account]?.n||'全部账户')+' ⌄'
 fields[1].textContent=(cats[cat]||'全部分类')+' ⌄'
 findRows($('.searchInput input').value)
}
// Accept the exact amount printed on a receipt, including sign and grouped digits.
function receiptQuery(s){
 if(hide)return {s}
 const m=s.replace(/^¥([+−-])/,'$1¥').match(/^([+−-])?¥?((?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?)元?$/)
 if(!m)return {s}
 const cents=money(m[2].replaceAll(',',''))
 return Number.isSafeInteger(cents)?{s,cents,sign:m[1]}:{s}
}
function receiptMatches({s,cents,sign},text,x,refund){
 if(text.includes(s)||s===x.d)return true
 const target=careExact.get(merchantKey(s))
 if(target&&target===(careName(x.merchant)||careName(x.n)))return true
 if(cents===undefined||sign&&(sign==='+')!==(x.c>=9))return false
 if(cents===x.v||cents===x.v+refund)return true
 return !sign&&refund>0&&(cents===refund||x.refunds.some(r=>r.v===cents))
}
function findRows(v){
 const {period,kind,account,cat}=searchFilter
 const end=$('#until').value,start=$('#since').value
 const prev=stepDate(today.slice(0,8)+'01',-1).slice(0,7),first=stepDate(today,-6)
 const tokens=v.normalize('NFKC').trim().toLowerCase().replace(/¥\s+(?=\d)/g,'¥').split(/\s+/).filter(Boolean).map(receiptQuery)
 const invalid=period===4&&start&&end&&start>end
 const ids=[]
 let returned=0,paid=0,received=0
 const current=today.slice(0,7)
 if(!invalid)for(const item of searchIndex()){
  const {x,id,refund}=item
  if(period===1&&(x.d<first||x.d>today)||period===2&&!x.d.startsWith(current)||
   period===3&&!x.d.startsWith(prev)||period===4&&(start&&x.d<start||end&&x.d>end))continue
  if(kind===1&&x.c>=9||kind===2&&x.c<9||kind===3&&!x.refunds?.length)continue
  if(account!==-1&&x.a!==account||cat!==-1&&x.c!==cat)continue
  if(tokens.length){
   const text=item.text??=[x.claim?claimStatus(x.claim)+' 报销':'',x.claim?.note,refund?(x.v?'部分退款':'已全退 全额退款'):'',
    x.channel,x.merchant,x.tags,x.origin,x.n,x.food,cats[x.c],categoryLabel(x.c,x.sub),x.legacySub,A[x.a].n,x.note].join(' ').normalize('NFKC').toLowerCase()
   if(!tokens.every(token=>receiptMatches(token,text,x,refund)))continue
  }
  ids.push(id);returned+=refund
  if(x.c>=9)received+=x.v;else paid+=x.v
 }
 const clear=period||kind||account!==-1||cat!==-1?'<button type="button" onclick="resetFilters()">重置筛选</button>':''
 $('.searchTotals').innerHTML=row('<span>'+(invalid?'开始日期不能晚于结束日期':ids.length+' 笔')+'</span>',clear)+
 (kind===3?'<small>按原单日期筛选，可搜原价、实付或退款金额</small>':'')+
 (ids.length?'<div class="foundMoney">'+(kind!==2?'<span>实付 <b>¥'+fmt(paid)+'</b></span>':'')+
 (kind!==1&&kind!==3?'<span>收入 <b>¥'+fmt(received)+'</b></span>':'')+
 (returned?'<small>已扣除退款 ¥'+fmt(returned)+'</small>':'')+'</div>':'')
 $('#results').innerHTML=invalid?'':ids.length?slipStrip(slipPage(ids)):box('没有符合条件的账单')
}
