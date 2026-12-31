;(()=>{
 document.body.classList.add('thermal')
 const mark='<svg width="44" height="38" viewBox="0 0 52 44" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path d="M9 24C5 24 3 22 2 20c0 13 9 20 23 20 10 0 19-5 19-13 0-3-2-6-5-8l10-3-9-4A11 11 0 1 0 20 19c-4 0-8 2-11 5Z"/><circle cx="33" cy="11" r="2" fill="currentColor" stroke="none"/><path d="M12 28q11 8 17-1" stroke-linecap="round"/></svg>'
 function codeBar(id){
  let x=0,path=''
  for(const c of ('*'+id+'*'))for(let k=0;k<5;k++){const w=1+((c.charCodeAt(0)>>k)%3);path+='M'+x+' 0h'+w+'v32h-'+w+'Z';x+=w+1+(k%3===0?1:0)}
  return '<div class="inkBarcode"><svg aria-hidden="true" viewBox="0 0 '+x+' 32" preserveAspectRatio="none"><path fill="currentColor" d="'+path+'"/></svg>'+id+'</div>'
 }
 function paperHead(title,stamp,sub){
  return '<div class="invoiceTop">'+mark+'<div><strong>简记</strong><span>JIANJI</span></div><em>'+stamp+'</em></div><div class="invoiceTitle">'+title+'</div><div class="serial">'+sub+'</div>'
 }
 function amountPrint(n){
  // Fit the printed line to the paper, including in a narrow dialog on a wide screen.
  const text=fmt(n)
  return '<div class="printedTotal" style="--digits:'+text.length+'"><span>¥</span>'+text.replace(/(\.\d\d)$/,'<small>$1</small>')+'</div>'
 }
 const linePrint=(label,value)=>'<div class="inkLine"><span>'+esc(label)+'</span><i></i><strong>'+esc(value)+'</strong></div>'
 const rip='<div class="rip" aria-hidden="true"></div>'
 const turn=(amount,label)=>btn(label,'shiftMonth('+amount+');scrollTo(0,0)','chip')
 const originalAnnual=yearSheet
 function categoryRows(groups,out){
  // Keep long amounts on one line, with the count and share under the category.
  const stacked=groups.some(g=>yuan(g.sum).length>10||g.list.length>99)
  const heading=stacked?'<span>分类</span><span>金额</span>':'<span>分类</span><span>笔数</span><span>占比</span><span>金额</span>'
  const cls=stacked?'inkItem inkStack':'inkItem'
  return '<div class="'+cls+' inkLabels">'+heading+'</div>'+groups.map(({name,sum,list})=>{
   const pct=sum*100/out
   const share=hide?'••':pct<.1?'&lt;0.1%':pct>=99.95&&sum<out?'&gt;99.9%':Number(pct.toFixed(1))+'%'
   const count=list.length+' 笔'
   const label=stacked?'<span>'+esc(name)+'<small>'+count+' · '+share+'</small></span>':'<span>'+esc(name)+'</span><span>'+count+'</span><span>'+share+'</span>'
   return btn(label+'<strong>'+yuan(sum)+'</strong>','categoryDetail('+cats.indexOf(name)+')',cls)
  }).join('')
 }
 function monthlyReceipt(){
  const [year,m]=month.split('-'),rows=expenses(),rs=R.filter(x=>x.d.startsWith(month+'-')),out=total(rows),inc=total(rs,true)
  const grouped=byValue(rows,x=>cats[x.c]),id='JJ'+month.replace('-','')+'-'+String(rs.length).padStart(4,'0')
  const items=grouped.length?categoryRows(grouped,out):''
  const emptyText=rs.some(x=>x.c<9&&x.refunds?.length)?'这个月的支出已全额退款':rs.length?'这个月还没有已记支出':'这个月还没有已记账单'
  const top=head('月度报告',btn(robot()+'<span>问账</span>','chat()','askBot'))
  return top+'<div class="inkPager">'+turn(-1,'上个月')+'<b>'+year+' 年 '+Number(m)+' 月</b>'+turn(1,'下个月')+'</div>'+
  '<section class="printHolder"><div class="printSlot"></div><div class="paperFeed"><div class="paperRoll">'+paperHead('本月支出','月 报',month+'   /   '+rows.length+' 笔支出')+amountPrint(out)+
  '<div class="inkBalance">'+linePrint('收入',yuan(inc))+linePrint('结余',yuan(inc-out))+'</div>'+rip+
  (items||'<p class="inkHelp">'+emptyText+'</p>')+
  '<div class="inkSum">'+linePrint('合计',yuan(out))+'</div>'+
  (items?'<p class="inkHelp">轻点分类查看原单</p>':'')+
  (items?monthChange():'')+claimReport(rs,out)+rip+codeBar(id)+
  (rs.length?'<button class="inkLink" onclick="document.getElementById(\'printedRows\').scrollIntoView()">查看本月流水 · '+rs.length+' 笔</button>':'')+'</div></div></section>'+
  (typeof smallSpendLink==='function'?smallSpendLink(rows):'')+
  '<section class="inkAfter">'+row('<h3>消费去向</h3>','<select aria-label="消费来源" onchange="placeMode=this.value;placesOpen=false;drawPlaces()">'+opts({merchant:'商家',channel:'平台',tags:'标签'},placeMode)+'</select>')+'<div id="places">'+placeRows(rows)+'</div></section><h3 id="printedRows">本月流水 · '+rs.length+' 笔</h3>'+entries(rs)
 }
 // Read the existing comparison labels only on demand, without filtering the ledger again.
 document.addEventListener('toggle',e=>{
  const details=e.target
  if(!details.open||!details.matches('.paperRoll .monthlyDelta:not(.inkChanges)'))return
  const [header,...lines]=details.querySelectorAll('.changeLine')
  if(!lines.some(line=>Array.from(line.children).some(x=>x.textContent.length>=9)))return
  for(const line of lines)for(const i of [1,2]){
   const label=document.createElement('small')
   label.textContent=header.children[i].textContent
   line.children[i].prepend(label)
  }
  details.classList.add('inkChanges')
 },true)
 yearSheet=function(){
  const v=yearView()
  if(!v)return originalAnnual()
  const group=(title,items)=>items.length?'<h3 class="inkGroup">'+title+'</h3>'+items.map(([n,s])=>linePrint(n,yuan(s))).join(''):''
  const peak=x=>!hide&&x.v&&x.v===v.peak.v&&v.months.some(m=>m.v<x.v)?' · 最高':''
  modal('订阅预测','<div class="printHolder"><div class="paperRoll">'+paperHead('未来十二个月预计扣款','预 计',v.months[0].key+' — '+v.months[11].key)+amountPrint(v.sum)+linePrint('预计笔数',v.count+' 笔')+linePrint('月均',yuan(v.average))+linePrint('本月剩余（另计）',yuan(v.rest))+rip+
   (v.count?group('按计划',v.services.map(([s,n])=>[s.n,n]))+group('按账户',v.accounts.map(([i,n])=>[A[i].n,n])):'<p class="inkHelp">未来十二个完整月份暂无定期扣款</p>')+rip+
   group('逐月预计',v.months.map(x=>[x.key+' · '+x.count+' 笔'+peak(x),x.v]))+codeBar('JJ-'+v.months[0].key+'-12')+'<p class="inkHelp">按启用计划的人民币金额估算，不含一次性待扣，不改变余额。</p></div></div>'+btn('定期扣款提醒','reminderMenu()','action'))
  dlg.classList.add('inkAnnual');dlg.scrollTop=0
 }
 let printed=false
 report=function(){
  const html=monthlyReceipt()
  if(!printed)requestAnimationFrame(()=>{
   const roll=document.querySelector('main .paperRoll')
   if(!roll||printed||document.hidden||dlg.open)return
   printed=true
   if(lessMotion.matches||!roll.animate)return
   roll.animate([{transform:'translateY(-52px)',opacity:.25},{transform:'translateY(0)',opacity:1}],{duration:255,easing:'ease-out'})
   pulse('tick')
   setTimeout(()=>{if(roll.isConnected&&!document.hidden&&!dlg.open&&!lessMotion.matches)pulse('tick')},118)
  })
  return html
 }
})()
