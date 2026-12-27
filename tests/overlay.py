"""Optional browser smoke test. No public server and no credentials required."""
import os
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

dist = Path(__file__).resolve().parents[1]/'dist'
handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
# Allow the laboratory's parallel script requests on Windows loopback.
class BrowserServer(ThreadingHTTPServer):
    request_queue_size = 64

with BrowserServer(('127.0.0.1',0),handler) as server, sync_playwright() as p:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width':1366,'height':840})
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(25000)
    base=f'http://127.0.0.1:{server.server_port}/'
    page.goto(base+'#db?cid=962')
    page.wait_for_selector('#source:has-text("962")')
    page.click('#edit')
    page.wait_for_selector('#build')
    before=page.evaluate('JSON.stringify(draft)')
    page.select_option('#fitStyle','geometry')
    expect(page.locator('#fitInfo')).to_contain_text('109,47')
    page.select_option('#fitTemplate','right')
    expect(page.locator('#fitInfo')).to_contain_text('90°')
    page.click('#fitSummary > summary')
    expect(page.locator('#fitAngles tbody tr')).to_have_count(1)
    assert before==page.evaluate('JSON.stringify(draft)')
    page.click('#fitSummary > summary')
    page.select_option('#fitTemplate','auto')
    page.locator('#viewport canvas:not(#gl)').scroll_into_view_if_needed()
    x,y=page.evaluate("""()=>{const box=canvas.getBoundingClientRect(),p=positions[1]
        return [box.left+p.x,box.top+p.y]}""")
    prev=page.inner_text('#fitInfo')
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+42,y+36,steps=4)
    expect(page.locator('#fitInfo')).not_to_have_text(prev)
    page.mouse.up()
    assert page.input_value('#fitCenter')=='0'
    page.click('#undo')
    expect(page.locator('#fitInfo')).to_have_text(prev)
    page.select_option('#fitStyle','sp')
    expect(page.locator('#fitInfo')).to_contain_text('Линия')
    page.select_option('#fitStyle','sp3')
    expect(page.locator('#fitInfo')).to_contain_text('109,47')
    page.select_option('#fitStyle','geometry')
    page.set_viewport_size({'width':390,'height':844})
    page.click('#fitSummary > summary')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click('#blank')
    expect(page.locator('#fitLayer')).to_be_hidden()
    page.click('#undo')
    expect(page.locator('#fitInfo')).to_have_text(prev)
    assert not errors,errors
    browser.close()
    server.shutdown()
    print('Editor overlay OK')
