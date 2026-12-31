// Render the free part in viewport space, outside the card's overflow clip.
function foilLayer(surface,axis,tab){
 const theta0=axis*Math.PI/2,vertical=axis%2!==0
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 if(!g)return null
 canvas.className='freeFilm';canvas.setAttribute('aria-hidden','true')
 const r=surface.getBoundingClientRect(),w=vertical?r.height:r.width,h=vertical?r.width:r.height
 if(!w||!h)return null
 const size=Math.ceil(Math.hypot(w,h)*1.68),half=size/2,dpr=Math.min(2,devicePixelRatio||1,1280/size)
 canvas.width=canvas.height=Math.ceil(size*dpr)
 canvas.style.width=canvas.style.height=size+'px'
 g.scale(dpr,dpr);containPeel(canvas,surface)
 const {sin,cos,exp}=Math
 const tabWidth=tab?.offsetWidth,tabHeight=tab?.offsetHeight
 const sx=scrollX,sy=scrollY
 const px=r.left+r.width/2,py=r.top+r.height/2
 let x0=px,y0=py,launch=-105,fall=0,angle=0,velocity=0
 function draw(p,lean,t=-1){
  const free=t>=0,T=Math.max(0,t),settle=1-exp(-5*T)
  if(!free){
   x0=px+sx-scrollX;y0=py+sy-scrollY
  }
  const spin=free?T*angle+.16*sin(5*T):0
  const pitch=free?T*5.8+.38*sin(5*T):0
  const x=x0+velocity*(1-exp(-3*T))/3+w*.095*sin(6*T)
  const y=y0+fall*T*T+launch*T+13*sin(8*T)
  canvas.style.transform='translate3d('+(x-half)+'px,'+(y-half)+'px,0)'
  g.clearRect(0,0,size,size)
  if(p<.001)return
  g.save();g.translate(half,half);g.rotate(theta0+spin)
  const skew=lean*4*p*(1-p),N=Math.max(18,Math.min(46,Math.ceil(w/8)))
  const clamp=v=>Math.max(0,Math.min(1,v))
  const upper=clamp(p-skew),lower=clamp(p+skew)

  // Integrate tangents to maintain sheet length through the moving bend.
  function edge(f,side){
   let X=w*(.5-f),Z=0
   const points=[]
   for(let i=0;i<=N;i++){
    const u=i/N,dist=u*f
    const theta=(2.52-1.90*p)*(1-exp(-19*dist))*(1-settle)
     +settle*(.49*sin(5*u-9*T)+.24*sin(8*u-4*T+side))
    if(i){X+=cos(theta)*f*w/N;Z+=sin(theta)*f*w/N}
    const radius=Math.min(h*.16,21),dx=Math.min(f*(1-u),1-f+dist)*w
    const corner=dx<radius?radius-Math.sqrt(Math.max(0,radius*radius-(radius-dx)**2)):0
    const Y=side*(h/2-corner)+u*f*(lean*h*.5-10)+settle*h*.085*sin(6*u-9*T+side)
    const tilt=pitch+settle*(u-.5)*.72
    const depth=Z*cos(tilt)+Y*sin(tilt)
    const zoom=1/(1-depth/(w*4))
    points.push({x:X*zoom,y:(Y*cos(tilt)-Z*sin(tilt)-Z*.28)*zoom,theta})
   }
   return points
  }
  const top=edge(upper,-1),bot=edge(lower,1)
  const path=(a,b)=>{
   g.beginPath();g.moveTo(top[a].x,top[a].y)
   for(let i=a+1;i<=b;i++)g.lineTo(top[i].x,top[i].y)
   for(let i=b;i>=a;i--)g.lineTo(bot[i].x,bot[i].y)
   g.closePath()
  }
  const opacity=Math.min(1,p*14)
  g.globalAlpha=opacity
  if(!free){
   g.save();g.translate(-3,6*p+2);path(0,N)
   g.shadowBlur=12*dpr;g.shadowColor='#17274460';g.fillStyle='#1b29451c';g.fill();g.restore()
  }
  path(0,N)
  const glaze=g.createLinearGradient(-w*.52,-h*.37,w*.52,h*.45)
  ;['#c0def891','#edf8ff96','#b8d4ef85','#fbf9ffac','#adc4e994'].forEach((v,i)=>glaze.addColorStop(i/4,v))
  g.fillStyle=glaze;g.fill()
  for(let i=0;i<N;i++){
   const u=i/N,theta=top[i].theta
   let shade=.16+.29*Math.abs(sin(theta+pitch*.7))
   const gleam=Math.pow(Math.max(0,cos(5*u+theta-2.6*p+pitch*1.6)),18)
   const light=Math.pow(Math.max(0,cos(theta-.83+pitch)),40)
   const a=top[i],b=bot[i]
   const band=g.createLinearGradient(a.x,a.y,b.x,b.y)
   band.addColorStop(0,'rgba(255,255,255,'+(.09+gleam*.65+light*.21)+')')
   band.addColorStop(.6,'rgba(75,107,157,'+shade*.63+')')
   band.addColorStop(1,'rgba(235,252,255,'+(.15+light*.69)+')')
   path(i,i+1);g.fillStyle=band;g.fill()
  }
  path(0,N);g.strokeStyle='#ffffffce';g.lineWidth=1;g.stroke()
  // The tab shares the sheet's free edge, including while falling.
  if(tab&&tab.firstChild.naturalWidth){
   const image=tab.firstChild,tw=tabWidth,th=tabHeight
   const at=axis===0?N:axis===2?0:Math.round(N*(1-.5/Math.max(.5,axis===1?upper:lower)))
   const a=top[at],b=bot[at]
   const along=axis===1?0:axis===3?1:.5
   const attached=axis===0||free||(axis%2&&(axis===1?upper:lower)>=.5)
   if(attached){
    g.save()
    g.translate(a.x+(b.x-a.x)*along,a.y+(b.y-a.y)*along)
    g.rotate(-theta0+(axis===0?Math.atan2(a.x-b.x,b.y-a.y):0))
    if(axis===0)g.scale(Math.cos((a.theta+b.theta)*.5),Math.min(1.2,Math.hypot(a.x-b.x,b.y-a.y)/h))
    g.globalAlpha=1
    g.drawImage(image,-tw*.39,-th/2,tw,th)
    g.restore()
   }
  }
  if(!free){
   let a=top[0],b=bot[0]
   g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y)
   g.shadowColor='#20365785';g.shadowBlur=7*dpr;g.shadowOffsetX=-3
   g.strokeStyle='#fcffffe0';g.lineWidth=1.7;g.stroke()
  }
  g.restore()
 }
 return {draw,remove:()=>canvas.remove(),drop(lean,speed){
  velocity=Math.max(-300,Math.min(150,(innerWidth/2-x0)*1.2-Math.cos(theta0)*speed*110))
  angle=(lean>0?-1:1)*(1.05+Math.min(1,speed))
  launch=-105-Math.sin(theta0)*(175+speed*125)
  fall=Math.max(850,innerHeight*1.38)
  const start=performance.now()
  function tick(now){
   if(!canvas.isConnected||lessMotion.matches){canvas.remove();return}
   const t=Math.max(0,(now-start)/1000)
   if(y0+fall*t*t+launch*t-half>innerHeight+20||t>2){canvas.remove();return}
   draw(1,lean,t);requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 }}
}
// A narrow strip rolls along a straight edge, without stretching the card mesh.
function stripLayer(surface,axis){
 const edge=surface.querySelector('.netCurl'),vertical=axis%2
 Object.assign(edge.style,{width:vertical?'100%':'15px',height:vertical?'13px':'86%',
  background:'linear-gradient('+['to right','to bottom','to left','to top'][axis]+',#728dad55,#f9ffff 32%,#dceafa 52%,#9eb8d288 82%,#fff9)'})
 return {draw(p){
  const offset=100*(axis<2?1-p:p)+'%'
  edge.style.left=vertical?'50%':offset
  edge.style.top=vertical?offset:'50%'
  edge.style.opacity=Math.min(1,p*10)
  edge.style.transform='translate(-50%,-50%) scale'+(vertical?'Y':'X')+'('+Math.min(1,p*9)+')'
 },remove(){edge.style.opacity=0},drop(){
  const r=edge.getBoundingClientRect(),piece=edge.cloneNode()
  piece.classList.add('fallingFilm')
  Object.assign(piece.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',transform:'none',zIndex:9999})
  containPeel(piece,surface)
  const sign=axis<2?-1:1
  const anim=piece.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+sign*8+'px,5px) rotate('+sign*6+'deg)',opacity:.9,offset:.3},{transform:'translate('+sign*18+'px,65px) rotate('+sign*21+'deg)',opacity:0}],{duration:320,easing:'ease-in'})
  anim.onfinish=anim.oncancel=()=>piece.remove()
  setTimeout(()=>piece.remove(),500)
 }}
}
function filmMotion(surface,frost,done){
 const strip=surface.classList.contains('netFilm')
 let tab=null,stripWidth=0
 if(prefs.pullStyle!=='center'){
  frost.firstElementChild.classList.remove('grip')
  if(!strip&&!surface.classList.contains('mini'))frost.firstElementChild.textContent='撕膜查看余额'
  tab=document.createElement('span')
  tab.className='sheetTab'
  tab.setAttribute('aria-hidden','true')
  tab.innerHTML='<img src="film-tab.svg?v=2" alt="" draggable="false">'
  surface.append(tab)
 }
 let sheet=null,p=0,lean=.16,speed=0,frame=0,drag=null,opening=false,step=0
 let pending=0
 function flushDrag(){
  pending=0
  if(drag&&surface.isConnected)paint(p)
 }
 let axis=0
 const reduce=()=>lessMotion.matches
 function paint(v){
  p=v
  const skew=strip?0:lean*4*p*(1-p)
  const cut=z=>Math.min(1,Math.max(0,1-z))
  const point=(x,y)=>{
   for(let k=0;k<axis;k++)[x,y]=[1-y,x]
   return (x*100)+'% '+(y*100)+'%'
  }
  frost.style.clipPath='polygon('+[point(0,0),point(cut(p-skew),0),point(cut(p+skew),1),point(0,1)].join(',')+')'
  frost.firstElementChild.style.opacity=Math.max(0,1-4*p)
  if(!sheet&&p>0&&!reduce())sheet=(strip?stripLayer:foilLayer)(surface,axis,tab)
  if(tab){
   // Hide the stationary copy only when the tab is on the moving edge.
   const carried=axis===0||axis===1&&p-skew>=.5||axis===3&&p+skew>=.5
   tab.style.visibility=p>=.001&&carried&&!strip?'hidden':''
   if(strip){
    tab.style.transform=axis===0?'translateX('+(-p*stripWidth)+'px)':''
    tab.style.opacity=String(Math.min(1,(1-p)*6,axis%2?Math.max(0,3-p*5):1))
   }
  }
  sheet?.draw(p,lean)
 }
 function finish(open=true){
  if(opening)return
  cancelAnimationFrame(pending);pending=0;opening=open;drag=null;cancelAnimationFrame(frame)
  if(strip&&tab&&!stripWidth)stripWidth=surface.clientWidth
  const from=p,start=performance.now(),duration=open?Math.max(140,(1-p)*(strip?350:590)/(1+.45*speed)):250
  function tick(now){
   if(!surface.isConnected){sheet?.remove();return}
   const t=reduce()?1:Math.min(1,Math.max(0,(now-start)/duration))
   paint(open?from+(1-from)*(t*t*(1.65-.65*t)):from*(1-t)**3)
   if(t<1){frame=requestAnimationFrame(tick);return}
   if(open&&strip&&!reduce()){sheet?.drop();sheet=null}
   if(open){pulse('peel');done();if(!reduce())sheet?.drop(lean,speed);else sheet?.remove()}
   else {sheet?.remove();axis=0;lean=.16;speed=0}
   sheet=null
  }
  if(reduce())tick(start);else frame=requestAnimationFrame(tick)
 }
 return {finish,start(e){
  if(opening)return
  cancelAnimationFrame(frame)
  const b=surface.getBoundingClientRect()
  stripWidth=b.width
  const time=performance.now()
  drag={x:e.clientX,y:e.clientY,b,samples:[[time,0]],time,from:p,handle:!!tab&&!!e.target?.closest?.('.sheetTab'),locked:p>.002}
  speed=0;step=0
 },move(e){
  if(!drag)return
  const now=performance.now(),dx=drag.x-e.clientX,dy=drag.y-e.clientY,b=drag.b
  if(!drag.locked){
   if(Math.hypot(dx,dy)<5)return
   axis=drag.handle?0:Math.abs(dx)>=Math.abs(dy)?(dx>0?0:2):(dy>0?1:3)
   drag.locked=true
  }
  const dir=axis<2?1:-1,vertical=axis%2
  const shift=drag.handle&&axis===0?Math.hypot(Math.max(0,dx),dy*.72):dir*(vertical?dy:dx),cross=dir*(vertical?dx:-dy)
  const length=Math.max(1,vertical?(strip?Math.max(78,b.height):b.height):b.width)
  const span=Math.max(1,vertical?b.width:b.height)
  const anchor=dir*(vertical?b.left+b.width/2-drag.x:drag.y-b.top-b.height/2)
  lean=Math.min(.32,Math.max(-.32,(anchor*.42+cross*.56)/span))
  // Sample a time window, independent of touch and display refresh rates.
  const samples=drag.samples
  if(now>drag.time)samples.push([now,shift])
  else samples[samples.length-1][1]=shift
  while(samples.length>2&&samples[1][0]<=now-40)samples.shift()
  const [time,distance]=samples[0]
  if(now-time>=1)speed=Math.min(2,Math.max(0,(shift-distance)/(now-time)))
  drag.time=now
  const value=Math.min(.99,Math.max(0,drag.from+shift/length))
  p=value
  if(!pending)pending=requestAnimationFrame(flushDrag)
  if(Math.floor(p*5)>step){step=Math.floor(p*5);pulse('tick')}
 },release(cancel=false){
  if(!drag)return
  if(performance.now()-drag.time>100)speed=0
  finish(!cancel&&(p>.32||p>.12&&speed>.45))
 },dispose(){cancelAnimationFrame(pending);cancelAnimationFrame(frame);sheet?.remove();drag=null}}
}

// Keep the free sheet in the source card's bounds, even while it falls.
function containPeel(node,surface){
 const r=(surface.closest('.card,.mini,.netFilm')||surface).getBoundingClientRect()
 const bottom=Math.min(r.bottom,document.querySelector('footer')?.getBoundingClientRect().top??innerHeight)
 const wrap=document.createElement('div')
 Object.assign(wrap.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'8',clipPath:'inset('+r.top+'px '+(innerWidth-r.right)+'px '+(innerHeight-bottom)+'px '+r.left+'px round 16px)'})
 wrap.append(node);document.body.append(wrap)
 const observer=new MutationObserver(()=>{if(!wrap.childNodes.length){observer.disconnect();wrap.remove()}})
 observer.observe(wrap,{childList:true})
}
