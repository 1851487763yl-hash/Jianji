// A view of the selected report, never another copy of the ledger.
// R.v is already net of refunds. Use the same posted expenses as the ticket.
const smallLimits=[10,20,50,100]
let smallLimit=50
function smallRows(rows,cap){
 return rows.filter(x=>x.c<9&&x.v>0&&x.v<=cap*100)
}
function smallIntro(rows){
 const picked=smallRows(rows,smallLimit)
 return '<span><b>小钱花在哪</b><small>单笔不超过 '+smallLimit+' 元 · '+picked.length+' 笔</small></span>'+
  '<strong>'+yuan(total(picked))+'</strong>'+I('chevron')
}
function smallSpendLink(rows){
 if(hide||!rows.length)return ''
 return '<details class="smallSpend" ontoggle="if(this.open) drawSmall(this)"><summary>'+smallIntro(rows)+'</summary><div class="smallBody"></div></details>'
}
function smallCompare(cap){
 const cp=comparePeriod(month)
 if(!cp||!cp.b.some(x=>x.c<9&&x.v>0))return ''
 const diff=total(smallRows(cp.a,cap))-total(smallRows(cp.b,cap))
 return '<small class="smallChange">比'+cp.label+(diff?' '+(diff>0?'多':'少')+'花 '+yuan(Math.abs(diff)):'持平')+' · '+cp.range+'</small>'
}
function drawSmall(panel,cap=smallLimit,cat=-1){
 if(hide||!panel?.isConnected||!smallLimits.includes(cap))return
 smallLimit=cap
 const rows=expenses(),picked=smallRows(rows,cap),sum=total(picked),out=total(rows)
 const groups=byValue(picked,x=>cats[x.c])
 const filtered=cat<0?picked:picked.filter(x=>x.c===cat)
 const ratio=out?sum*100/out:0
 const share=ratio>0&&ratio<.1?'&lt;0.1':ratio.toFixed(1)
 panel.querySelector('summary').innerHTML=smallIntro(rows)
 const limits=smallLimits.map(n=>'<button type="button" aria-pressed="'+(cap===n)+'" onclick="drawSmall(this.closest(\'details\'),'+n+')">'+n+' 元</button>').join('')
 const bands=groups.map(({name,list,sum:v})=>{
  const c=cats.indexOf(name),chosen=cat===c
  return '<button type="button" aria-pressed="'+chosen+'" onclick="drawSmall(this.closest(\'details\'),'+cap+','+(chosen?-1:c)+')" class="smallBand">'+
   '<span>'+esc(name)+'</span><small>'+list.length+' 笔</small><span class="smallTrack"><i style="width:'+v*100/sum+'%"></i></span><b>'+yuan(v)+'</b></button>'
 }).join('')
 panel.querySelector('.smallBody').innerHTML='<div role="group" aria-label="单笔支出上限" class="smallLimits">'+limits+'</div>'+
  '<div aria-live="polite"><div class="smallMetric">'+(picked.length?'占当月支出 '+share+'% · 平均每笔 '+yuan(Math.round(sum/picked.length)):'本月没有 '+cap+' 元以内的支出')+'</div>'+smallCompare(cap)+'</div>'+
  '<p>按退款后的支出统计，含已记的定期扣款。报销另计。</p>'+
  (picked.length?'<div class="smallBands" role="group" aria-label="按分类筛选原单">'+bands+'</div>'+
   '<div class="smallTitle"><b>'+(cat<0?'全部小额支出':esc(cats[cat]))+' · '+filtered.length+' 笔</b>'+
   (cat<0?'<small>点分类筛选</small>':btn('显示全部',"drawSmall(this.closest('details'))"))+'</div>'+entries(filtered):'')
}
function smallAnswer(rows,cap=50){
 if(hide)return '金额已隐藏。'
 const picked=smallRows(rows,cap),groups=byValue(picked,x=>cats[x.c])
 const prefix=month+' 单笔不超过 '+cap+' 元的支出'
 if(!picked.length)return prefix+'有 0 笔。'
 return prefix+'共 '+picked.length+' 笔，合计 '+yuan(total(picked))+'。最多的是'+groups[0].name+'，共 '+yuan(groups[0].sum)+'。按退款后金额统计。'
}
