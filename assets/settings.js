// UI prototype only. No network, credential persistence, timers or inference.
Object.assign(paths,{
 back:'M20 12H4m7-7-7 7 7 7',
 book:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM8 3v18m4-13h5m-5 4h3',
 bell:'M4 16h16l-2-4V9a6 6 0 0 0-12 0v3zM10 20q2 3 4 0M3 7l2-3m14 0 2 3',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M4 7h16M4 17h16M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z',
 stars:'M9 5q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8ZM18 2v6m-3-3h6m-2 11v5m-2.5-2.5h5',
 db:'M3 6a9 3.5 0 1 1 18 0 9 3.5 0 1 1-18 0Zm0 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
 sun:'M12 3V1M5.6 5.6 4 4M3 12H1M6 16A7 7 0 0 1 16 6M18 9a7 7 0 0 1-9 9ZM4 20 20 4',
 phone:'M6 3h9q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2Zm3 0 1 2h1l1-2m-2 14h1m10-10-1 3 2 3-1 3',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.5',
 chevron:'m9 6 6 6-6 6'
})
const prefsKey='duckPrefs6',defaults={net:true,remind:false,at:'09:00',advance:1,theme:'system',film:true,pullStyle:'edge',buzz:true,provider:'OpenAI',model:'gpt-4.1-mini',endpoint:'https://api.openai.com/v1',freq:'week',weekday:1,monthday:1,time:'09:00',focus:'综合复盘',ready:false}
let prefs={...defaults},returnPage=3
try{Object.assign(prefs,JSON.parse(storageForBook().getItem(prefsKey)||'{}'))}catch{}
const themes={light:'浅色',dark:'深色',system:'跟随系统'},daysCN=['日','一','二','三','四','五','六'],darkQuery=matchMedia('(prefers-color-scheme: dark)')
function stylePrefs(){document.body.classList.toggle('edgeSheets',prefs.film&&prefs.pullStyle!=='center');document.body.classList.toggle('night',prefs.theme==='dark'||(prefs.theme==='system'&&darkQuery.matches));tintDuck()}
darkQuery.addEventListener('change',stylePrefs)
function persist(){try{storageForBook().setItem(prefsKey,JSON.stringify(prefs))}catch{toast('本机应用无法保存偏好')}stylePrefs()}
function settings(){returnPage=page===0?0:3;go(6)}
function prefRow(icon,title,desc,val,fn){
 return btn(I(icon)+'<span class="prefText"><b>'+title+'</b><small>'+desc+'</small></span>'+(val?'<strong>'+esc(val)+'</strong>':'')+I('chevron'),fn,'prefRow')
}
const group=rows=>'<section class="prefGroup">'+rows+'</section>',prefHead=(name,fn)=>'<header>'+circle('back',fn,'返回')+'<h1>'+name+'</h1></header>'
function settingsView(){
 return prefHead('设置','go(returnPage)')+'<p class="planNote">'+(example?'示例账本仅供试用。关闭应用后，示例里的改动可能丢失。':trialBuild?'体验版单独保存账本，与正式版互不同步。':'账本保存在本机应用，请定期导出备份。')+'</p>'+
 group(captureRow()+prefRow('book','记账','每月预算、分类、周期账单','','ledgerMenu()')+prefRow('bell','账单提醒','到期前的提醒时间',prefs.remind&&prefs.renewalConsent?(window.Duck?.renewalEnabled?.()?prefs.at:'待授权'):'关闭','reminderMenu()'))+
 group(prefRow('globe','联网','AI 助手的联网偏好',prefs.net?'开着':'关闭','networkMenu()')+prefRow('stars','AI 助手','OpenAI API Key、模型、定期分析',prefs.ready?'待接入':'未设置','go(7)'))+
 group(prefRow('db','数据','导入记录、备份与恢复','','dataMenu()')+prefRow('sun','外观','深色模式、隐藏金额、保护膜',themes[prefs.theme],'lookMenu()')+prefRow('phone','体验','触感反馈、分场景试振',prefs.buzz?feelNames[prefs.touch?.level??1]:'关闭','buzzMenu()'))+
 group(prefRow('info','关于','版本、字体和图标的来源',trialBuild?'8.16.0 体验版':'8.16.0','aboutMenu()'))
}
function opts(items,value){return Object.entries(items).map(([k,v])=>'<option value="'+esc(k)+'" '+(String(value)===k?'selected':'')+'>'+esc(v)+'</option>').join('')}
function toggle(name,title,on){return '<label class="toggle"><span>'+title+'</span><input role="switch" type="checkbox" name="'+name+'" '+(on?'checked':'')+'></label>'}
function ledgerMenu(){modal('记账',btn('每月预算　¥'+fmt(budget),'setBudget()','action')+btn('管理分类','catMenu()','action')+btn('编辑随手记','editQuick()','action')+btn('周期账单','go(5)','action'))}
function reminderMenu(){
 const capable=!!window.Duck?.renewals&&!example
 const on=!!(prefs.remind&&prefs.renewalConsent)
 modal('账单提醒',toggle('on','定期扣款提醒',on)+'<label>提前时间<select name="lead">'+opts({0:'到期当天',1:'提前一天',3:'提前三天',7:'提前一周'},prefs.advance)+'</select></label><label>提醒时间<input type="time" name="time" required value="'+esc(prefs.at)+'"></label><p class="planNote">'+(capable?'仅提醒定期扣款，按本地时间安排未来 366 天，打开应用自动更新。系统省电可能延迟；已进入提醒期的计划可能立即提醒。'+(Duck.renewalEnabled()?'':' 请允许简记发送系统通知。'):'系统通知仅在安卓正式账本中提供。')+'</p>')
 const form=dlg.querySelector('form')
 form.elements.on.disabled=!capable
 if(!capable)return
 form.insertAdjacentHTML('beforeend','<button class="primary">保存</button>')
 form.onsubmit=e=>{
  e.preventDefault()
  const next={...prefs,remind:form.elements.on.checked,renewalConsent:true,advance:+form.elements.lead.value,at:form.elements.time.value}
  try{storageForBook().setItem(prefsKey,JSON.stringify(next))}catch{return toast('无法保存提醒设置')}
  Object.assign(prefs,next);dlg.close();render(false);syncRenewals(true)
  if(prefs.remind)Duck.requestRenewals()
 }
}
function networkMenu(){modal('联网',toggle('net','允许 AI 助手联网',prefs.net)+'<p class="planNote">为 App 预留的开关。当前版本不会向 AI 发送任何账单。</p>',f=>{prefs.net=!!f.net;persist()})}
function dataMenu(){clearBackupPreview();modal('数据','<p class="planNote">'+(example?'正在试用示例账本。要保存真实账单，请先在概览切到我的账本。':'账本保存在本机应用。')+'当前有 '+R.length+' 笔收支、'+moves.length+' 条转账记录、'+plans.length+' 项定期扣款和 '+loans.length+' 笔借款。含报销的备份请在支持报销的版本恢复。请妥善保存文件。</p>'+btn('导出账本备份（JSON）','exportBook()','action')+btn('导入旧账单（XLS）','chooseXls()','action addTone')+btn('导入记录与撤销','importHistory()','action')+btn('从 JSON 备份恢复','pickBackup()','action addTone')+btn('找回上一次账本','previousBook()','action')+btn('新建空白账本','blankPreview()','action'))}
function exportPayload(){
 const ledger={A,R,moves,budget,budgetHistory,quick,loans,plans,pendingOnce,extras,dimVersion,claimVersion:1}
 return JSON.stringify(R.some(x=>x.claim)?{format:'jianji-claims-1',ledger}:ledger)
}
function exportBook(){
 if(readError)return toast('账本未能完整读取，已停止导出。请先检查存储权限。',5500)
 try{
  if(storageForBook().getItem('duckV2')!==diskBook)return toast('本机账本已更新，请重新打开账本后再导出。',5500)
 }catch{return toast('无法核对本机账本，已停止导出。请先检查存储权限。',5500)}
 const raw=exportPayload()
 if(new Blob([raw]).size>backupLimit&&!confirm('超过 10 MiB，本版本无法直接恢复。是否仍导出救援副本？'))return
 if(window.Duck)return Duck.exportJson(raw)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='简记-'+today+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function lookMenu(){modal('外观','<label>主题<select name="theme">'+opts(themes,prefs.theme)+'</select></label>'+toggle('hide','隐藏金额',hide)+toggle('film','净资产和卡片保护膜',prefs.film)+'<label>撕膜样式<select name="pullStyle">'+opts({edge:'侧边拉片',center:'中间提手'},prefs.pullStyle)+'</select></label>',f=>{hide=!!f.hide;prefs.theme=f.theme;prefs.film=!!f.film;prefs.pullStyle=f.pullStyle;opened.clear();revealed=-1;persist()})
 const film=dlg.querySelector('[name=film]'),style=dlg.querySelector('[name=pullStyle]').closest('label')
 film.onchange=()=>{style.hidden=!film.checked};film.onchange()
}
function aboutMenu(){modal('关于简记','<h3>简记 8.16.0'+(trialBuild?' 体验版':'')+'</h3>'+(trialBuild?'<p class="planNote">这是独立安装的体验版，账本与正式版分开保存。卸载前请先导出需要的账单。</p>':'')+'<p class="planNote">使用系统字体和本地品牌图标。账本保存在本机应用。截图识别使用 Tesseract.js 和中英文识别模型。</p>'+btn('图标来源','credits()','action'))}
function aiView(){
 return prefHead('AI 助手','go(6)')+
 '<form id="aiPrefs" autocomplete="off" onsubmit="saveAI(event)"><div class="aiStatus">'+I('stars')+'<div><b>接入预览 · 尚未连接</b><small>仅保存偏好，不会调用 API 或自动运行。</small></div></div>'+
 '<h3>服务设置</h3>'+group(
 '<label>服务商<select name="provider" onchange="providerChanged(this)">'+opts({'OpenAI':'OpenAI','custom':'兼容 OpenAI 的服务'},prefs.provider)+'</select></label>'+
 '<label class="vertical">接口地址<input type="url" autocomplete="off" required name="endpoint" placeholder="https://…/v1" value="'+esc(prefs.endpoint)+'"></label>'+
 '<label>模型<input name="model" list="modelList" required maxlength="80" placeholder="输入模型名称" value="'+esc(prefs.model)+'"></label><datalist id="modelList"><option value="gpt-4.1-mini"><option value="gpt-4.1"><option value="gpt-4o-mini"></datalist>'+
 '<label class="keyline">API Key<input type="password" id="previewKey" autocomplete="new-password" spellcheck="false" placeholder="演示输入，请勿填真密钥"><button type="button" aria-label="显示或隐藏示例密钥" onclick="flipKey()">'+I('eye')+'</button></label>')+
 '<p class="note">密钥只用于预览输入效果，离开页面或保存时清空。'+(prefs.net?'':'联网偏好已关闭。')+'</p>'+
 '<h3>定期分析</h3>'+group(
 '<label>分析频率<select name="freq" onchange="timingUI()">'+opts({off:'关闭',week:'每周',month:'每月'},prefs.freq)+'</select></label>'+
 '<label id="dow">每周几<select name="weekday">'+opts(daysCN.map(n=>'周'+n),prefs.weekday)+'</select></label>'+
 '<label id="dom">每月几号<select name="monthday">'+opts(Object.fromEntries(Array.from({length:28},(_,i)=>[i+1,(i+1)+' 日'])),prefs.monthday)+'</select></label>'+
 '<label id="clock">分析时间<input type="time" name="time" required value="'+prefs.time+'"></label>'+
 '<label>分析重点<select name="focus">'+['综合复盘','预算使用','餐饮开销','订阅支出','储蓄情况'].map(n=>'<option '+(n===prefs.focus?'selected':'')+'>'+n+'</option>').join('')+'</select></label>')+
 '<p class="note" id="aiHelp"></p><button type="button" class="action peek" onclick="previewSummary()">预览分析数据</button><p id="aiError" class="warn" role="alert"></p><button class="primary">保存偏好</button></form>'
}
function providerChanged(el){let f=el.form.elements;f.endpoint.value=el.value==='OpenAI'?'https://api.openai.com/v1':'';f.model.value=el.value==='OpenAI'?'gpt-4.1-mini':'';$('#previewKey').value=''}
function flipKey(){let el=$('#previewKey');el.type=el.type==='password'?'text':'password'}
function timingUI(){let f=$('#aiPrefs').elements,mode=f.freq.value
 $('#dow').hidden=mode!=='week';$('#dom').hidden=mode!=='month';$('#clock').hidden=mode==='off';f.time.disabled=mode==='off';f.time.syncChoice?.()
 $('#aiHelp').textContent=mode==='off'?'未安排定期分析。':(mode==='week'?'每周'+daysCN[f.weekday.value]+'复盘上周':'每月 '+f.monthday.value+' 日复盘上月')+'，按手机本地时间。当前仅预览，接入后生效。'
}
function saveAI(e){
 e.preventDefault()
 let f=e.target.elements,u
 $('#previewKey').value=''
 try{u=new URL(f.endpoint.value.trim());if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||/sk-|bearer/i.test(u.pathname))throw Error()}catch{$('#aiError').textContent='请填写 HTTPS 接口地址，不含密钥、账号或查询参数。';return}
 if(!/^[A-Za-z0-9][a-zA-Z0-9._:/-]{0,79}$/.test(f.model.value.trim())||/^sk-/i.test(f.model.value.trim())){$('#aiError').textContent='请填写模型名称，例如 gpt-4.1-mini。';return}
 Object.assign(prefs,{provider:f.provider.value,endpoint:u.href,model:f.model.value.trim(),freq:f.freq.value,weekday:+f.weekday.value,monthday:+f.monthday.value,time:f.time.value||'09:00',focus:f.focus.value,ready:true})
 persist();go(6);toast('偏好已保存，尚未连接 API')
}
function previewSummary(){
 let f=$('#aiPrefs').elements,w=f.freq.value==='week',offset=(now.getDay()+6)%7,first=w?dateAgo(offset+7):day(new Date(now.getFullYear(),now.getMonth()-1,1)),last=w?dateAgo(offset+1):day(new Date(now.getFullYear(),now.getMonth(),0))
 let rs=R.filter(x=>x.d>=first&&x.d<=last),inc=total(rs,true),cost=total(rs)
 let lines=[['收入',inc],['支出',cost],['结余',inc-cost],...(w?[]:[['月预算',limitFor(first.slice(0,7))]]),...cats.slice(0,9).map((n,i)=>[n,total(rs.filter(r=>r.c===i))]),['其中定期扣款',total(rs.filter(x=>x.plan))]]
 modal('分析数据预览','<p class="planNote">'+first+' 至 '+last+' · '+esc(f.focus.value)+'</p>'+(rs.length?lines.map(([n,v])=>row(n,v===null?'未留存':'<b>¥'+fmt(v)+'</b>')).join(''):'这段时间暂无账单。')+'<p class="planNote">仅在本机汇总，不含账户名称、备注或借款人。当前账本可能包含示例数据。</p>')
}
function prefRender(){
 stylePrefs()
 mountChoices($('main'))
 if(page===7){timingUI();$('#aiPrefs').onchange=timingUI}
}
window.addEventListener('pagehide',()=>{let k=$('#previewKey');if(k)k.value=''})
