const sourceNames=['淘宝闪购','美团外卖','京东外卖','饿了么','拼好饭','京东','淘宝','天猫','拼多多','美团','大众点评','唯品会','抖音','快手','得物','携程','滴滴出行','铁路12306','闲鱼','微信小店','小红书','高德打车','美团单车','美团买药','京东健康','京东快递','美团优选','苏宁易购']
const brandNames=[...new Set(['麦当劳','瑞幸咖啡','沙县小吃','优衣库','肯德基','星巴克','蜜雪冰城','霸王茶姬','喜茶',...Object.keys(brands).filter(n=>!sourceNames.includes(n))])]
const dims=['channel','merchant','tags'],labels=['平台','商家 / 品牌','标签']
function inferred(n){
 const daily=careName(n)
 if(daily)return {merchant:daily,channel:sourceNames.find(b=>n.includes(b))||'',tags:''}
 const rule=platform(n),source=sourceNames.includes(n)||rule&&['网购','外卖','打车','骑行'].includes(rule.sub)
 return {channel:source?n:'',merchant:!source&&(brandNames.includes(n)||rule)?n:'',tags:rule?.sub==='外卖'?'外卖':''}
}
cats[0]='餐饮'
cats.splice(6,0,'医疗','人情','旅行')
icons.splice(6,0,'medical','gift','trip')
colors.splice(6,0,'#168a91','#cd657a','#4b75bb')
Object.assign(paths,{medical:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',gift:'M4 10v11h16V10M3 6h18v4H3ZM12 21V6Q6-2 6 4Q6 6 12 6Q18 6 18 4Q18-2 12 6',trip:'M4 7h16q2 0 2 2v10H2V9q0-2 2-2M9 7V4h6v3M7 7v12M17 7v12'})
subs.splice(6,0,[['挂号','🏥'],['药品','💊'],['治疗','🩺']],[['家人','🏠'],['红包','🧧'],['礼物','🎁'],['聚餐','🥂']],[['住宿','🏨'],['门票','🎫'],['旅游交通','✈️']])
const alias={衣服:'服饰',服装:'服饰',鞋子:'鞋包',护肤:'护肤品',蛋白粉:'补剂',订阅:'会员订阅',饮料:'饮品'}
const original=subs.map(list=>list.map(([n])=>n))
for(let i=0;i<6;i++)subs[i]=subs[i].filter(([n])=>!brandNames.includes(n)&&!sourceNames.includes(n)&&!['网购','医疗','旅行','外卖'].includes(n)).map(([n,g])=>[alias[n]||n,g])
subs[0].splice(3,0,['夜宵','🍜']);subs[3].push(['理发','✂️'])
function classify(n){
 if(['美团','抖音','快手','大众点评','亲情卡','支付宝小荷包'].includes(n))return {c:-1,sub:''}
 let {c,sub}=suggest(n)
 if(sub==='医疗')return {c:6,sub:'药品'}
 if(sub==='外卖')return {c:0,sub:''}
 if(sub==='网购')return {c:2,sub:''}
 if(c<0)c=original.slice(0,9).findIndex(a=>a.includes(n))
 sub=alias[sub]||sub
 return {c,sub:subs[c]?.some(t=>t[0]===sub)?sub:''}
}
function migrate(x){
 if(x.c>=6){x.c+=3;return x}
 const n=x.sub||x.n||'',info=inferred(n)
 if(!info.channel&&!info.merchant)Object.assign(info,inferred(x.n||''))
 Object.assign(x,info)
 if(x.sub==='外卖')x.tags='外卖'
 if(x.sub==='旅行'){x.c=8;x.sub=''}
 else if(x.sub==='医疗'){x.c=6;x.sub=''}
 else if(x.sub==='网购'||x.sub==='外卖'||brandNames.includes(x.sub)||sourceNames.includes(x.sub)){x.legacySub=x.sub;x.sub=''}
 else x.sub=alias[x.sub]||x.sub||''
 if(x.plan&&!x.sub)x.sub=x.c===5?'会员订阅':''
 return x
}
if(!dimVersion){
 R.forEach(migrate)
 quick=quick.map(([c,v,a,n,sub])=>{let x=migrate({c,n,sub});return [x.c,v,a,n,x.sub,getDims(x)]})
 extras.forEach(x=>{if(x[0]>=6)x[0]+=3})
 dimVersion=1
}
extras=extras.filter(([c,n])=>!subs[c]?.some(t=>t[0]===n))
function getDims(x){return Object.fromEntries(dims.map(k=>[k,String(x[k]||'').trim()]))}
function dimFields(x={}){
 return '<div class="dimFields">'+dims.map((key,i)=>'<label>'+labels[i]+'<input autocomplete="off" maxlength="36" readonly aria-haspopup="dialog" onclick="pickDimension(this)" onkeydown="pickerKey(event,this)" name="'+key+'" value="'+esc(x[key]||'')+'" placeholder="'+['如京东','如优衣库','外卖、聚餐'][i]+'"></label>').join('')+'</div>'
}
function dimPanel(x={}){
 const desc=dims.map(k=>x[k]).filter(Boolean).join(' · ')
 return '<details class="dimPanel"><summary>'+esc(desc||'平台、商家和标签（选填）')+'</summary>'+dimFields(x)+'</details>'
}
function shortcuts(k){
 const options=k===0?['麦当劳','瑞幸咖啡','沙县小吃','肯德基','淘宝闪购','美团外卖']:k===2?['京东','淘宝','拼多多','优衣库','天猫']:brandNames.filter(n=>brands[n]?.[0]===k).slice(0,6)
 return options.map(n=>'<button type="button" onclick="useShortcut(this)" data-name="'+n+'">'+icon(brands[n]?.[0]??k,n)+n+'</button>').join('')
}
function clearShortcut(){
 const f=dlg.querySelector('form').elements
 for(const k of dims)if(draft.autoDims?.[k]&&f[k].value===draft.autoDims[k])f[k].value=''
 draft.autoDims={}
 summaryDims()
}
function useShortcut(btn){
 let n=btn.dataset.name,patch=inferred(n),f=dlg.querySelector('form').elements
 draft.autoDims??={}
 for(let k of dims)if(patch[k])draft.autoDims[k]=f[k].value=patch[k]
 summaryDims();pulse('select')
}
function summaryDims(){
 if(typeof syncCarry==="function")syncCarry()
 let f=dlg.querySelector('form'),b=f.querySelector('.dimTitle')
 if(b)b.textContent=(draft?.reimburse?'待报销 · ':'')+(dims.map(k=>f.elements[k].value.trim()).filter(Boolean).join(' · ')||'平台 / 商家 / 标签 / 报销')
}
function billIcon(x){return smartIcon(x)}
let reportDimension='channel'
function dimReport(rs){
 const by=reportDimension,index=new Map(R.map((x,i)=>[x,i]))
 const group=new Map()
 for(let x of rs.filter(x=>x.c<9)){
  const parts=by==='tags'?(x.tags||'').split(/[、,，#\s]+/):[x[by]]
  for(let name of new Set(parts.filter(Boolean))){
   if(!group.has(name))group.set(name,[])
   group.get(name).push(x)
  }
 }
 const rows=[...group].sort((a,b)=>total(b[1])-total(a[1]))
 return (by==='tags'?'<small>一笔可有多个标签，标签金额不相加。</small>':'')+(rows.length?rows.map(([name,list])=>'<details class="dimGroup"><summary>'+esc(name)+'　¥'+fmt(total(list))+'</summary>'+entries(list,true,index)+'</details>').join(''):'<small>本月还没有对应记录</small>')
}
function dimStats(rs){
 return '<h3>消费来源</h3>'+box('<select id="dimBy" aria-label="统计维度" onchange="refreshDims()">'+opts({channel:'按平台',merchant:'按商家 / 品牌',tags:'按标签'},reportDimension)+'</select><div id="dimResults">'+dimReport(rs)+'</div>')
}
function refreshDims(){reportDimension=$('#dimBy').value;$('#dimResults').innerHTML=dimReport(R.filter(x=>x.d.startsWith(month)))}
