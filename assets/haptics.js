// Semantic event names keep Android integration independent of web pulse timing.
const feelNames=['轻巧','清脆','明显']
const pulseSets=[
 {key:5,select:8,tick:5,peel:11,ok:14,fail:[10,55,10]},
 {key:9,select:13,tick:7,peel:17,ok:22,fail:[15,55,15]},
 {key:15,select:20,tick:11,peel:25,ok:32,fail:[22,65,22]}
]
const feelGroup={key:'keys',select:'choices',tick:'film',peel:'film',ok:'result',fail:'result'}
const feelBase={level:1,keys:true,choices:true,film:true,result:true}
let lastPulse=-1000
function pulse(event,demo=null){
 const cfg=demo||{...feelBase,...prefs.touch}
 if(!(demo?demo.enabled:prefs.buzz)||!cfg[feelGroup[event]])return 'off'
 const pattern=pulseSets[cfg.level]?.[event]
 if(!pattern||(!window.Duck&&typeof navigator.vibrate!=='function'))return 'missing'
 const t=performance.now()
 if(!demo&&t-lastPulse<(event==='tick'?65:32)&&!['ok','fail','peel'].includes(event))return 'skip'
 try{
  if(window.Duck)Duck.haptic(['key','select','tick','peel','ok','fail'].indexOf(event),cfg.level);else if(!navigator.vibrate(pattern))return 'blocked'
  lastPulse=t;return 'sent'
 }catch{return 'blocked'}
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(!b||!e.isTrusted||b.disabled||b.closest('.touchPanel')||b.matches('.selected,.on,.picked,.here'))return
 if(b.matches('nav button,.seg button,.keys button,.sublist button,.days button,.cats button,.tabs button,.tpl'))pulse('select')
},true)
function buzzMenu(){
 const c={...feelBase,...prefs.touch},names={key:'数字键',select:'切换',peel:'撕膜',ok:'保存',fail:'错误'}
 modal('触感反馈','<div class="touchPanel">'+toggle('enabled','开启振动',prefs.buzz)+
 '<div class="touchChoices">'+feelNames.map((n,i)=>'<button type="button" data-l="'+i+'">'+n+'</button>').join('')+'</div>'+
 '<div class="touchNote" id="pulseNote"></div><h3>点按试振</h3><div class="feelTests">'+Object.entries(names).map(([k,n])=>'<button type="button" data-try="'+k+'">'+I(({key:'edit',select:'swap',peel:'wallet',ok:'book',fail:'bell'})[k])+n+'</button>').join('')+'</div>'+
 '<small role="status" id="pulseStatus"></small>'+
 toggle('keys','数字键盘',c.keys)+toggle('choices','分类、导航和卡片',c.choices)+toggle('film','撕膜与揭开',c.film)+toggle('result','保存成功和输入错误',c.result)+
 '<p class="planNote">档位调整振动时长和节奏。实际手感取决于手机系统和浏览器。</p></div>',()=>{
  const {enabled,...touch}=readTouch();prefs.buzz=enabled;prefs.touch=touch;persist()
 })
 let form=dlg.querySelector('form'),level=c.level
 function readTouch(){return Object.fromEntries([['level',level],...['enabled','keys','choices','film','result'].map(k=>[k,form.elements[k].checked])])}
 function refresh(){
  let cfg=readTouch(),set=pulseSets[level]
  form.querySelectorAll('[data-l]').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.l===level);b.disabled=!cfg.enabled})
  form.querySelectorAll('[data-try]').forEach(b=>b.disabled=!cfg.enabled||!cfg[feelGroup[b.dataset.try]])
  $('#pulseNote').textContent='按键 '+set.key+' ms　切换 '+set.select+' ms　保存 '+set.ok+' ms'
  $('#pulseStatus').textContent=!cfg.enabled?'振动已关闭':!window.Duck&&typeof navigator.vibrate!=='function'?'本机不支持网页振动，仍可保存偏好。':'先试数字键，再试保存，选最舒服的一档。'
 }
 function test(k){
  const cfg=readTouch(),status=pulse(k==='peel'?'tick':k,cfg)
  if(k==='peel'&&status==='sent'){
    for(const [delay,event] of [[85,'tick'],[175,'peel']])setTimeout(()=>{if(dlg.open&&form.isConnected&&readTouch().enabled&&readTouch().film&&level===cfg.level)pulse(event,readTouch())},delay)
  }
  $('#pulseStatus').textContent=({missing:'本机不支持振动，请在手机浏览器中试试。',blocked:'浏览器未接受振动请求，请检查系统和网页权限。',sent:names[k]+' · 已发出试振请求，手感以手机实际反馈为准。',off:'请先打开对应开关。'})[status]||''
 }
 form.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{level=+b.dataset.l;refresh();test(['key','select','peel','ok'].find(k=>readTouch()[feelGroup[k]])||'key')})
 form.querySelectorAll('[data-try]').forEach(b=>b.onclick=()=>test(b.dataset.try))
 form.querySelector('.primary').textContent='保存设置';form.onchange=refresh;refresh();dlg.scrollTop=0
}
