"""Isolated Chromium smoke tests. Set CHROME to an executable when needed."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


app = Path(__file__).resolve().parents[1]
local_chrome = app.parent / "chrome"
chrome = os.getenv("CHROME") or (str(local_chrome) if local_chrome.is_file() else None)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto((app / "assets/index.html").as_uri() + "?book=mine")
    ready = 'writerReady && !!document.querySelector("nav")'
    page.wait_for_function(ready)
    e=page.evaluate
    wait=page.wait_for_timeout
    e("compose();for(const n of '128÷4')keypad(n)")
    wait(300)
    e("billBackProgress('start',0);billBackProgress('move',.6)")
    wait(70)
    e("duckBack()")
    page.wait_for_selector('.discard[open]')
    e("duckBack()")
    assert e("dlg.open&&$('output').innerText.includes('32.00')")
    e("openDimensions()")
    e("document.querySelector('.moreDims [name=merchant]').value='测试';duckBack()")
    assert e("!!document.querySelector('.discard[open]')")
    page.click('.discard .drop')
    e("keypad('完成');keypad('完成')")
    wait(340)
    assert e("!dlg.open&&R.length===1&&R[0].v===3200")
    e("compose();keypad('5');duckBack()")
    page.click('.discard .drop')
    wait(320)
    assert e("!dlg.open&&R.length===1")
    e("compose()")
    wait(310)
    t=page.locator('#symbol').bounding_box()
    x,y=t['x']+t['width']/2,t['y']+7
    for d in [55,190]:
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(x,y+d,steps=8)
        wait(130)
        if d>160:assert e("parseFloat(dlg.style.getPropertyValue('--pull'))>160")
        page.mouse.up();wait(420)
        assert e('dlg.open')==(d==55)
    page.emulate_media(reduced_motion="reduce")
    assert e("()=>{compose();duckBack();return !dlg.open}")
    assert not errors,errors
    print('OK confirmation, cancellation, nested draft, duplicate save, rubber band, reduced motion')
    browser.close()
