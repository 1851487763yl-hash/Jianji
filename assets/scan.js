const shopList=[['淘宝闪购',/淘宝闪购/],['支付宝小荷包',/小荷包/],['亲情卡',/亲情卡/],['麦当劳',/麦当[劳芳労]|麦[当常]|m[cg]don|金拱门|麦乐送|麥當勞|麦咖啡/i],['瑞幸咖啡',/瑞幸|luckin/i],['肯德基',/肯德基|KFC/i],['沙县小吃',/沙县/],['星巴克',/星巴克|starbucks/i],['美团',/美团/],...Object.keys(brands).filter(n=>!/[.*+?^$(){}|[\]\\]/.test(n)).map(n=>[n,new RegExp(n,'i')])]
function parseBills(raw,ref=today){
 let lines=raw.normalize('NFKC').replace(/[−—–﹣]/g,'-').replace(/￥/g,'¥').split(/\n+/).map(s=>s.replace(/\s+(?=\d{1,2}\s*[:时])/g,'|').replace(/\s/g,'').replace(/([0-9])。(?=\d\d)/g,'$1.')).filter(Boolean)
 let price=[],dates=[],hours=[],shops=[],warnings=[],year=+ref.slice(0,4),mo=+ref.slice(5,7),moSeen=false
 lines.forEach((line,i)=>{
  let z=line.replace(/(\d)[时點](\d{2})分?/g,'$1:$2'),service=platform(z),found=service?[service.n]:shopList.find(([,rx])=>rx.test(z))
  if(found)shops.push({i,name:found[0]})
  if(/转入|转出|转账|提现|退还|返还|部分退|退款|已退|退回|退货|已取消|已关闭|已撤销|失败|待付款|返现|收入|冲正|全额退/.test(z))warnings.push(i)
  if(/合计|总计|总支出|共支出|总收入|余额|本月支出|累计|优惠券|支付优惠|原价/.test(z)&&!found&&!/实付/.test(z))return
  let monthHeader=z.match(/^(?:(20\d\d)年)?(\d{1,2})月(?!\d+日)/)
  if(monthHeader){mo=+monthHeader[2];year=+(monthHeader[1]||(+ref.slice(0,4)-(mo>+ref.slice(5,7)?1:0)));moSeen=true}
  let tm=z.match(/([01]?\d|2[0-3]):([0-5]\d)(?::\d\d)?/)
  if(tm)z=z.replace(tm[0],' ')
  let md=z.match(/(?:(20\d\d)[年.\/-])?(\d{1,2})[月\/-](\d{1,2})日?/)||z.match(/(20\d\d)\.(\d\d?)\.(\d\d?)/)
  if(md){
    let y=Number(md[1]||(moSeen?year:+ref.slice(0,4)-(+md[2]>+ref.slice(5,7)?1:0))),d=day(new Date(y,+md[2]-1,+md[3]))
    if(+d.slice(5,7)===+md[2]&&+d.slice(-2)===+md[3])dates.push({i,d,implicit:!md[1]})
    z=z.replace(md[0],' ')
  }else if(/今天|昨天|前天/.test(z))dates.push({i,d:stepDate(ref,z.includes('昨天')?-1:z.includes('前天')?-2:0),relative:true})
  else if(moSeen&&/^\d{1,2}日/.test(z))dates.push({i,d:day(new Date(year,mo-1,parseInt(z))),implicit:true})
  if(tm){hours.push({i,time:tm[1].padStart(2,'0')+':'+tm[2]})}
  let matches=[...z.replace(/(\d),(?=\d{3}[.])/g,'$1').matchAll(/(?:[+\-]?¥|¥-|实付|支付金额|[+-])\d{1,7}(?:\.\d{1,2})?|\d{1,7}\.\d{2}(?!\d)|\d{1,6}元/g)].filter(m=>!/^[-+]\d+$/.test(m[0])||/^[-+]\d+$/.test(z))
  let m=matches.at(-1)
  if(m){let v=money(m[0].replace(/[^\d.]/g,''));if(v>0)price.push({i,v,plus:m[0].includes('+'),multi:matches.length>1})}
 })
 const best=(arr,p,k,preferNext)=>{
   if(arr.length===price.length&&Math.abs(arr[k].i-p.i)<=4)return arr[k]
   let score=x=>Math.abs(x.i-p.i)+(preferNext?x.i<p.i:x.i>p.i)*.3
   return arr.filter(x=>Math.abs(x.i-p.i)<=3).sort((a,b)=>score(a)-score(b))[0]
 }
 return price.map((p,k)=>{
  let shop=best(shops,p,k,false),dt=best(dates,p,k,true),tm=best(hours,p,k,true)
  if(!dt)dt=dates.filter(x=>x.i<=p.i).at(-1)
  let name=shop?.name||'',{c,sub}=classify(name)
  let risky=p.plus||p.multi||warnings.some(i=>i===p.i||i===shop?.i||i>p.i&&i<(price[k+1]?.i??p.i+3)&&i<=p.i+2||i===p.i-1&&price[k-1]?.i!==i)
  let likely=!!(c>=0&&dates.length===price.length&&hours.length===price.length&&shops.length===price.length&&dt&&tm&&shop&&!risky&&!p.multi&&!dt.relative&&dt.d<=ref)
  const refundHint=warnings.some(i=>(i===p.i||i===shop?.i||i>p.i&&i<(price[k+1]?.i??p.i+3)&&i<=p.i+2||i===p.i-1&&price[k-1]?.i!==i)&&refundSignal({context:lines[i]}))
  return {refundHint,d:dt?.d||'',time:tm?.time||'',v:p.v,n:name,c,sub,risky,likely,implicit:dt?.implicit||dt?.relative,context:lines.slice(Math.max(0,p.i-1),p.i+2).join(' · ')}
 })
}
let scans=[],scanJob=0,workerOCR=null,scanAcct=2,rawBills=''
function scanMenu(){
 scans=[];rawBills=''
 modal('截图记账','<p class="planNote">选择支付记录或订单列表，可同时选多张。尽量保留商家、日期、时间和实付金额。</p><label class="choosePhoto">'+I('scan')+'<b>从相册选择截图</b><small>可多选 · 在本机识别</small><input type="file" accept="image/*" multiple onchange="readScreens(this.files)"></label>'+btn('粘贴账单文字','scanText()','action')+'<p class="planNote">首次使用需下载约 9 MB 识别组件。图片不会上传，核对后才会记账。</p>')
}
function scanText(){modal('账单文字','<textarea id="billText" placeholder="麦当劳 12月15日 08:30 -23.50"></textarea>'+btn('识别文字','parseText()','action addTone')+'<small>每笔消费请保留日期、商家和金额。</small>');$('#billText').value=rawBills}
function parseText(){failedPhotos.clear();rawBills=$('#billText').value;scans=rawBills.split(/\n===\n/).flatMap(s=>parseBills(s));reviewBills()}
function stopScan(){scanJob++;workerOCR?.terminate();workerOCR=null}
dlg.addEventListener('close',()=>{if(!dlg.open){stopScan();scans=[];rawBills=''}})
function loadOCR(){
 if(window.Tesseract)return Promise.resolve()
 return new Promise((ok,fail)=>{let s=document.createElement('script');s.src='ocr/tesseract.min.js';s.onload=ok;s.onerror=fail;document.head.append(s)})
}
async function scanImage(file){
 let bitmap=await createImageBitmap(file)
 let scale=Math.min(bitmap.width>=560?1:1.7,1260/bitmap.width,7200/bitmap.height),cv=document.createElement('canvas')
 cv.width=Math.round(bitmap.width*scale);cv.height=Math.round(bitmap.height*scale)
 let ctx=cv.getContext('2d',{willReadFrequently:true})
 ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(bitmap,0,0,cv.width,cv.height);bitmap.close()
 let id=ctx.getImageData(0,0,cv.width,cv.height),a=id.data,sum=0
 for(let i=0;i<a.length;i+=128)sum+=a[i+1]
 cv.cards=findCards(a,cv.width,cv.height)
 let invert=sum/(a.length/128)<120
 for(let i=0;i<a.length;i+=4){let l=.3*a[i]+.59*a[i+1]+.11*a[i+2];a[i]=a[i+1]=a[i+2]=((invert?255-l:l)-177)*1.6+180}
 ctx.putImageData(id,0,0)
 return cv
}
async function timedScan(task,ms=60000){
 let timer
 try{return await Promise.race([task,new Promise((_,fail)=>{timer=setTimeout(()=>{task.then(w=>w?.terminate?.(),()=>{});fail(new Error('timeout'))},ms)})])}
 finally{clearTimeout(timer)}
}
let failedPhotos=new Map()
function failureRows(){
 return Array.from(failedPhotos,([n,x])=>btn('图 '+n+' · '+x.reason+'　重试','retryPhoto('+n+')','action')).join('')
}
function retryPhoto(n){
 const failure=failedPhotos.get(n)
 if(!failure)return
 if($('.scanLine'))refreshScan()
 for(const x of scans)x.kept=true
 return readScreens([failure.file],n)
}
function cancelPhotoRetry(){
 stopScan();reviewBills(failureRows())
}
dlg.addEventListener('close',()=>{if(!dlg.open){failedPhotos.clear();stopScan()}})
async function readScreens(files,retry=0){
 if(!retry){failedPhotos.clear();scans=[];rawBills=''}
 let batch=Array.from(files);if(!batch.length)return
 stopScan();let job=scanJob,idx=0,errors=0
 modal('正在识别','<p class="planNote" id="scanMsg">加载本机识别组件…</p><progress id="progress" max="1" value="0"></progress>'+btn('取消',retry?'cancelPhotoRetry()':'stopScan();dlg.close()','action'))
 let status=$('#scanMsg'),progress=$('#progress')
 try{
  await timedScan(loadOCR());if(job!==scanJob)return
  let worker=await timedScan(Tesseract.createWorker(['chi_sim','eng'],1,{workerPath:'ocr/worker.min.js',workerBlobURL:false,langPath:new URL('ocr',location.href).href,corePath:new URL('ocr/core.js',location.href).href,logger:m=>{if(job===scanJob&&m.status==='recognizing text')progress.value=(idx+m.progress)/batch.length},errorHandler:()=>{}}))
  if(job!==scanJob){await worker.terminate();return}
  workerOCR=worker
  await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'})
  let results=[],cardsByPhoto=[],reasons=[]
  for(let file of batch){
   if(job!==scanJob)return
   status.textContent='正在读取第 '+(idx+1)+' / '+batch.length+' 张截图'
   try{
    reasons[idx]='图片读取失败'
    let canvas=await timedScan(scanImage(file))
    reasons[idx]='识别失败'
    let r
    if(canvas.cards?.length){
     let found=await paymentRows(canvas,worker,job)
     cardsByPhoto[idx]=found
     r={data:{text:found.map(x=>x.context).join('\n')}}
    }else{
     await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''})
     r=await timedScan(worker.recognize(canvas),120000)
    }
    canvas.width=canvas.height=0
    if(job!==scanJob)return
    results.push(r.data.text.trim());reasons[idx]="未找到消费金额"
   }catch(err){if(err.message==='timeout')reasons[idx]='识别超时';results.push('')}
   idx++
  }
  if(job!==scanJob)return
  const recovered=results.flatMap((s,j)=>{
   const photo=retry||j+1,rows=cardsByPhoto[j]||parseBills(s)
   if(!rows.length)failedPhotos.set(photo,{file:batch[j],reason:reasons[j]})
   else failedPhotos.delete(photo)
   return rows.map(x=>({...x,photo}))
  })
  rawBills=[rawBills,...results].filter(Boolean).join('\n===\n')
  scans.push(...recovered)
  reviewBills(failureRows())
 }catch(err){
  if(job!==scanJob)return
  batch.forEach((file,i)=>failedPhotos.set(retry||i+1,{file,reason:err.message==='timeout'?'组件加载超时':'组件加载失败'}))
  reviewBills(failureRows())
 }
 finally{if(job===scanJob)stopScan()}
}
function duplicate(x,i){

 return !!scanMatch(x,i)
}
function refundSignal(x){
 return /退款|已退|退回|退货|冲正|全额退|部分退|退还|返还/.test([x.status,x.context,x.n].join(' '))
}
function reviewBills(errors=''){
 if(!scans.length){modal('没有找到消费金额',errors+'<p class="planNote">请裁掉无关内容，保留实付金额；也可以修正识别出的文字。</p>'+btn('查看或修改文字','scanText()','action')+btn('重新选图','scanMenu()','action'));return}
 modal('核对截图账单','<p class="planNote">请核对实际扣款账户。分类可修改，菜名等内容选填。缺少日期时可统一补充。转账、退款和残缺记录默认不选。</p>'+errors+'<label>统一扣款账户'+accounts(scanAcct)+'</label><div class="pair"><label>补充缺失日期<input id="fillDate" type="date"></label><label>补充缺失分类<select id="fillCat"><option value="-1">请选择</option>'+opts(cats.slice(0,9),-1)+'</select></label></div><div class="batchActions">'+btn('填入并勾选完整消费','fillBills()','chip')+(scans.some(x=>x.kind!=null)?'':btn('修正原文','scanText()','chip'))+'</div>'+scans.map((x,i)=>{
 if(x.refundHint||refundSignal(x)){x.risky=true;x.refundHint=true}
 if(x.c<0&&!x.risky)Object.assign(x,classify(x.n))
 if(x.c>=0&&!x.risky)x.note=''
 if(!x.kept){Object.assign(x,inferred(x.n));x.checked=x.likely&&!x.risky&&!duplicate(x,i)&&x.d<=today}
 return '<section class="scanLine">'+payHeading(x)+'<div class="flex"><input type="checkbox" aria-label="记入第'+(i+1)+'笔" '+(x.checked?'checked':'')+'><input maxlength="24" placeholder="账单名称" value="'+esc(x.n)+'"><input type="number" aria-label="金额" placeholder="金额" value="'+(x.v?(x.v/100).toFixed(2):'')+'" min=".01" step=".01"></div><div class="flex"><input type="date" aria-label="日期" value="'+x.d+'"><input type="time" aria-label="时间" value="'+x.time+'"><select aria-label="分类"><option value="-1">待分类</option>'+opts(cats.slice(0,9),x.c)+'</select></div><div class="flex scanExtra"><select aria-label="二级分类">'+(x.c>=0?options(x.c,x.sub):'<option value="">未细分</option>')+'</select><input maxlength="32" aria-label="消费内容" placeholder="消费内容（选填）" value="'+esc(x.food||'')+'"></div>'+dimPanel(x)+'<small class="warn">'+(x.photo?'图 '+x.photo+'　':'')+[x.note||(x.risky?'可能是退款或非消费':''),x.implicit?'日期推算':'',!x.note&&!x.likely&&!x.risky?'请核对':''].filter(Boolean).join(' · ')+'</small><small class="warn scanMatch"></small>'+(x.refundHint?'<label class="warn"><input type="checkbox" class="notRefund" '+(x.clearedRefund?'checked':'')+'>已核实是消费，退款字样为误识别</label><small>真实退款请取消勾选，到账单明细选择「原单退款」。</small>':'')+'<details><summary>识别原文</summary>'+esc(x.context)+'</details></section>'
 }).join('')+'<div class="scanBottom">'+btn('','commitScan()','action addTone')+'<small id="scanError" class="warn"></small></div>')
 const f=dlg.querySelector('form');f.oninput=refreshScan;refreshScan();dlg.scrollTop=0
}
function payHeading(x){
 if(x.kind==null)return ''
 return '<div class="payHead"><b>'+(['闪购','荷包','亲情'][x.kind]||'支付')+'</b>'+esc(x.n||'未知平台')+'<span>'+esc([x.status,x.method].filter(Boolean).join(' · '))+'</span></div>'
}
function fillBills(){
 delete $('.scanBottom').dataset.pending
 let d=$('#fillDate').value,c=+$('#fillCat').value,lines=dlg.querySelectorAll('.scanLine')
 lines.forEach((row,i)=>{
  let dt=row.querySelector('[type=date]'),cat=row.querySelector('select')
  if(!dt.value&&d){dt.value=d;syncDate(dt)}
  if(!scans[i].risky&&+cat.value<0&&c>=0)cat.value=c
 })
 refreshScan()
 lines.forEach((row,i)=>{
  let x=scans[i]
  row.querySelector('[type=checkbox]').checked=x.checked=!!(x.d&&x.time&&x.c>=0&&x.v&&x.n&&!x.risky&&!duplicate(x,i)&&x.d<=today)
 })
 refreshScan()
}
function refreshScan(e){
 if(e?.type==='input')delete $('.scanBottom').dataset.pending
 scanAcct=+dlg.querySelector('[name=a]').value
 document.querySelectorAll('.scanLine').forEach((row,i)=>{
  let [check,n,v,d,t]=row.querySelectorAll('input'),x=scans[i]
  const [cat,sub]=row.querySelectorAll('select'),food=row.querySelector('.scanExtra input')
  if(x.c!==+cat.value||x.n!==n.value.trim()){
   let rule=classify(n.value.trim())
   if(x.n!==n.value.trim()){let prev=inferred(x.n),next=inferred(n.value.trim());for(let key of dims){let f=row.querySelector('[name='+key+']');if(!f.value||f.value===prev[key])f.value=next[key]}if(rule.c>=0)cat.value=rule.c}
   sub.innerHTML=+cat.value>=0?options(+cat.value,rule.c===+cat.value?rule.sub:''):'<option value="">未细分</option>'
  }
  for(let key of dims)x[key]=row.querySelector('[name='+key+']').value.trim()
  row.querySelector('.dimPanel summary').textContent=dims.map(k=>x[k]).filter(Boolean).join(' · ')||'平台、商家和标签（选填）'
  food.placeholder=x.tags.includes('外卖')?'吃了什么（选填）':'消费内容（选填）'
  Object.assign(x,{food:food.value.trim(),checked:check.checked,n:n.value.trim(),v:money(v.value),d:d.value,time:t.value,c:+row.querySelector('select').value})
  cat.syncChoice?.();sub.syncChoice?.()
  x.sub=sub.value
  x.clearedRefund=!!row.querySelector(".notRefund")?.checked
  row.querySelector('.scanMatch').textContent=scanMatch(x,i)
 })
 let selected=scans.filter(x=>x.checked)
 $('.scanBottom button').textContent='记入 '+selected.length+' 笔 · ¥'+fmt(total(selected));$('#scanError').textContent=''
}
function commitScan(){
 refreshScan()
 let selected=scans.filter(x=>x.checked),bad=t=>{$('#scanError').textContent=t;pulse('fail')}
 if(!selected.length)return bad('请勾选要保存的消费。')
 if(selected.some(x=>(x.refundHint||refundSignal(x))&&!x.clearedRefund))return bad('退款请在原单处理。若确为消费，请先核实误识别。')
 if(selected.some(x=>x.c<0))return bad('请先选择消费分类。')
 if(selected.some(x=>!x.n||!x.d||!(x.v>0&&x.v<=9999999999)))return bad('请补齐商家、日期和有效金额。')
 let doubtful=selected.filter(x=>x.risky||duplicate(x,scans.indexOf(x)))
 const footer=$('.scanBottom'),signature=JSON.stringify([scanAcct,selected])
 if(doubtful.length&&footer.dataset.pending!==signature){
  footer.dataset.pending=signature
  footer.querySelector('button').textContent='确认按支出记入 '+selected.length+' 笔'
  return bad('其中 '+doubtful.length+' 笔涉及疑似重复、退款或信息不全。未来支出只存待扣。')
 }
 delete footer.dataset.pending
 const batch=nextBatch()
 let rows=selected.map(x=>({batch,d:x.d,time:x.time,v:x.v,n:x.n,c:x.c,sub:x.sub,food:x.food,...getDims(x),a:scanAcct}))
 const waiting=rows.filter(postOrWait).length
 if(!save())return bad(saveError)
 setHomeDay(rows.map(x=>x.d).sort().at(-1));dlg.close();render();pulse('ok');toast('已记入 '+(rows.length-waiting)+' 笔'+(waiting?'，待扣 '+waiting+' 笔':''));scrollTo(0,0)
}
