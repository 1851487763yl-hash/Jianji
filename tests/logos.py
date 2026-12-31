from playwright.sync_api import sync_playwright
import os,zipfile,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':420,'height':820},device_scale_factor=2)
 p.goto((root/'assets/index.html').as_uri()+'?book=mine')
 print(p.evaluate("""async()=>{const rows=Object.entries(brands);for(const [n,[c,file]] of rows){const im=new Image();im.src=brandAssets.has(n)?'icons/local/'+brandAssets.get(n):'icons/'+file+'.svg';await im.decode();if(!im.naturalWidth)throw Error(n)}return rows.length}"""))
 data=p.evaluate('dailyBrands')
 with zipfile.ZipFile(root/'build/release/Jianji-8.16.0.apk') as apk:
  for n,g,a,f,c in data:assert apk.read('assets/icons/local/'+f)==(root/'assets/icons/local'/f).read_bytes()
 html='<meta charset="utf-8"><style>body{margin:0;background:#faf8f3;color:#172925;font:14px sans-serif;padding:24px}h1{font-size:24px;margin:0 0 6px}small{color:#41675c;font-size:12px}h2{margin:20px 0 10px;font-size:16px;border-bottom:1px solid #cbdbd3;padding-bottom:7px;color:#006554}section{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 2px;text-align:center;font-size:12px}img{display:block;width:56px;height:56px;border-radius:15px;margin:0 auto 5px;box-shadow:0 1px 5px #1933231a}footer{margin-top:22px;font-size:12px;line-height:1.6;color:#41675c}</style><h1>简记 · 日用品牌图鉴</h1><small>8.16.0　/　47 个品牌　/　离线图标</small>'
 for group in dict.fromkeys(x[1] for x in data):
  html+='<h2>'+group+'</h2><section>'
  for i,(n,g,a,f,c) in enumerate(data):
   if g==group:html+='<div><img src="'+(root/'assets/icons/local'/f).as_uri()+'">'+n+(' *' if i in (0,24,35,36,46) else '')+'</div>'
  html+='</section>'
 html+='<footer>* 标识取自商品图或包装。John Jeff 瓶身字标分两行显示。<br>好来可搜「黑人牙膏」或 DARLIE。图标来源见源码中的 sources.json。</footer>'
 p.set_content(html)
 p.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
 p.screenshot(path='build/Jianji-8.16.0-Icons.png',full_page=True)
 b.close()
