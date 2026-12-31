"""Chromium regression checks using only a throwaway example ledger."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
local = root.parent / 'chrome'
chrome = os.getenv('CHROME') or (str(local) if local.is_file() else None)
url = (root / 'assets/index.html').as_uri() + '?book=demo'
errors = []


def check(name, expr):
    assert page.evaluate('()=>{' + expr + '}') and not errors, (name, errors)
    print('OK', name)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=chrome, args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 320, 'height': 800},
                            has_touch=True, is_mobile=True, color_scheme='light')
    page.set_default_timeout(6500)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""
        window.printTimes=[]; window.pulses=[]
        const animateElement=Element.prototype.animate
        Element.prototype.animate=function(frames,options){
          if(this.matches('main .paperRoll')) printTimes.push(options.duration)
          return animateElement.call(this,frames,options)
        }
        Object.defineProperty(navigator,'vibrate',{value:pattern=>{pulses.push(pattern);return true}})
    """)
    page.goto(url)
    page.evaluate("""
        prefs.buzz=true; prefs.touch={level:1,film:true}
        window.nextKey=yearView().months[0].key
        window.prevKey=stepDate(today.slice(0,7)+'-01',-1).slice(0,7)
        window.line=(n,v,c,d=today)=>({n,v,c,d,a:0,sub:''})
        R=[line('面包',1210,0),line('早餐',580,0),line('鞋',7000,2),
           {...line('已退',0,2),refunds:[{v:1200,d:today}]},
           line('工资',100000,9),line('上月',10000,2,prevKey+'-01')]
        plans=[{n:'年费',id:'annual',v:56789,c:3,a:0,anchor:1,freq:'y',next:nextKey+'-01'}]
        pendingOnce=[line('不计入预测',3000,0,nextKey+'-02')]
        window.bookBefore=serializeBook()
        go(2)
    """)
    page.wait_for_function('printTimes.length===1 && pulses.length===2')
    check('receipt totals, fully refunded row and original records', """
        return $('.printedTotal').textContent==='¥87.90' && $('.inkBalance').textContent.includes('¥912.10')
            && $('button.inkItem').innerText.includes('¥70.00')
            && $('#printedRows').textContent.includes('5 笔') && serializeBook()===bookBefore
    """)
    page.locator('button.inkItem').first.tap()
    check('tap category opens only matching paid rows', """
        return dlg.open && dlg.querySelectorAll('.slip').length===1 && dlg.innerText.includes('鞋')
    """)
    page.evaluate('dlg.close()')
    page.locator('.inkPager button').first.tap()
    check('month back', "return month===prevKey && $('.printedTotal').textContent==='¥100.00'")
    page.locator('.inkPager button').last.tap()
    page.evaluate("go(0);go(2);yearSheet()")
    page.wait_for_timeout(330)
    check('one animation and two vibration requests per load', """
        return printTimes.length===1 && printTimes[0]<=260 && pulses.length===2
    """)
    check('forecast excludes one-time entries, peak month, unchanged book', """
        return dlg.innerText.includes('最高') && dlg.querySelector('.printedTotal').textContent==='¥567.89'
            && dlg.innerText.includes(nextKey) && serializeBook()===bookBefore
    """)
    check('mask monthly values, percentages, labels and forecast', r"""
        dlg.close(); hide=true; render(); yearSheet()
        const visible=$('main').innerText+dlg.innerText+Array.from(document.querySelectorAll('.slip'),e=>e.ariaLabel).join()
        return visible.includes('••••') && !/¥[-−]?\d|\d%|最高/.test(visible)
    """)
    check('empty state omits inactive link and unused groups', """
        dlg.close(); R=[]; plans=[]; hide=false; prefs.theme='dark'; render(); yearSheet()
        return !$('.inkLink') && !dlg.innerText.includes('按账户') && !dlg.innerText.includes('按计划')
            && dlg.innerText.includes('暂无定期扣款') && document.body.classList.contains('night')
    """)
    page.evaluate("""
        dlg.close()
        R=Array.from({length:12},()=>line('大额测试',9999999900,0))
        R.push(line('上月',10000,2,prevKey+'-01'))
        plans=[{n:'测试长名称VeryLongPlanName费用',id:'big',v:9999999900,c:3,a:0,
                anchor:1,freq:'m',next:nextKey+'-01'}]
        render(); $('.monthlyDelta').open=true
    """)
    page.wait_for_selector('.inkChanges')
    page.evaluate('yearSheet()')
    for width in [320, 390, 920]:
        page.set_viewport_size({'width': width, 'height': 850})
        check('large amounts and barcode at %d px' % width, """
            return Array.from(document.querySelectorAll('.paperRoll')).every(roll=>
                roll.querySelector('.printedTotal').textContent==='¥1,199,999,988.00'
                && getComputedStyle(roll.querySelector('.inkBarcode svg')).stroke==='none'
                && Array.from(roll.querySelectorAll('.printedTotal,.inkItem,.changeLine,.inkLine,.inkBarcode'))
                    .every(el=>el.scrollWidth<=el.clientWidth+1)
            )
        """)
    page.emulate_media(reduced_motion='reduce')
    page.goto(url)
    page.evaluate("prefs.buzz=true;go(2)")
    page.wait_for_timeout(330)
    check('reduced motion skips paper feed and vibration requests', """
        return !!$('.paperRoll') && !printTimes.length && !pulses.length
    """)
    browser.close()
