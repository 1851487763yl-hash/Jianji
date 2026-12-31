"""Local-only backup, rollback and Excel 97-2003 regression tests.

Run CHROME=/path/to/chromium python tests/backup.py with Playwright installed.
Set OLD_TICKET_APK to the 8.14.6 APK to include its demo export/restore test.
"""
import json
import mimetypes
import os
import struct
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def workbook(complete=True):
    """Build a small BIFF8 sheet with ordinary numbers, RK and MULRK cells."""
    def pack(fmt, *values):
        return struct.pack('<' + fmt, *values)

    def record(code, data=b''):
        return pack('HH', code, len(data)) + data

    def bof(kind):
        return record(0x0809, pack('4H2I', 0x600, kind, 0x0DBB, 0x07CC, 0, 6))

    words = []

    def text(row, col, string):
        words.append(string)
        return record(0xfd, pack('HHHI', row, col, 0, len(words) - 1))

    def rk(value, scaled=False, floating=False):
        num = round(value * 100) if scaled else value
        if floating:
            bits, = struct.unpack('<Q', pack('d', num))
            assert bits & ((1 << 34) - 1) == 0
            return (bits >> 32) | int(scaled)
        return ((num << 2) & 0xffffffff) | 2 | int(scaled)

    sheet = bof(0x10) + record(0x200, pack('IIHHH', 0, 6, 0, 11, 0))
    for col, label in enumerate(['日期', '收支类型', '金额', '类别', '二级分类', '账户']):
        sheet += text(0, col, label)
    sheet += text(0, 10, '备注')
    for row, val in enumerate([-19.90, 2200, -3.25, -12.50, -47.81], 1):
        sheet += text(row, 0, f'2025-12-0{row} 08:15') + text(row, 1, '收入' if val > 0 else '支出')
        prefix = pack('HHH', row, 2, 0)
        if row == 2:
            sheet += record(0xbd, prefix + pack('IH', rk(val), 2))
        elif row == 5:
            sheet += record(0x203, prefix + pack('d', val))
        else:
            sheet += record(0x27e, prefix + pack('I', rk(val, row in [1, 4], row in [3, 4])))
        sheet += text(row, 3, '工资' if val > 0 else '食品餐饮')
        sheet += text(row, 4, '基本工资' if val > 0 else '早餐') + text(row, 5, '   ')
        if row == 2:
            sheet += record(0xbd, pack('HHHIHIH', row, 6, 0, rk(7), 0, rk(0), 7))
    if complete:
        sheet += record(10)
    strings = record(0xfc, pack('II', len(words), len(words)) + b''.join(
        pack('HB', len(w), 1) + w.encode('utf-16le') for w in words))
    title = pack('HBB', 0, 4, 0) + b'Book'
    globals_ = bof(5) + record(0x42, pack('H', 1200))

    def boundsheet(offset):
        return record(0x85, pack('I', offset) + title)

    offset = len(globals_ + boundsheet(0) + strings + record(10))
    book = globals_ + boundsheet(offset) + strings + record(10) + sheet
    assert len(book) <= 4096

    def entry(name, kind, child, sector, length):
        name = (name + '\0').encode('utf-16le')
        return (name.ljust(64, b'\0') + pack('HBBiii', len(name), kind, 1, -1, -1, child)
                + bytes(36) + pack('iQ', sector, length))

    header = (bytes.fromhex('d0cf11e0a1b11ae1') + bytes(16) + pack('5H', 62, 3, 0xfffe, 9, 6)
              + bytes(6) + pack('10i', 0, 1, 8, 0, 4096, -2, 0, -2, 0, 9) + b'\xff' * 432)
    directory = entry('Root Entry', 5, 1, -2, 0) + entry('Workbook', 2, -1, 0, 4096)
    fat = pack('10i', *range(1, 8), -2, -2, -3) + b'\xff' * 472
    return header + book.ljust(4096, b'\0') + directory.ljust(512, b'\0') + fat


def check():
    path = os.getenv('CHROME')
    if not path and (ROOT.parent / 'chrome').is_file():
        path = str(ROOT.parent / 'chrome')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=path, args=['--no-sandbox'])
        page = browser.new_page(viewport={'width': 360, 'height': 800})
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))

        def test(name, code):
            assert page.evaluate('()=>{' + code + '}') is True, name
            assert not errors, errors
            print(name, 'OK', flush=True)

        def ready():
            page.wait_for_function('window.duckImport && writerReady', timeout=5000)

        page.goto((ROOT / 'assets/index.html').as_uri() + '?book=mine')
        ready()
        test('sample expense', """
          postOrWait({n:'晚饭',v:7710,c:0,a:0,d:today});return save()
        """)
        with page.expect_download(timeout=5000) as result:
            page.evaluate('exportBook()')
        data = json.loads(Path(result.value.path()).read_bytes())
        assert data['R'][0]['v'] == 7710 and data['A'][0]['v'] == -7710
        test('blank twice', """
          blankPreview();startBlank();blankPreview();startBlank()
          return !R.length && JSON.parse(localStorage.getItem(recoveryKey)).R[0].v===7710
        """)
        page.reload()
        ready()
        test('rollback survives restart', """
          dataMenu();previousBook();restoreBook()
          return R.length===1 && A[0].v===-7710
        """)
        test('native BOM, old dates and hidden amounts', r"""
          hide=true;save()
          const parsed=JSON.parse(exportPayload());parsed.R[0].d=dateAgo(3)
          let raw='\ufeff'+JSON.stringify(parsed),done=false
          window.Duck={backupPart:n=>raw.slice(n,n+23),endImport:()=>done=true}
          dataMenu();duckImportChunks();delete window.Duck
          return !!pendingBackup && done && dlg.innerText.includes('晚于') &&
            dlg.innerText.includes(dateAgo(3))&&!dlg.innerText.includes('77.10')
        """)
        test('repeat same JSON', """
          restoreBook()
          const copy=localStorage.getItem(recoveryKey), b=JSON.parse(exportPayload())
          b.R[0]=Object.fromEntries(Object.entries(b.R[0]).reverse())
          previewBackup(JSON.stringify(b));restoreBook()
          return R[0].d===dateAgo(3)&&JSON.parse(copy).R[0].d===today&&hide&&
            localStorage.getItem(recoveryKey)===copy
        """)
        test('cancel preview and reject corrupt file', """
          const before=serializeBook(),copy=localStorage.getItem(recoveryKey)
          previousBook();dataMenu();restoreBook()
          previousBook();previewBackup('{');restoreBook()
          return !pendingBackup&&serializeBook()===before&&localStorage.getItem(recoveryKey)===copy
        """)
        test('stale preview', """
          previousBook()
          postOrWait({n:'车费',v:1100,c:1,a:0,d:today});save();restoreBook()
          return R.length===2&&R[0].v===1100&&$('#error').innerText.includes('已更新')
        """)
        test('failed save preserves both books', """
          const before=serializeBook(),copy=localStorage.getItem(recoveryKey)
          dataMenu();previousBook()
          const old=Storage.prototype.setItem
          Storage.prototype.setItem=function(k,v){if(k==='duckV2')throw Error();old.call(this,k,v)}
          try{restoreBook()}finally{Storage.prototype.setItem=old}
          return !!saveError&&localStorage.getItem('duckV2')===before&&
            serializeBook()===before&&localStorage.getItem(recoveryKey)===copy
        """)
        test('empty replacement warning', """
          const b=JSON.parse(exportPayload());b.R=[];previewBackup(JSON.stringify(b))
          return dlg.innerText.includes('清空当前流水')
        """)
        test('recover old whitespace-only XLS account', """
          const b=JSON.parse(exportPayload())
          Object.assign(b.R[0],{history:true,origin:'  ',sourceKey:'old'})
          return parseBackup(JSON.stringify(b)).R[0].origin==='未标账户'
        """)
        test('reject incomplete sheet', 'try{xlsRows(new Uint8Array(' +
             json.dumps(list(workbook(False))) + ').buffer);return false}catch{return true}')
        with page.expect_file_chooser(timeout=5000) as chooser:
            page.evaluate('dataMenu();chooseXls()')
        chooser.value.set_files({'name': 'sample.xls', 'mimeType': 'application/vnd.ms-excel', 'buffer': workbook()})
        page.wait_for_function("dlg.innerText.includes('核对旧账')||dlg.innerText.includes('无法导入')", timeout=5000)
        test('NUMBER / RK / MULRK', """
          return importSet.map(l=>l.x.v).join()==='1990,220000,325,1250,4781' &&
            importSet.every(l=>l.checked&&!l.reason&&l.x.origin==='未标账户')
        """)
        test('append, export, undo', """
          const before=exportPayload()
          checkBatch();commitBatch()
          const b=parseBackup(exportPayload())
          if(b.R.length!==7||b.A[0].v!==-8810)return false
          undoBatch(b.R.at(-1).batch)
          return exportPayload()===before
        """)
        if os.getenv('OLD_TICKET_APK'):
            # Serve only this APK's local assets to an isolated demo page.
            with zipfile.ZipFile(os.environ['OLD_TICKET_APK']) as apk:
                old = browser.new_page()
                old.on('pageerror', lambda err: errors.append(str(err)))

                def asset(route):
                    name = 'assets' + urlsplit(route.request.url).path
                    if name in apk.namelist():
                        route.fulfill(body=apk.read(name),
                                      content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream')
                    else:
                        route.abort()

                old.route('**/*', asset)
                old.goto('http://127.0.0.1:18745/index.html?book=demo')
                old.wait_for_function('window.duckImport && writerReady', timeout=5000)
                raw = old.evaluate("""()=>{
                  let out;window.Duck={exportJson:x=>out=x};exportBook();return out
                }""")
                old.close()
            assert page.evaluate("""raw=>{
              window.originalTestBook=exportPayload()
              window.Duck={backupPart:n=>raw.slice(n,n+29),endImport:()=>{}}
              dataMenu();duckImportChunks();delete window.Duck
              if(!pendingBackup||!dlg.innerText.includes('报销'))return false
              restoreBook()
              return hide && claimRows().length===1 && plans.length===8 && exportPayload()===raw
            }""", raw)
            page.reload()
            ready()
            assert page.evaluate("exportPayload()") == raw
            test('8.14.6 claims + recurring payments, restart and rollback', """
              dataMenu();previousBook();restoreBook()
              return R.length===2&&R[0].n==='车费'&&A[0].v===-8810&&hide
            """)
        browser.close()


if __name__ == '__main__':
    check()
