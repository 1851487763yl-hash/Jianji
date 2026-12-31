function accountField(a,name='a',keep=false){
 const ids=A.map((x,i)=>i).filter(i=>!A[i].removed||keep&&i===a)
 const label=i=>esc(A[i].n)+(A[i].removed?'（已删除）':'')
 return '<select hidden class="pickValue" name="'+name+'">'+ids.map(i=>'<option value="'+i+'" '+(a===i?'selected':'')+'>'+label(i)+'</option>').join('')+'</select>'+
 '<button type="button" class="pickAccount" aria-haspopup="dialog" onclick="pickAccount(this)"><span>'+label(ids.includes(a)?a:ids[0])+'</span>⌄</button>'
}
function pickerKey(e,el){
 if(e.key==='Enter'||e.key===' '){e.preventDefault();pickDimension(el)}
}
function makePicker(title,trigger){
 const pane=document.createElement('dialog')
 pane.className='choicePane'
 pane.style.setProperty('--accent',getComputedStyle(document.body).getPropertyValue('--accent'))
 pane.setAttribute('aria-label',title)
 pane.innerHTML='<div class="grab"></div><div class="row"><h2>'+esc(title)+'</h2><button type="button" class="round" autofocus aria-label="关闭">'+I('close')+'</button></div><div class="choiceSearch"></div><div class="choiceList"></div>'
 document.body.append(pane)
 pane.querySelector('.round').onclick=()=>pane.close()
 pane.onclick=e=>{if(e.target===pane&&e.clientY<pane.getBoundingClientRect().top)pane.close()}
 pane.onclose=()=>pane.remove()
 return pane
}
function choiceRow(list,mark,name,note,selected,pick){
 const button=document.createElement('button')
 button.type='button';button.className='choiceRow'
 button.setAttribute('aria-pressed',String(selected))
 button.innerHTML=mark+'<span>'+esc(name)+(note?'<small>'+esc(note)+'</small>':'')+'</span><i>'+(selected?'✓':'')+'</i>'
 button.onclick=pick;list.append(button)
}
function commitChoice(pane,field,value){
 field.value=value
 for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}))
 pane.close()
}
function pickAccount(trigger){
 const select=trigger.previousElementSibling
 const title=select.name==='to'?'转入账户':dlg.classList.contains('composer')?['付款账户','入账账户','转出账户'][draft.mode]:'选择账户'
 const pane=makePicker(title,trigger),list=pane.querySelector('.choiceList')
 for(const option of select.options){
  const i=+option.value
  choiceRow(list,brand(i).split('<b>')[0]+'</div>',option.textContent,A[i].t,option.selected,()=>{
   trigger.querySelector(':scope > span').textContent=option.textContent
   commitChoice(pane,select,option.value)
  })
 }
 pane.showModal()
 const active=list.querySelector('[aria-pressed=true]')
 if(active)list.scrollTop=Math.max(0,active.offsetTop-list.clientHeight/2)
}
function pickDimension(field){
 const k=dims.indexOf(field.name),title=labels[k],pane=makePicker(title,field)
 const list=pane.querySelector('.choiceList'),search=pane.querySelector('.choiceSearch')
 const choices=[sourceNames,brandNames,['外卖','堂食','聚餐','通勤','夜班','日常']][k]
 const prior=R.flatMap(x=>k===2?(x.tags||'').split(/[、,，#\s]+/):[x[field.name]]).filter(Boolean)
 const items=[...new Set([...prior,...choices])]
 search.innerHTML='<div><input type="text" maxlength="36" autocomplete="off" placeholder="搜索或输入'+title+'" aria-label="搜索或输入'+title+'"><button type="button">确定</button></div><button type="button" class="clearPick">清空</button>'
 const input=search.querySelector('input')
 input.value=field.value
 const finish=v=>commitChoice(pane,field,k===1?(careExact.get(merchantKey(v))||v.trim()):v.trim())
 search.querySelector('button').onclick=()=>finish(input.value)
 search.querySelector('.clearPick').onclick=()=>finish('')
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();finish(input.value)}}
 input.onfocus=()=>input.select()
 let group='全部',bar
 if(k===1){
  bar=document.createElement('div');bar.className='merchantBar'
  search.after(bar)
  for(const label of ['全部',...Object.keys(merchantSections),'其他']){
   const chip=document.createElement('button')
   chip.type='button';chip.textContent=label
   chip.onclick=()=>{
    group=label;input.value='';draw()
    chip.scrollIntoView?.({block:'nearest',inline:'nearest'})
   }
   bar.append(chip)
  }
 }
 function draw(query=''){
  const q=merchantKey(query)
  if(bar)for(const chip of bar.children)chip.setAttribute('aria-pressed',String(chip.textContent===group))
  list.scrollTop=0
  list.replaceChildren()
  const values=input.value.split(/[、,，#\s]+/).filter(Boolean)
  for(const n of items.filter(n=>k===1?(group==='全部'||(merchantGroups.get(n)||'其他')===group)&&merchantMatches(n,q):n.toLowerCase().includes(query.toLowerCase()))){
   const selected=k===2?values.includes(n):n===field.value
   let mark='<span class="choiceLetter">'+(k===2?'#':esc(n.slice(0,1)))+'</span>'
   if(serviceMarks.has(n)||Object.hasOwn(brands,n)||['淘宝闪购','麦当劳','瑞幸咖啡','沙县小吃'].includes(n))mark=icon(brands[n]?.[0]??0,n)
   choiceRow(list,mark,n,'',selected,()=>{
    if(k!==2)return finish(n)
    const next=(selected?values.filter(t=>t!==n):values.concat(n)).join('、')
    if(next.length<=36)input.value=next
    draw()
   })
  }
  if(!list.childElementCount)list.innerHTML='<p class="planNote">点「确定」使用输入的名称</p>'
 }
 input.oninput=()=>{group='全部';if(bar)bar.scrollLeft=0;draw(k===2?'':input.value.trim())}
 draw();pane.showModal()
}

// Preserve the form's values and events. Nested choices never replace the parent form.
let controlSerial=0
function mountChoices(root){
 for(const field of root.querySelectorAll('select:not([hidden]),input[type=time]:not([hidden])')){
  const clock=field.type==='time',label=field.closest('label')
  const caption=field.getAttribute('aria-label')||label?.firstChild?.textContent.trim()||({fillCat:'批量设置分类'}[field.id])||(clock?'选择时间':'请选择')
  const b=document.createElement('button')
  b.id='choice-'+(++controlSerial);b.type='button';b.className='valuePicker'
  b.setAttribute('aria-haspopup','dialog')
  b.innerHTML='<span></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg>'
  field.hidden=true;field.after(b)
  if(label)label.htmlFor=b.id
  const sync=()=>{
   const val=clock?(field.value||'选时间'):field.selectedOptions[0]?.textContent||'请选择'
   if(b.firstChild.textContent!==val)b.firstChild.textContent=val
   b.setAttribute('aria-label',caption+'，'+val);b.disabled=field.disabled
  }
  field.syncChoice=sync
  field.addEventListener('input',sync)
  field.addEventListener('change',sync)
  if(!clock)new MutationObserver(sync).observe(field,{childList:true,subtree:true})
  sync()
  b.onclick=()=>{
   if(clock)return timeSheet(field,b,caption)
   const pane=makePicker(caption,b),list=pane.querySelector('.choiceList')
   pane.classList.add('nestedPicker')
   for(const option of field.options){
    if(option.disabled||option.hidden)continue
    const code=option.value
    const mark=choiceMark(field,option)
    choiceRow(list,mark,option.textContent,'',option.selected,()=>commitChoice(pane,field,code))
   }
   pane.showModal()
   const chosen=list.querySelector('[aria-pressed=true]')
   if(chosen)list.scrollTop=Math.max(0,chosen.offsetTop-list.clientHeight/2)
  }
 }
}
function choiceMark(field,option){
 const v=option.value
 const path={
  light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5L20 20M4 20l1.5-1.5M18.5 5.5L20 4',
  dark:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  system:'M8 2h8q3 0 3 3v14q0 3-3 3H8q-3 0-3-3V5q0-3 3-3Zm3 17h2',
  edge:'M5 5h10q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm12 4h2a3 3 0 0 1 0 6h-2',
  center:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm6 5h4a2 2 0 1 1 0 4h-4a2 2 0 1 1 0-4Z'
 }
 let mark=''
 if(['theme','pullStyle'].includes(field.name)&&Object.hasOwn(path,v))mark='<svg viewBox="0 0 24 24"><path d="'+path[v]+'"/></svg>'
 else if(field.name==='currency')mark=({CNY:'—',USD:'$',JPY:'¥'})[v]
 else if(['k','c'].includes(field.name)&&cats[+v])return tile(+v)
 else if(field.name==='bank'&&bankThemes.some(b=>b[0]===v))return '<span class="logo bankLogo"><img src="icons/bank/'+v+'.svg" alt=""></span>'
 else if(field.name==='replacement'&&v&&A[+v])return brand(+v).split('<b>')[0]+'</div>'
 if(!mark)return '<span class="noMark"></span>'
 return '<span class="optionMark" aria-hidden="true">'+mark+'</span>'
}
function timeSheet(field,trigger,title){
 const pad=n=>String(n).padStart(2,'0')
 const pane=makePicker(title,trigger),list=pane.querySelector('.choiceList')
 const [h,m]=(field.value||'09:00').split(':')
 list.classList.add('timeCols')
 const make=(length,name,value)=>{
  const col=document.createElement('div')
  col.setAttribute('role','group');col.setAttribute('aria-label',name)
  for(let i=0;i<length;i++){
   const button=document.createElement('button')
   button.type='button';button.textContent=pad(i);button.setAttribute('aria-label',pad(i)+name)
   button.setAttribute('aria-pressed',String(pad(i)===value))
   button.onclick=()=>{col.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');button.setAttribute('aria-pressed','true')}
   col.append(button)
  }
  list.append(col)
  return ()=>col.querySelector('[aria-pressed=true]').textContent
 }
 const hour=make(24,'时',h),minute=make(60,'分',m)
 const footer=document.createElement('div');footer.className='dateFoot'
 function action(text,cb){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=cb;footer.append(b)}
 if(!field.required)action('清除',()=>commitChoice(pane,field,''))
 action('现在',()=>{const d=new Date();commitChoice(pane,field,pad(d.getHours())+':'+pad(d.getMinutes()))})
 action('确定',()=>commitChoice(pane,field,hour()+':'+minute()))
 pane.append(footer);pane.showModal()
 for(const col of list.children)col.scrollTop=col.querySelector('[aria-pressed=true]').offsetTop-col.clientHeight/2+22
}
