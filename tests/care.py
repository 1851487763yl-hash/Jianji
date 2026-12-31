from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
 errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto((Path(__file__).resolve().parents[1]/'assets/index.html').as_uri()+'?book=mine')
 e=p.evaluate
 print(errs)
 e('modal("品牌",dimFields());pickDimension(dlg.querySelector("[name=merchant]"))')
 p.get_by_text('护肤',exact=True).last.click(timeout=6000)
 print(p.locator('.choiceList').inner_text()[:100])
 p.screenshot(path='build/care.png')
 for q,n in [('johnjeff','John Jeff'),('黑人牙膏','好来'),('DARLIE','好来'),('Gillette','吉列'),('CeraVe','适乐肤')]:
  p.locator('.choiceSearch input').fill(q)
  assert n in p.locator('.choiceList').inner_text()
  assert e('q=>billIcon({n:q,c:3}).includes("local/care")',q)
 assert e("""async()=>{for(const [name,g,a,f] of dailyBrands){const img=new Image();img.src='icons/local/'+f;await img.decode();if(!brandNames.includes(name)||!icon(brands[name][0],name).includes(f))return false}return true}""")
 print('47 icons OK',errs);assert not errs
