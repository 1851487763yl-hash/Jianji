for(let c=0;c<6;c++){
 const extra=Object.entries(brands).filter(([,v])=>v[0]===c).map(([n])=>[n,'brand'])
 subs[c].splice(c===0?3:Math.min(2,subs[c].length),0,...extra)
}
function credits(){
 modal('图标来源','<p>银行标志来自 <a href="https://github.com/icongo/bank-logos" target="_blank" rel="noopener">icongo / bank-logos</a> · <a href="icons/bank/LICENSE.txt" target="_blank" rel="noopener">MIT</a>，标志归各银行所有。卡面渐变由简记设计。</p><p>护肤、口腔、剃须、洗护和家清标识取自品牌网站、公开资料与商品包装。John Jeff 使用瓶身原字标分行排版。其他商家图标取自品牌网站、应用商店及公开品牌资料。<a href="icons/local/sources.json" target="_blank" rel="noopener">查看来源清单</a>。图标已随页面保存，无需另外联网加载。</p><h3>Simple Icons</h3><small>来自 <a href="https://simpleicons.org" target="_blank" rel="noopener">Simple Icons</a> · CC0 1.0，按界面调整配色。</small><h3>Arcticons</h3><small>作者 Donnnno 和 <a href="https://github.com/Arcticons-Team/Arcticons" target="_blank" rel="noopener">Arcticons 团队</a>。以下图标调整了配色和线宽，沿用 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a> 许可。<br><br>'+Object.keys(brands).filter(n=>brands[n][3]==='Arcticons').join('、')+'。</small>')
}
let revealed=-1
function sealCards(){
 document.querySelectorAll('.card').forEach(card=>{
  const i=+card.dataset.account
  let cover=card.querySelector('.walletFilm')
  const sealed=prefs.film&&i===sel&&!hide&&revealed!==i
  card.classList.toggle('sealed',!!sealed)
  if(!sealed){
   if(cover){
    cover.motion.dispose();cover.remove()
    card.querySelector('.detail').removeAttribute('aria-hidden')
    card.removeAttribute('aria-label')
   }
   return
  }
  if(cover)return
  cover=document.createElement('span');cover.className='walletFilm'
  cover.innerHTML='<span class="frost"><span class="pull grip">撕开查看余额</span></span>'
  card.appendChild(cover)
  const detail=card.querySelector('.detail')
  detail.setAttribute('aria-hidden','true')
  card.setAttribute('aria-label',A[i].n+'，点击或撕开查看余额')
  bindCover(cover,()=>{
   revealed=i;card.classList.remove('sealed');cover.remove();detail.removeAttribute('aria-hidden');card.removeAttribute('aria-label')
  })
 })
}
function netValue(){
 return big(A.reduce((s,a)=>s+(a.removed?0:a.v),0)+owed(-1)-owed(1))
}
function netDisplay(){
 if(!prefs.film||hide)return netValue()
 return '<button type="button" class="netFilm" aria-label="撕膜查看净资产"><span class="netMask" aria-hidden="true">¥ ••••••</span><span class="netGlass"><span class="grip">撕膜查看</span></span><span class="netCurl"></span></button>'
}
function wireNet(){
 const cover=document.querySelector('.netFilm')
 if(!cover)return
 bindCover(cover,()=>{
  if(!cover.isConnected)return
  const slot=cover.parentElement
  cover.outerHTML=netValue()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   slot.querySelector('.big').animate([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
 })
}
function bindCover(cover,done){
  const m=cover.motion=filmMotion(cover,cover.querySelector('.netGlass')||cover.firstChild,done)
  let start=null,moved=false
  cover.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   start=[e.clientX,e.clientY];moved=false;cover.setPointerCapture(e.pointerId);m.start(e)
  }
  cover.onpointermove=e=>{
   if(start===null)return
   if(Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)moved=true
   if(moved)m.move(e)
  }
  cover.onpointerup=()=>{if(start===null)return;start=null;if(moved)m.release();else m.finish()}
  cover.onpointercancel=cover.onlostpointercapture=()=>{if(start!==null){start=null;m.release(true)}}
  cover.onclick=e=>{e.stopPropagation();if(e.detail===0)m.finish()}
  cover.openFilm=()=>m.finish()
}

// Re-cover previously viewed figures when the wallet goes into the background.
function protectWallet(){
 if(!prefs.film)return
 opened.clear();revealed=-1
 if(page===0||page===3){
  const scroller=$('.scroll'),left=scroller?.scrollLeft
  render(false)
  if(scroller&&$('.scroll'))$('.scroll').scrollLeft=left
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)protectWallet()})
window.addEventListener('pagehide',protectWallet)
