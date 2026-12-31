// Read cell values only from the first worksheet of a BIFF8 workbook.
function xlsRows(buffer){
 const fail=()=>{throw Error('请使用与示例相同的 Excel 97–2003 账单（.xls）。')}
 const file=new Uint8Array(buffer),view=new DataView(buffer)
 if(file.length<512||file.length>12*1024*1024||view.getUint32(0)!==0xd0cf11e0||view.getUint32(4)!==0xa1b11ae1)fail()
 const size=2**view.getUint16(30,true),fat=[]
 if(![512,4096].includes(size)||view.getUint32(44,true)>109)fail()
 for(let j=0;j<view.getUint32(44,true);j++){
  const sector=view.getUint32(76+j*4,true)
  for(let k=0;k<size;k+=4)fat.push(view.getInt32((sector+1)*size+k,true))
 }
 function chain(start){
  const seen=new Set(),parts=[]
  for(let s=start;s!==-2;s=fat[s]){
   if(s<0||!Number.isInteger(s)||seen.has(s)||(s+2)*size>file.length)fail()
   seen.add(s);parts.push(file.subarray((s+1)*size,(s+2)*size))
  }
  const out=new Uint8Array(parts.length*size)
  parts.forEach((p,i)=>out.set(p,i*size))
  return new DataView(out.buffer)
 }
 const dir=chain(view.getInt32(48,true)),utf=new TextDecoder('utf-16le')
 let book
 for(let i=0;i<dir.byteLength;i+=128){
  const name=utf.decode(new Uint8Array(dir.buffer,i,64)).split('\0')[0]
  if(name==='Workbook'||name==='Book'){
   const length=dir.getUint32(i+120,true)
   if(length<4096)fail()
   book=chain(dir.getInt32(i+116,true))
   if(length>book.byteLength)fail()
   book=new DataView(book.buffer,0,length);break
  }
 }
 if(!book)fail()
 const u=i=>book.getUint16(i,true),v=i=>book.getUint32(i,true)
 const words=[],rows=[]
 let start=-1
 function strings(p,end){
  const count=v(p+4);p+=8
  if(count>300000)fail()
  function more(){if(u(end)!==0x3c)fail();p=end+4;end=p+u(end+2)}
  function byte(){if(p===end)more();return book.getUint8(p++)}
  const two=()=>byte()+256*byte()
  for(let i=0;i<count;i++){
   const n=two(),flag=byte(),runs=flag&8?two():0,extra=flag&4?two()+65536*two():0
   let wide=flag&1,str=''
   for(let k=0;k<n;k++){
    if(p===end){more();wide=byte()&1}
    str+=String.fromCharCode(wide?two():byte())
   }
   for(let k=0;k<runs*4+extra;k++)byte()
   words.push(str)
  }
 }
 for(let i=0;i+4<=book.byteLength;){
  const id=u(i),p=i+4,end=p+u(i+2);i=end
  if(id===0x2f)fail()
  if(id===0x85&&start<0&&book.getUint8(p+5)===0)start=v(p)
  if(id===0xfc)strings(p,end)
  if(id===10)break
 }
 if(start<0)fail()
 // Excel often stores amounts such as 12.50 in a compact numeric cell.
 // The low two bits select a signed integer or a shortened double, and /100.
 const number=new DataView(new ArrayBuffer(8))
 function readRK(offset){
  const bits=v(offset)
  let value
  if(bits&2)value=bits>>2
  else{
   number.setUint32(4,bits&~3,true)
   value=number.getFloat64(0,true)
  }
  return bits&1?value/100:value
 }
 let complete=false
 for(let i=start;i+4<=book.byteLength;){
  const id=u(i),p=i+4,length=u(i+2);i=p+length
  if(i>book.byteLength)fail()
  if(id===10){complete=true;break}
  if(![0xfd,0x203,0x27e,0xbd].includes(id)){if([6,0x204].includes(id))fail();continue}
  if(id===0xbd?length<12||length%6!==0:length!==(id===0x203?14:10))fail()
  const r=u(p),col=u(p+2)
  if(id===0xbd){
   const count=(length-6)/6
   if(u(i-2)!==col+count-1||col+count>256)fail()
   for(let k=0;k<count&&col+k<=31;k++)(rows[r]??=[])[col+k]=readRK(p+6+k*6)
   continue
  }
  if(col>31)continue
  if(id===0xfd&&v(p+6)>=words.length)fail()
  ;(rows[r]??=[])[col]=id===0xfd?words[v(p+6)]:id===0x27e?readRK(p+6):book.getFloat64(p+6,true)
 }
 if(!complete)fail()
 if(!rows[0]||rows[0].slice(0,6).join('|')!=='日期|收支类型|金额|类别|二级分类|账户'||rows[0][10]!=='备注')throw Error('表头不匹配。请使用带日期、收支类型、金额、类别、二级分类、账户和备注的同款账单。')
 return rows.slice(1).filter(row=>row?.some(Boolean))
}

function classifyLine(row){
 const [date,type,amount,group,sub,account,,refund,details,,note,tag]=row
 const [d,time]=String(date).split(' '),n=String(note||sub||group||type).trim()||type
 const raw=[group,sub,n].join(' '),v=money(Math.abs(amount))
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||day(fromKey(d))!==d||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isSafeInteger(v)||v<=0||!['收入','支出'].includes(type))return null
 const income=type==='收入'
 let c=income?(/工资|薪资|薪水|奖金|加班费/.test(raw)?9:10):({食品餐饮:0,出行交通:1,购物消费:2,美妆:2,休闲娱乐:5,健康医疗:6,送礼人情:7}[group]??3)
 if(!income&&/旅游度假|旅行/.test(sub))c=8
 if(!income&&/健身|蛋白粉|肌酸/.test(raw))c=4
 const match=habitPack.find(t=>t[1].test(n))
 const translated=({休闲零食:'零食',个护美妆:'护肤品',服饰运动:'服饰',手机数码:'数码',买药:'药品',医院:'挂号',收红包:'红包',请客:'聚餐',电影唱歌:'电影',话费宽带:'话费',饮料酒水:'饮品'})[sub]||sub
 const secondary=subs[c].find(t=>t[0]===translated)?.[0]||(c===0?match?.[0]:'')||''
 const channel=sourceNames.find(b=>n.includes(b))||(/拉扎斯/.test(n)?'饿了么':'')
 const merchant=careName(n)||['肯悦咖啡','怡宝','麦当劳','瑞幸咖啡','蜜雪冰城','和路雪','沃尔玛',...brandNames].find(b=>n.includes(b))||(/麦满分|猪柳堡/.test(n)?'麦当劳':'')
 const risk=/退款|退回|退货|返还|冲正|已退/.test(raw)||refund||details?'退款':/转账|转入|转出|还款|还信用卡|借入|借出|提现|自动攒|理财|基金|赎回|收益|小荷包|内部转/.test(raw)?'资金往来':(income?(amount<0||(!/工资|薪资|薪水|奖金|加班费|收红包/.test(raw))):amount>0)||d>today?'请核对':''
 const origin=String(account??'').trim()||'未标账户'
 const x={n,d,time,c,v,sub:secondary,origin,channel,merchant,tags:[tag,sub&&sub!==secondary?sub:''].filter(Boolean).join('、'),history:true}
 x.sourceKey=JSON.stringify([date,type,v,origin,n])
 return {x,risk,group}
}
function readLines(rows){
 const keys=new Set(R.map(x=>x.sourceKey).filter(Boolean))
 const seen=new Map()
 for(const x of R){const key=paymentKey(x);if(key)seen.set(key,{n:x.n,account:x.origin||A[x.a].n})}
 return rows.map((row,i)=>{
  const line=classifyLine(row)
  if(!line)return {i,reason:row[7]?'退款后零额':'无效或零额',n:String(row[10]||row[3]||'未命名')}
  const {x,risk}=line,key=paymentKey(x),prior=seen.get(key)
  const dup=keys.has(x.sourceKey)||seen.has(key)
  if(!prior)seen.set(key,{n:x.n,account:x.origin})
  keys.add(x.sourceKey)
  return {...line,i,reason:dup?'疑似重复':risk,detail:dup?[risk,prior?'同一分钟同金额 · '+prior.account+'「'+prior.n+'」':'已导入相同记录'].filter(Boolean).join(' · '):'',checked:!dup&&!risk}
 })
}
let importSet=[],xlsFilter=0,xlsPage=0,xlsGroup=0
function chooseXls(){
 const f=document.createElement('input');f.type='file';f.accept='.xls'
 f.onchange=async()=>{
  const file=f.files[0];if(!file)return
  try{
   if(file.size>12*1024*1024)throw Error('请分批导出，每个文件不超过 12 MB。')
   importSet=readLines(xlsRows(await file.arrayBuffer()))
   if(!importSet.length)throw Error('没有找到记录。')
   xlsPage=xlsFilter=xlsGroup=0;showXls()
  }catch(e){modal('无法导入','<p>原账本未改动。</p>'+esc(e instanceof RangeError?'请检查文件是否完整。':e.message)+btn('重新选择','chooseXls()','action'))}
 }
 f.click()
}
function showXls(){
 const risk=importSet.filter(l=>l.reason).length
 const reasons=['全部','疑似重复','资金往来','退款','其他']
 const group=l=>!l.reason?0:reasons.indexOf(l.reason)>0?reasons.indexOf(l.reason):4
 const rows=importSet.filter(l=>xlsFilter?!!l.reason&&(!xlsGroup||group(l)===xlsGroup):!l.reason),pages=Math.max(1,Math.ceil(rows.length/24))
 modal('核对旧账','<p class="planNote">只追加历史收支，不改变现在的余额。保留原账户名称，统一归档到「历史账单」。请核对分类和重复项。</p>'+
 '<div class="tabs">'+['常规 '+(importSet.length-risk),'待核对 '+risk].map((t,i)=>btn(t,'xlsFilter='+i+';xlsPage=0;showXls()',xlsFilter===i?'selected':'')).join('')+'</div>'+
 (!xlsFilter?btn('全选 / 取消常规项','toggleBatch()','chip'):'<div class="filterBar">'+reasons.map((n,i)=>{
  const count=i?importSet.filter(l=>group(l)===i).length:risk
  return count?btn(n+' '+count,'xlsGroup='+i+';xlsPage=0;showXls()','chip'+(xlsGroup===i?' active':'')):''
 }).join('')+'</div><small>默认跳过。勾选后按原收支类型计入，退款不会自动关联。</small>')+
 rows.slice(24*xlsPage,24*xlsPage+24).map(({x,n,reason,detail,i,checked})=>!x?'<p class="planNote">'+esc(n)+' · '+reason+'，已跳过</p>':
 '<div class="historyRow"><label><input type="checkbox" onchange="importSet['+i+'].checked=this.checked;batchTotal()" '+(checked?'checked':'')+'>'+billIcon(x)+'<span>'+esc(x.n)+'<small>'+x.d+' '+x.time+' · '+esc(x.origin)+'</small>'+(detail?'<small class="warn">'+esc(detail)+'</small>':'')+'</span></label><div>'+ (reason?'<small class="warn">'+reason+'</small>':'')+'<select aria-label="分类" onchange="changeLine('+i+',+this.value)">'+opts(x.c<9?cats.slice(0,9):{9:cats[9],10:cats[10]},x.c)+'</select><b>'+(x.c<9?'−':'+')+'¥'+fmt(x.v)+'</b></div></div>').join('')+
 row(xlsPage?btn('上一页','xlsPage--;showXls()','chip'):'<i></i>',(xlsPage+1)+' / '+pages+(xlsPage+1<pages?btn('下一页','xlsPage++;showXls()','chip'):''))+
 '<div class="scanBottom">'+btn('','checkBatch()','action addTone batchCount')+'</div>')
 batchTotal()
}
function changeLine(i,c){const x=importSet[i].x;x.c=c;x.sub=''}
function toggleBatch(){
 const rows=importSet.filter(l=>!l.reason),on=!rows.every(l=>l.checked)
 rows.forEach(l=>l.checked=on);showXls()
}
function batchTotal(){$('.batchCount').textContent='核对所选 '+importSet.filter(l=>l.checked).length+' 笔'}
function checkBatch(){
 const rows=importSet.filter(l=>l.checked),items=rows.map(l=>l.x)
 if(!items.length)return $('#error').textContent='请先选择记录'
 modal('确认追加 '+items.length+' 笔？',box(row('支出','¥'+fmt(total(items)))+row('收入','¥'+fmt(total(items,true))))+
 '<p class="planNote">包含 '+rows.filter(l=>l.reason).length+' 笔手动选中的待核对记录。'+(R.length?'已有 '+R.length+' 笔收支会一起统计。如需从零开始，请先在「设置 → 数据」新建空白账本。':'')+'导入后可在「设置 → 数据 → 导入记录与撤销」按批次撤回。</p>'+
 btn('返回核对','showXls()','action')+btn('确认导入','commitBatch()','action addTone'))
}
function commitBatch(){
 const selected=importSet.filter(l=>l.checked)
 if(!selected.length)return
 const batch=nextBatch()
 let a=A.findIndex(item=>item.archive===true&&!item.removed)
 if(a<0)a=A.push({n:'历史账单',v:0,due:0,t:'导入记录',archive:true,createdByBatch:batch})-1
 R.push(...selected.map(l=>({...l.x,a,batch})))
 if(!save())return $('#error').textContent=saveError
 const latest=selected.reduce((d,l)=>d>l.x.d?d:l.x.d,'')
 importSet=[];dlg.close();go(2);month=latest.slice(0,7);render();toast('已追加 '+selected.length+' 笔历史记录')
}
