// Compare normalized orange silhouettes, never persist source screenshots.
function paymentAnchors(data,w,h){
 const orange=i=>data[i]>196&&data[i]-data[i+1]>39&&data[i]-data[i+2]>110
 const hits=[]
 for(let y=0;y<h;y++){
  let l=w,r=0,count=0
  for(let x=Math.floor(w*.046);x<w*.148;x++)if(orange((y*w+x)*4)){l=Math.min(l,x);r=x;count++}
  if(count<w*.003)continue
  let p=hits.at(-1)
  if(!p||y-p.b>w*.008){p={t:y,b:y,l,r};hits.push(p)}
  p.b=y;p.l=Math.min(l,p.l);p.r=Math.max(r,p.r)
 }
 return hits.filter(p=>p.b-p.t>w*.042&&p.b-p.t<w*.097&&p.r-p.l>w*.04&&p.r-p.l<w*.09).map(p=>{
  let hist=new Array(144).fill(0),nx=p.r-p.l+1,ny=p.b-p.t+1
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(orange(((p.t+y)*w+p.l+x)*4))hist[12*Math.floor(y*12/ny)+Math.floor(x*12/nx)]+=144/(nx*ny)
  return {top:p.t,sig:hist.map(v=>Math.min(9,Math.round(9*v))).join('')}
 })
}
const payShapes=["001599986000017898889710178898889870588898889883982232001129945390100308920132100018816803005027699999999893078898889850006898889500000298863000","000039930000000017710000001002100200058400006840499400007993786002100785995049920797884028710685699100003995188733348870049999999920001478864000","014875698500177449634760562784277274626742447525909808708928837919729547481730136183055167751540018628817500001861176000000188960000000016500000"]
function findCards(data,w,h){
 const marks=paymentAnchors(data,w,h).map(p=>{
  let scores=payShapes.map(sig=>Array.from(sig,(v,i)=>Math.abs(v-p.sig[i])).reduce((a,b)=>a+b,0)/144)
  let min=Math.min(...scores)
  return {...p,kind:min<1.65?scores.indexOf(min):-1,min}
 })
 if(!marks.some(p=>p.kind>=0))return []
 // A message list has white rounded rectangles on a light gray background.
 let regions=[]
 for(let y=0;y<h;y++){
  let white=0
  for(let i=1;i<=18;i++)if(data[4*(y*w+Math.floor(w*i/19))+1]>=251)white++
  if(white<11)continue
  let p=regions.at(-1)
  if(!p||y-p.end>.022*w)regions.push({start:y,end:y})
  else p.end=y
 }
 const cards=[]
 for(let reg of regions){
  if(reg.end-reg.start<w*.21)continue
  let mark=marks.find(p=>p.top>reg.start&&p.top<reg.start+w*.10)
  let top=mark?.top??reg.start+w*.047
  let band=[]
  for(let y=Math.round(top+w*.135);y<Math.min(reg.end,top+w*.325);y++){
   let count=0
   for(let x=Math.floor(.29*w);x<.71*w;x++)if(data[(y*w+x)*4+1]<117)count++
   if(count<.008*w)continue
   if(band.length&&y-band.at(-1)>w*.009&&band.length<w*.03)band=[]
   band.push(y)
  }
  if(band.length<w*.021&&!mark)continue
  let bottom=band.at(-1)||reg.end
  cards.push({top,kind:mark?.kind??-1,y:band[0]||reg.end,bottom,partial:bottom>h-.014*w||band.length<w*.039,end:reg.end})
 }
 return cards.some(x=>x.kind>=0)?cards:[]
}
async function paymentRows(cv,worker,job){
 const w=cv.width,h=cv.height,rows=[]
 async function piece(x,y,width,height,digits=false){
  if(job!==scanJob)throw Error('cancel')
  let part=document.createElement('canvas')
  let scale=Math.min(4,2121/w)
  part.width=Math.round(width*scale);part.height=Math.round(height*scale)
  let ctx=part.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,part.width,part.height)
  ctx.drawImage(cv,Math.round(x*w),Math.round(y),Math.round(width),Math.round(height),0,0,part.width,part.height)
  let result=await timedScan(worker.recognize(part,{tessedit_pageseg_mode:'7',tessedit_char_whitelist:digits?'0123456789.:':''}))
  return result.data.text.replace(/\s+/g,'')
 }
 for(let card of cv.cards){
  let {top,y,bottom,kind,partial}=card
  const name=['淘宝闪购','支付宝小荷包','亲情卡'][kind]||''
  let timeText=await piece(.146,top+.036*w,.182*w,.05*w,true)
  let value=partial?'':await piece(.34,y-.016*w,.39*w,bottom-y+.035*w,true)
  let status=await piece(.34,y-.076*w,.32*w,.067*w)
  let method=partial?'':await piece(.215,bottom+.087*w,.224*w,.063*w)
  method=method.match(/花呗|余额宝|支付宝余额|银行卡|信用卡/)?.[0]||''
  let title=name||await piece(.15,top-.008*w,.64*w,.046*w)
  let tm=timeText.match(/([01]\d|2[0-3]):([0-5]\d)/)
  let time=tm?tm[0]:''
  let v=/^\d{1,7}\.\d\d$/.test(value)?money(value):0
  let transfer=/转入|转出|转账|充值|提现|退款|已退|失败|已撤销|已关闭|已取消|待付款/.test(status)||kind===1
  let note=partial?'截图不完整，补全后再记':transfer?'非消费或未完成，默认排除':kind===0?'平台订单，请确认用途':kind===2?'代扣，请确认用途':'请核对商家和用途'
  rows.push({n:title.slice(0,24),d:'',time,v,c:-1,sub:'',kind,method,status,note,partial,risky:transfer||partial||!v,likely:false,context:[title,timeText,status,value,method].join('  ')})
 }
 return rows
}
