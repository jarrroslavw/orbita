"""Optional browser smoke test. No public server and no credentials required."""
import os
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1]/'dist'
handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as p:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width':1366,'height':840})
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(25000)
    page.goto(f'http://127.0.0.1:{server.server_port}/#lab/h2')
    page.wait_for_selector('#practiceGL')
    assert not page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.endsWith('/extended.json'))")
    for key in ('atom','hybrid','complex','salt','cell','rate','h2'):
        page.select_option('#lessonTopic',key)
        page.wait_for_selector(f'#lesson[data-scene="{key}"]')
        page.eval_on_selector('#progress',"(e)=>{e.value=2000;e.dispatchEvent(new Event('input'))}")
        page.wait_for_function("document.querySelector('#bar button:nth-child(3)').classList.contains('on')")
        assert page.get_attribute('#scene','data-renderer')=='webgl'
    page.wait_for_function("document.querySelector('#controls output').textContent.includes('74,14')")
    page.click('#record')
    page.reload()
    page.wait_for_selector('#readings p')
    assert '74,14' in page.inner_text('#readings')
    page.click('#clearLog')
    page.set_viewport_size({'width':390,'height':844})
    page.click('#atlas')
    page.wait_for_function("document.querySelector('#loading').textContent===''&&document.querySelector('#cards button')")
    print(page.inner_text('#hits'))
    page.fill('#composition','C, H, O')
    page.fill('#minMass','46')
    page.fill('#maxMass','47')
    page.select_option('#net','0')
    assert 'Этанол' in page.inner_text('#cards')
    page.click('#clearFilters')
    page.click('#constructorTab')
    page.wait_for_selector('#build')
    page.click('#elementsTab')
    page.wait_for_selector('#table')
    page.click('#brand')
    page.wait_for_selector('#portals')
    # Reproduce a browser that still has the previous unversioned navigation script.
    page.route('**/atlas.js', lambda route: route.fulfill(
        content_type='application/javascript',body='throw Error("Unversioned atlas.js loaded")'))
    page.goto(f'http://127.0.0.1:{server.server_port}/?revisit=1#cod')
    page.wait_for_selector('#cellTools')
    assert page.inner_text('#top a.current') == 'Кристаллы'
    assert page.is_hidden('#lesson')
    page.click('#atlas')
    page.get_by_role('button',name='Кристаллы COD').click()
    page.wait_for_selector('#cellTools')
    assert page.url.endswith('#cod')
    page.reload()
    page.wait_for_selector('#cellTools')
    assert page.is_hidden('#lesson') and page.is_visible('#codPanel')
    assert not errors, errors
    print('WebGL, journal, catalogue, navigation OK')
    browser.close()
    server.shutdown()
