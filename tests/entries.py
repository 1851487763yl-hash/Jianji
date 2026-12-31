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

    def check(label, body):
        result = page.evaluate("()=>{" + body + "}")
        assert result is True and not errors, (label, result, errors)
        print("OK", label)

    check("new expense from calculator", """
        compose(0)
        for (const key of '2469.12÷2') keypad(key)
        dlg.querySelector('[name=n]').value='测试店'
        keypad('完成')
        return R.length===1 && R[0].v===123456 && A[0].v===-123456
    """)
    page.wait_for_function("!dlg.open", timeout=1000)
    check("old subcategory survives edit", """
        R[0].sub='旧版分类'; save(); record(0,0)
        const f=dlg.querySelector('form')
        f.elements.n.value='测试店甲'
        f.requestSubmit()
        return R[0].n==='测试店甲' && R[0].sub==='旧版分类' && A[0].v===-123456
    """)
    check("search signed amounts and edit the filtered record", """
        postOrWait({n:'工资',a:1,v:123456,c:9,d:today,sub:''});save();searchAll()
        window.matches=q=>{findRows(q);return Array.from(document.querySelectorAll('#results .slipText b'),b=>b.textContent)}
        if(matches('￥１，２３４．５６元').length!==2 || matches('1,23,4.56').length ||
           matches('+¥1,234.56').join()!=='工资' || matches('测试店 −¥1,234.56').join()!=='测试店甲')return false
        $('#results .slip').click()
        const f=dlg.querySelector('form')
        f.elements.v.value='1234.50'; f.elements.a.value='2'; f.requestSubmit()
        return R[1].a===2 && R[1].v===123450 && R[1].sub==='旧版分类' && R[0].v===123456 &&
               A[0].v===0 && A[1].v===123456 && A[2].v===-123450
    """)
    check("refund matches both partial and aggregate amounts", """
        window.refundTest=value=>{
            refundMenu(1)
            const f=dlg.querySelector('form')
            f.elements.v.value=value; f.requestSubmit()
        }
        refundTest('20.50'); refundTest('3.55'); searchAll()
        searchFilter.kind=3;paintFilters()
        if(!['退款 20.50','￥3.55','24.05','1,234.50','1210.45'].every(q=>matches(q).length===1))return false
        if(!$('.searchTotals').textContent.includes('¥1,210.45')||A[2].v!==-121045)return false
        hide=true
        const masked=['20.50','3.55','24.05','1234.50','1210.45'].every(q=>!matches(q).length)
        hide=false;dlg.close();refundTest('1210.45');searchAll()
        const zero=matches('已全退 0.00').length===1 && A[2].v===0
        removeEntry(1)
        const protectedEntry=dlg.innerText.includes('查看退款')
        for(let i=0;i<3;i++)undoRefund(1)
        return masked && zero && protectedEntry && !R[1].refunds && A[2].v===-123450
    """)
    page.evaluate("window.before=serializeBook(); record(2,1)")
    page.get_by_role("button", name="删除这笔", exact=True).tap()
    page.get_by_role("button", name="确认删除", exact=True).tap()
    check("delete expense from correct account", "return R.length===1 && A[2].v===0 && A[1].v===123456")
    page.locator(".toast button").tap()
    check("undo restores exact row order and balance", "return before===serializeBook() && before===diskBook")
    check("income, archived and linked transactions", """
        window.removeTest=i=>{removeEntry(i);dlg.querySelector('button.warn').click()}
        removeTest(0)
        if(A[1].v!==0)return false
        $('.toast button').click()
        if(serializeBook()!==before)return false
        R.push({n:'旧账',a:1,c:3,d:today,v:2800,history:true,origin:'旧钱包',sourceKey:'old'})
        claimMake(R[1],1000,'测试报销',true);save()
        const archive=serializeBook()
        removeTest(2)
        if(A[1].v!==123456)return false
        $('.toast button').click()
        removeEntry(1)
        const ok=dlg.innerText.includes('已关联报销') && serializeBook()===archive
        dlg.close();return ok
    """)
    check("undo does not roll back newer writes", """
        removeTest(0)
        postOrWait({n:'新账',a:0,c:3,d:today,v:30}); save()
        const current=serializeBook()
        $('.toast button').click()
        return current===serializeBook() && current===diskBook && A[1].v===0 && A[0].v===-30
    """)
    check("failed delete rolls back and retry succeeds", """
        const original=Storage.prototype.setItem,prior=serializeBook()
        try{
            Storage.prototype.setItem=()=>{throw Error('quota')}
            removeTest(0)
            if(!dlg.open||!$('#error').innerText||serializeBook()!==prior)return false
        }finally{Storage.prototype.setItem=original}
        dlg.querySelector('button.warn').click()
        return !dlg.open && A[0].v===0 && R.length===2
    """)
    check("failed undo cannot leave phantom records", """
        const original=Storage.prototype.setItem,prior=serializeBook()
        try{
            Storage.prototype.setItem=()=>{throw Error('quota')}
            $('.toast button').click()
            return !$('.toast button') && serializeBook()===prior && diskBook===prior
        }finally{Storage.prototype.setItem=original}
    """)
    page.reload()
    page.wait_for_function(ready)
    check("reload", "return R.length===2 && A[0].v===0 && A[1].v===0 && A[2].v===-123450")
    page.set_viewport_size({"width":320,"height":740})
    check("long receipt fits narrow screen and undo preserves transfers and pending rows", """
        postOrWait({n:'W'.repeat(24),a:0,c:0,d:today,v:999999999})
        postOrWait({n:'待扣',a:2,c:2,d:stepDate(today,1),v:990})
        if(postMove(new Map([['from','2'],['to','1'],['d',today],['n','']]),100))return false
        save();const snapshot=serializeBook()
        removeEntry(0)
        if(dlg.scrollWidth>dlg.clientWidth+1)return false
        dlg.querySelector('button.warn').click()
        const undo=$('.toast button')
        undo.click();undo.click()
        return serializeBook()===snapshot
    """)
    check("existing quick undo supersedes and invalidates older undo", """
        quick.push([0,1990,0,'早餐','']);save()
        removeEntry(0);dlg.querySelector('button.warn').click()
        const old=$('.toast button'),afterDelete=serializeBook()
        instant(0)
        old.click()
        if(R[0].n!=='早餐'||A[0].v!==-1990)return false
        $('.toast button').click()
        return serializeBook()===afterDelete
    """)
    browser.close()
