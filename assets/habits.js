// Locally drawn motifs, independent of the brand asset library.
const habitPack=[
 ['咖啡',/咖啡|肯悦|瑞幸|星巴克|拿铁|美式/,'#985a3e','M5 11h17v7a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7zM22 12h2a4 4 0 0 1 0 8h-2M10 8q-2-2 0-4m6 4q-2-2 0-4M5 28h20'],
 ['纯净水',/怡宝|农夫山泉|纯净水|矿泉水|瓶装水/,'#129d98','M13 4h6v4l4 5v13q0 2-2 2H11q-2 0-2-2V13l4-5zM13 8h6M9 16q4-3 7 0t7 0M9 23h14'],
 ['盖码饭',/盖码饭|盖浇饭|拌饭|鸡腿饭|鸭腿饭|炒饭/,'#df7837','M4 15h24q-1 11-12 11T4 15M12 28h8M6 14q1-6 6-5 4-6 9 0 5-1 5 5M18 6l8-3m-3 6 6-2'],
 ['冰淇淋',/冰淇淋|冰激凌|雪糕|方糕|和路雪|甜筒/,'#cb6881','M12 22h8q4 0 4-4v-7a8 8 0 0 0-16 0v7q0 4 4 4M14 22v5a2 2 0 0 0 4 0v-5M13 10v6m6-6v6'],
 ['鸡蛋',/鸡蛋|[两二三四五六]个蛋|水煮蛋/,'#d49526','M16 4c-5 0-10 10-10 15a10 9 0 0 0 20 0C26 14 21 4 16 4M11 19a5 5 0 1 0 10 0 5 5 0 0 0-10 0'],
 ['奶茶',/奶茶|蜜雪冰城|霸王茶姬|茶百道/,'#9471cb','M6 10h20M8 10l2 18h12l2-18M9 7q7-5 14 0M17 8l4-6M13 20h.3m4-4h.3m1 7h.3'],
 ['外卖',/外卖|闪购|饿了么/,'#e4742b','M5 11h22l-2 16H7zM11 12V9a5 5 0 0 1 10 0v3M12 18q4 6 8 0']
]
function habitIcon(h){
 return '<span class="tile subicon" style="background:linear-gradient(145deg,'+h[2]+'cb,'+h[2]+')"><svg viewBox="0 0 32 32" style="width:75%;height:75%;fill:none;stroke:white;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="'+h[3]+'"/></svg></span>'
}
for(const [n] of habitPack)if(!subs[0].some(t=>t[0]===n)&&!extras.some(t=>t[0]===0&&t[1]===n))subs[0].push([n,'🍴'])
function smartIcon(x){
 const daily=careName(x.merchant)||(!x.merchant&&careName(x.n))
 if(daily)return icon(brands[daily][0],daily)
 if(x.merchant&&brandNames.includes(x.merchant))return icon(brands[x.merchant]?.[0]??0,x.merchant)
 const text=[x.merchant,x.n,x.food,x.sub,x.channel].join(' ')
 if(/麦当劳|麦满分|猪柳堡/.test(text))return icon(0,'麦当劳')
 const service=[x.channel,x.n,x.merchant].find(n=>serviceMarks.has(n)||n==="淘宝闪购")
 if(service&&(!x.merchant||service===x.merchant||!brandNames.includes(x.merchant)))return icon(0,service)
 const brand=['瑞幸咖啡','沙县小吃',...Object.keys(brands)].find(b=>text.includes(b))
 if(brand)return icon(brands[brand]?.[0]??0,brand)
 const h=habitPack.find(t=>t[1].test(text))
 return h?habitIcon(h):icon(x.c,x.sub)
}

// Visual labels are independent of the saved subcategory keys.
const distinctMarks=new Map([
 ['0/晚餐',['#c35d32','M4 22h24M7 26h18M6 21a10 10 0 0 1 20 0M16 11V7m-2 0h4M10 18q1-3 4-4']],
 ['0/夜宵',['#5346aa','M14 4a8 8 0 1 0 9 10A8 8 0 0 1 14 4ZM24 4v5m-2.5-2.5h5M6 21h20q-2 7-10 7T6 21Z']],
 ['3/房租',['#b57434','M4 15 16 5l12 10M7 13v14h18V13M13 27v-9h6v9']],
 ['7/家人',['#b94878','M4 26v-2a7 7 0 0 1 14 0v2M11 6a4 4 0 1 1 0 8 4 4 0 1 1 0-8M22 10a3 3 0 1 1 0 6 3 3 0 1 1 0-6M20 20q8-2 8 6']],
 ['8/旅游交通',['#137d86','M6 5h20v18H6ZM6 16h20M16 6v9M10 20h1m10 0h1M9 24v3m14-3v3M13 9h-2l-1 3']],
 ['7/红包',['#d6383a','M5 15v12h22V15M5 15l11 7 11-7M16 15V4m-5 5 5-5 5 5']],
 ['10/红包',['#14865d','M5 16v11h22V16M5 16l11 7 11-7M16 4v10m-5-5 5 5 5-5']],
 ['0/淘宝闪购',['#ed601c','M7 11h18l2 16H5ZM11 11V9a5 5 0 0 1 10 0v2M17 14l-4 5h6l-4 5']]
])
function categoryLabel(c,n){return n==='红包'&&[7,10].includes(c)?(c===7?'发红包':'收红包'):n}
paths.payroll='M3 7h18v14H3ZM8 7V4h8v3M3 12h18M10 12v3h4v-3'
icons[9]='payroll'

// Small service-specific glyphs keep related platforms visually distinct.
const serviceMarks=new Map([
 ['美团外卖',['ffdf54','ffb90b','452b08','M3 12h10v8H3zM13 20h4l5-10h-4M21 13l5 7M7 24h9m-5-1a4 4 0 1 1-8 0 4 4 0 0 1 8 0m18 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 8h6']],
 ['京东外卖',['ff6351','d90c28','fff','M8 18a6 6 0 0 1 2-12 8 8 0 0 1 12 0 6 6 0 0 1 2 12v8H8zM9 22h14M14 17l-1-5m5 5 1-5']],
 ['拼好饭',['ffb653','f56422','fff','M3 15h26q-2 11-13 11T3 15M6 14q0-6 5-6 5-7 10 0 5 0 5 6M13 28h6M13 19q3 4 6 0']],
 ['唯品会',['ff78b8','cb0472','fff','M6 10h20l2 17H4zM11 10V8a5 5 0 0 1 10 0v2M11 15l5 7 5-7']],
 ['闲鱼',['fff573','ffc815','372a12','M10 15q8-13 19 0-9 14-19 3l-6 5V10l6 5M22 14h.5M14 11l2-5 5 3']],
 ['微信小店',['58d883','079558','fff','M4 13l3-8h18l3 8q-3 6-8 1-4 5-8 0-5 5-8-1M6 16v11h20V16M13 27v-7h6v7']],
 ['小红书',['ff6073','e60d39','fff','M16 9Q10 5 4 7v18q6-2 12 2 6-4 12-2V7q-6-2-12 2v18M8 13h4m-4 5h4M21 7v10l2-2 2 2V7']],
 ['高德打车',['64b4ff','2453df','fff','M4 15 28 4 17 28l-3-10-10-3ZM14 18 27 5']],
 ['美团单车',['ffe363','ffb708','352413','M12 21a5 5 0 1 1-10 0 5 5 0 0 1 10 0m18 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0M7 21l6-10 4 10H7m10 0 5-10h-9l-1-3H9m16 13-4-15h4']],
 ['美团买药',['ffe96a','ffc124','225641','M6 9h20v18H6zM12 9V5h8v4M16 13v10m-5-5h10']],
 ['京东健康',['ff6964','dd143b','fff','M16 27 6 17C-2 7 10 1 16 9c6-8 18-2 10 8zM8 16h5l2-4 3 8 2-4h4']],
 ['京东快递',['f86646','c01816','fff','M4 10l12-6 12 6v13l-12 6-12-6zM4 10l12 6 12-6M16 16v13M10 7l12 6v5']],
 ['美团优选',['ffe06a','ffb112','34642a','M16 14Q4 16 5 6q9 0 11 8Zm0 0Q17 3 27 4q0 10-11 10ZM4 17h24l-4 10H8zM13 21v2m6-2v2']],
 ['苏宁易购',['ffbf38','ef700b','fff','M3 6h4l4 15h14l3-11H9M14 26a1 1 0 1 1-2 0 1 1 0 0 1 2 0m11 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0M15 14q3 5 7 0']]
])
function serviceIcon(mark){
 const [a,b,ink,path]=mark
 return '<span class="tile subicon" style="background:linear-gradient(145deg,#'+a+',#'+b+')"><svg aria-hidden="true" viewBox="0 0 32 32" style="width:78%;height:78%;fill:none;stroke:#'+ink+';stroke-width:2.25;stroke-linejoin:round;stroke-linecap:round"><path d="'+path+'"/></svg></span>'
}
for(const [name,color,path] of [
 ['早餐','#bd7427','M6 20v-6a5 5 0 0 1 1-9h18a5 5 0 0 1 1 9v12H6ZM12 14h.1m7-3h.1M15 20h.1'],
 ['午餐','#358078','M5 10h22v16H5zM6 16h20M17 16v9M11 10V7h10v3'],
 ['零食','#a65d3b','M27 13A11 11 0 1 1 18 5q-1 5 4 5 0 4 5 3ZM10 14h1m6 6h1m-6 2h1'],
 ['饮料','#346e9c','M8 10h16l-2 17H10ZM6 10h20M17 10l2-6h6M10 17q4-3 7 0t6 0'],
 ['其他餐饮','#746a85','M5 6v7q4 5 8 0V6M9 6v21M24 27V5q-6 2-6 12h6'],
 ['地铁','#346faa','M6 10Q6 5 11 5h10q5 0 5 5v10q0 4-4 4H10q-4 0-4-4zM7 16h18M11 20h1m8 0h1M10 24l-3 4m15-4 3 4'],
 ['公交','#357776','M6 7h20v17H6zM6 17h20M11 21h.1m10 0h.1M9 24v3m14-3v3M4 12v4m24-4v4'],
 ['打车','#b57628','M5 15l4-7h14l4 7v9H5zM5 15h22M9 19h2m10 0h2M8 24v3m16-3v3M14 5h4'],
 ['高铁','#6468aa','M9 25l-3 3m17-3 3 3M7 20l3-12q1-4 6-4t6 4l3 12q0 4-9 4t-9-4ZM10 12h12M12 18h1m6 0h1'],
 ['骑行','#457567','M4 21a5 5 0 1 0 10 0 5 5 0 1 0-10 0M19 21a5 5 0 1 0 10 0 5 5 0 1 0-10 0M9 21l5-10 4 10 4-10H12m12 10-4-15h-3M10 7h4'],
 ['机票','#42699d','M14 13V7q2-7 4 0v6l10 6v3l-10-3v5l3 3-5-1-5 1 3-3v-5L4 22v-3Z']
])distinctMarks.set((['早餐','午餐','零食','饮料','其他餐饮'].includes(name)?0:1)+'/'+name,[color,path])
