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
    e("compose(0);window.base=A[0].v;choose(2);dlg.querySelector('[name=channel]').value='拼多多';keypad('2');keypad('7')")
    wait(350)
    y=e("$('.pad').getBoundingClientRect().top")
    e("keypad('再记');keypad('再记')")
    assert e("R.length===1&&A[0].v===base-2700&&!dlg.querySelector('[name=channel]').value"),errors
    assert abs(e("$('.pad').getBoundingClientRect().top")-y)<1
    page.click('#carryPlatform')
    e("keypad('5')")
    page.click('#rapidRow .swiftBar button')
    assert e("R.length===0&&draft.num==='5'&&A[0].v===base"),errors
    page.click('#rapidRow .swiftBar button')
    assert e("R.length===1&&draft.num==='5'&&A[0].v===base-2700")
    e("keypad('完成');keypad('完成')")
    page.wait_for_selector('dialog.composer',state='hidden')
    assert e("R.length===2&&R[0].channel==='拼多多'")
    page.get_by_text('撤销',exact=True).click()
    assert e("R.length===1&&A[0].v===base-2700")
    page.get_by_text('恢复',exact=True).click()
    assert e("R.length===2&&A[0].v===base-3200")
    e("clearReceipt();searchAll()")
    page.fill('.searchInput input','拼多多')
    page.locator('#results .slip').first.click()
    page.click('dialog .top button' if page.locator('dialog .top button').count() else 'dialog .row button')
    page.wait_for_selector('#results')
    assert e("$('.searchInput input').value==='拼多多'&&visibleBills().length===2"),errors
    page.reload()
    page.wait_for_selector('#results')
    assert e("visibleBills().length===2")
    e("dlg.close();hide=true;compose(0);dlg.querySelector('[name=d]').value='2099-12-01';keypad('9');keypad('完成')")
    page.wait_for_selector('dialog.composer',state='hidden')
    assert e("pendingOnce.length===1&&!$('#savedReceipt').innerText.includes('9')&&!$('#savedReceipt').innerText.includes('修改')")
    e("window.bal=A[0].v;$('#savedReceipt button').click()")
    assert e("!pendingOnce.length&&A[0].v===bal")
    assert not errors,errors
    print('OK rapid, undo, restore, keyboard, search, refresh, private future')
    e("hide=false;clearReceipt();searchAll()")
    page.fill('.searchInput input','拼多多')
    page.locator('#results .slip').first.click()
    page.fill('dialog [name=v]','12')
    page.click('dialog form button.primary')
    page.wait_for_selector('#results')
    assert e("R.some(x=>x.v===1200)&&visibleBills().length===2"),errors
    page.locator('#results .slip').first.click()
    page.get_by_text('删除这笔',exact=True).click()
    page.get_by_text('确认删除',exact=True).click()
    page.wait_for_selector('#results')
    assert e("visibleBills().length===1&&R.length===1")
    page.locator('#results .slip').first.click()
    page.get_by_text('复制为新账单',exact=True).click()
    assert e("dlg.classList.contains('composer')&&draft.num===(R[0].v/100).toFixed(2)&&R.length===1"),errors
    assert not errors, errors
    print('OK edit, delete, copy preview')
