const symbols=['🍚','🍜','🍔','🥤','☕','🍓','🥐','🛒','🚇','🚙','🚲','🛫','🏠','📱','📷','💻','👕','🎮','🎧','🎬','🏋️','🏃','💊','🐾','🎁','💰','🧾','⭐','🦆','💜']
const builtins=subs.map(list=>list.slice())
function checkExtra(xs){
 if(!Array.isArray(xs))throw Error('分类数据异常')
 let keys=new Set()
 for(let x of xs){
  if(!Array.isArray(x)||x.length!==3)throw Error('缺少分类信息')
  let [c,n,g]=x
  if(!Number.isInteger(c)||!builtins[c]||typeof n!=='string'||!n.trim()||n.length>16||!symbols.includes(g)||keys.has(c+':'+n)||builtins[c].some(t=>t[0]===n))throw Error('分类格式不正确')
  keys.add(c+':'+n)
 }
}
function loadExtra(){
 checkExtra(extras)
 builtins.forEach((list,k)=>subs[k]=list.slice())
 for(const [k,n,g] of extras)subs[k].unshift([n,g])
}
loadExtra()
function catMenu(active=-1){
 modal('记账分类',btn('＋ 新增二级分类','newSub(0,"settings")','action addTone')+subs.map((a,i)=>'<details class="action family" '+(i===active?'open':'')+'><summary>'+cats[i]+' · '+a.length+' 项</summary><div class="tagGrid">'+btn('＋ 新增','newSub('+i+',\'settings\')','addTone')+a.map(([n])=>'<span>'+icon(i,n)+esc(categoryLabel(i,n))+'</span>').join('')+'</div></details>').join(''))
 dlg.scrollTop=0
 if(active>=0)dlg.querySelector('.family[open]').scrollIntoView({block:'nearest'})
}
function newSub(c,where){
 const pop=document.createElement('dialog')
 pop.className='newSub'
 pop.innerHTML='<form>'+row('<h2>新增二级分类</h2>','<button type="button" class="round" aria-label="取消">'+I('close')+'</button>')+
 '<label>所属分类<select name="k">'+opts(cats,c)+'</select></label><label>名称<input placeholder="比如 鸭腿饭" name="title" maxlength="16" required></label><label>选个图标</label><div class="emojis">'+symbols.map((g,i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+g+'</button>').join('')+'</div><p class="warn"></p><button class="primary">保存分类</button></form>'
 document.body.append(pop)
 const form=pop.firstChild
 let g=symbols[0]
 pop.querySelector('.round').onclick=()=>pop.close()
 if(where==='compose')form.elements.k.disabled=true
 pop.querySelectorAll('.emojis button').forEach(b=>b.onclick=()=>{
  pop.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false')
  b.setAttribute('aria-pressed','true');g=b.textContent
 })
 form.onsubmit=e=>{
  e.preventDefault()
  const k=+form.elements.k.value,n=form.elements.title.value.trim(),warn=pop.querySelector('.warn')
  if(!n||/[<>&"']/.test(n)){warn.textContent='请输入名称，避开引号和尖括号等符号';return}
  if(subs[k].some(t=>t[0].toLowerCase()===n.toLowerCase())){warn.textContent='这个分类已经有了';return}
  extras.push([k,n,g])
  if(!save()){warn.textContent=saveError;return}
  loadExtra();pop.close();pulse('ok')
  if(where==='compose'){if(draft.mode!==Number(k>=9))mode(Number(k>=9));choose(k);selectSub(0)}
  else if(where==='quick'){selectCat(k);dlg.querySelector('[name=sub]').value=n}
  else catMenu(k)
 }
 pop.onclose=()=>pop.remove()
 pop.showModal()
}
function editQuick(){
 const entries=quick.map(([c,v,a,n,s,meta],i)=>
  '<div class="quickRow">'+btn(billIcon({c,sub:s,...meta})+'<div><b>'+esc(n)+'</b><small>¥'+fmt(v)+' · '+esc(A[a].n)+' · '+esc(cats[c])+'</small></div>›','record(2,-1,'+i+')','entry')+
  btn('移除','discardQuick('+i+')','removeQuick')+'</div>').join('')
 modal('编辑随手记',btn('＋ 新增随手记','record(2,-1,quick.length)','action addTone')+(entries||'<p class="planNote">还没有随手记，点上方按钮添加。</p>'))
}
function discardQuick(i){
 if(!quick[i])return
 modal('移除随手记？','<p class="quickNote">「'+esc(quick[i][3])+'」将从随手记中移除，已记的账会保留。</p><div class="quickChoices">'+btn('取消','editQuick()','action')+btn('确认移除','removeShortcut('+i+')','action removeQuick')+'</div>')
}
function removeShortcut(i){
 if(!quick[i])return
 quick.splice(i,1)
 if(!save()){$('#error').textContent=saveError;return}
 render();editQuick()
}
