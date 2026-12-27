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
    page.goto(base+'#atom')
    page.click('#studioLesson')
    assert page.locator('#studioElement option').count()==118
    page.select_option('#studioElement','92')
    page.select_option('#studioLevel',label='5f · 3 e⁻')
    assert page.locator('#studioOrbital option').count()==7
    page.keyboard.press('Escape')
    page.goto(base+'#db?cid=962')
    page.wait_for_selector('#source:has-text("962")')
    page.click('#studioModel')
    assert '°' in page.inner_text('.studioData')
    page.get_by_text('Сравнить с идеальной',exact=False).click()
    assert 'AX₂E₂' in page.inner_text('.studioData')
    assert page.locator('#studioShape option').count()==15
    page.keyboard.press('Escape')
    page.set_viewport_size({'width':390,'height':844})
    page.goto(base+'#db?cid=267')
    page.wait_for_selector('#source:has-text("267")')
    page.click('#studioModel')
    assert 'Плоская' in page.inner_text('.studioData')
    page.keyboard.press('Escape')
    page.click('#edit')
    page.wait_for_selector('#build')
    before=page.evaluate('JSON.stringify(draft)')
    page.click('#studioModel')
    assert 'Плоская' in page.inner_text('.studioData')
    for view in ['hybrid','shape','poly','atom','actual']:
        page.select_option('#studioView',view)
        assert page.locator('#studio').evaluate('el=>el.scrollWidth<=el.clientWidth')
    page.keyboard.press('Escape')
    assert before==page.evaluate('JSON.stringify(draft)')
    assert not errors,errors
    browser.close()
    server.shutdown()
    print('Studio OK')
