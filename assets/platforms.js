// Specific services take priority over a generic platform name.
const serviceGroups=[
 [0,'外卖','🛵','淘宝闪购|淘宝外卖|美团外卖|拼好饭|京东外卖|饿了么|饿了麼'],
 [3,'医疗','💊','美团买药|京东健康|京东大药房|阿里健康|叮当快药|淘宝买药'],
 [3,'生鲜','🥬','叮咚买菜|小象超市|美团买菜|盒马鲜生|盒马|朴朴超市|朴朴买菜|每日优鲜|多多买菜|美团优选|七鲜超市'],
 [1,'打车','🚕','滴滴出行|滴滴快车|滴滴打车|滴滴专车|高德打车|曹操出行|T3出行|享道出行|美团打车|花小猪|嘀嗒出行|如祺出行|阳光出行'],
 [1,'骑行','🚲','美团单车|青桔单车|哈啰单车|哈啰骑行|哈罗单车'],
 [1,'高铁','🚄','铁路12306|中国铁路网络有限公司|中国铁路总公司|12306购票'],
 [1,'地铁','🚇','地铁乘车|地铁运营|地铁集团|地铁票|Metro大都会'],
 [1,'公交','🚌','公交乘车|公交集团|公交车费'],
 [2,'网购','🛍️','淘宝网|淘宝|天猫超市|天猫|京东商城|京东自营|京东|拼多多|唯品会|得物|苏宁易购|闲鱼|抖音商城|快手小店|微信小店|小红书商城|小米商城|华为商城|1688商城|抖音电商'],
 [0,'饮料','🥤','蜜雪冰城|霸王茶姬|喜茶|奈雪的茶|茶百道|古茗|沪上阿姨|益禾堂|CoCo都可|一点点|茶颜悦色|库迪咖啡|MannerCoffee'],
 [0,'其他餐饮','🍽️','华莱士|塔斯汀|海底捞|老乡鸡|乡村基|真功夫|杨国福|张亮麻辣烫|德克士|永和大王'],
 [3,'话费','📱','中国移动|中国联通|中国电信|手机充值|话费充值'],
 [3,'快递','📦','菜鸟裹裹|菜鸟速递|顺丰速运|中通快递|圆通速递|申通快递|韵达快递|京东快递|京东物流|邮政速递'],
 [3,'水电','💡','国家电网|南方电网|自来水公司|燃气公司'],
 [5,'电影','🎬','猫眼电影|淘票票'],
 [5,'订阅','🎟️','腾讯视频|芒果TV|哔哩哔哩大会员|爱奇艺会员|网易云音乐会员|QQ音乐会员|优酷会员'],
 [4,'健身卡','🏋️','乐刻运动|超级猩猩|乐刻健身']
]
const services=serviceGroups.flatMap(([c,sub,g,names])=>names.split('|').map(n=>({n,c,sub}))).sort((a,b)=>b.n.length-a.n.length)
function platform(text){
 const clean=String(text).normalize('NFKC').replace(/\s/g,'').toLowerCase()
 return services.find(s=>clean.includes(s.n.toLowerCase()))
}
function suggest(name){
 const rule=platform(name)
 if(rule)return {c:rule.c,sub:rule.sub}
 if(['美团','抖音','快手','大众点评','亲情卡','支付宝小荷包'].includes(name))return {c:-1,sub:''}
 let c=subs.slice(0,6).findIndex(a=>a.some(([n])=>n===name))
 return {c,sub:c<0?'':name}
}
for(const [c,n,g] of serviceGroups)if(!subs[c].some(x=>x[0]===n))subs[c].push([n,g])
