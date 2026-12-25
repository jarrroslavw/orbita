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
    for width in (1366,390):
        page.set_viewport_size({'width':width,'height':844})
        page.emulate_media(reduced_motion='reduce')
        page.click('#learn')
        page.select_option('#lessonTopic','salt')
        page.click('#controls button:last-child')
        page.eval_on_selector('#progress',"(e)=>{e.value=2145;e.dispatchEvent(new Event('input'))}")
        page.wait_for_selector('#saltCell[href$="t=2145&ions=1"]')
        page.press('#saltCell','Enter')
        page.wait_for_selector('#cellTools')
        assert page.url.endswith('#cod?q=9008678&t=2145&ions=1')
        assert 'COD 9008678' in page.inner_text('#codInfo')
        assert '5.64056' in page.inner_text('#facts')
        assert page.locator('#viewport').bounding_box()['y'] < 844
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.go_back()
        page.wait_for_selector('#saltCell')
        assert page.input_value('#progress')=='2145'
        page.go_forward()
        page.wait_for_selector('#cellTools')
        page.reload()
        page.wait_for_selector('#cellTools')
        page.press('#saltBack','Enter')
        page.wait_for_selector('#saltCell[href$="t=2145&ions=1"]')
        assert page.inner_text('#controls .active')=='Только ионы'
        page.click('#learn')
        page.select_option('#lessonTopic','h2')
        page.wait_for_selector('#saltCell[href*="cid=783"]')
        page.click('#controls button:last-child')
        page.eval_on_selector('#controls input',"(e)=>{e.value=85.25;e.dispatchEvent(new Event('input'))}")
        page.click('#saltCell[href$="anti=1"]')
        page.wait_for_selector('#source:has-text("783")')
        assert '2D' in page.inner_text('#source')
        page.click('#compoundBack')
        page.wait_for_selector('#controls .active:has-text("σ*")')
        assert page.input_value('#controls input')=='85.25'
        page.select_option('#lessonTopic','complex')
        page.eval_on_selector('#controls input',"(e)=>{e.value=4;e.dispatchEvent(new Event('input'))}")
        page.click('#saltCell[href$="n=4"]')
        page.wait_for_selector('#codInfo:has-text("9011352")')
        page.wait_for_selector('#cellTools')
        page.reload()
        page.click('#saltBack')
        page.wait_for_selector('#saltCell[href$="n=4"]')
        assert page.input_value('#controls input')=='4'
    page.route('**/cod/cells14.json',lambda route: route.abort())
    page.goto(f'http://127.0.0.1:{server.server_port}/?offline=1#cod?q=9008678&t=1000&ions=0')
    page.wait_for_selector('#codInfo:has-text("Не удалось")')
    assert page.is_hidden('#viewport') and page.is_hidden('#cellTools')
    assert page.get_attribute('#rawCif','href').endswith('/9008678.cif')
    page.click('#saltBack')
    page.wait_for_selector('#saltCell[href$="t=1000&ions=0"]')
    assert page.inner_text('#controls .active')=='С водой'
    page.click('#elementsTab')
    page.click('#grid button:nth-child(11)')
    page.click('#elementLinks a[href="#db?cid=5234"]')
    page.wait_for_selector('#source:has-text("5234")')
    assert page.is_hidden('#ruler')
    page.click('#recordLinks a[href="#cod?q=9008678"]')
    page.wait_for_selector('#codInfo:has-text("Не удалось")')
    # Compare via the ordinary crystal search, then restore in a fresh context.
    page.unroute('**/cod/cells14.json')
    page.click('#crystalTab')
    page.click('#codPanel .compareLink')
    page.wait_for_selector('#compare table')
    assert '6 × Cl' in page.inner_text('#compare table') and '8 × Cl' in page.inner_text('#compare table')
    for width in (390,1366):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    left=page.locator('.paired section').first
    left.locator('.instrument select').select_option('angle')
    for j,i in enumerate([1,0,2]):
        left.locator('.points select').nth(j).select_option(str(i))
    assert left.locator('output').inner_text()=='90.00 °'
    left.locator('.coord select').select_option('4')
    left.locator('.coord input').fill('4')
    assert '18' in left.locator('strong').inner_text()
    page.check('.same')
    left.locator('.crystalCanvas').press('ArrowRight')
    page.click('#compare .save')
    assert page.locator('.savedLinks a').count()==1
    other=browser.new_page(viewport={'width':390,'height':844})
    other.on('pageerror',lambda e: errors.append(str(e)))
    other.goto(page.url)
    other.wait_for_selector('#compare table')
    assert page.url==other.url
    assert other.locator('.paired output').first.inner_text()=='90.00 °'
    assert other.is_checked('.same') and other.locator('.coord input').first.input_value()=='4'
    assert other.locator('.coord select').first.input_value()=='4'
    assert other.locator('.savedLinks a').count()==0
    other.close()
    page.click('a:has-text("Кальцит и арагонит")')
    page.wait_for_selector('#compare td:text-is("9 × O")')
    assert '6 × O' in page.inner_text('#compare table')
    page.fill('#compare [name=left]','9009743')
    page.click('#compare form button')
    page.wait_for_selector('#compare th:has-text("9009743")')
    page.route('**/cod/cells14.json',lambda route: route.abort())
    page.click('a:has-text("NaCl и CsCl")')
    page.wait_for_selector('.loadNote:has-text("Не удалось")')
    assert page.is_hidden('#compare table') and page.is_disabled('#compare .copy')
    page.unroute('**/cod/cells14.json')
    page.locator('.loadNote button').first.click()
    page.wait_for_selector('#compare table')
    print('Structure links, geometry, periodic shells, comparison and recovery OK')
    page.goto(f'http://127.0.0.1:{server.server_port}/#start')
    page.click('.engineEntry')
    page.wait_for_selector('article:has-text("249")')
    page.click('nav a[href="#balance"]')
    page.wait_for_selector('article:has-text("11O")')
    page.click('nav a[href="#units"]')
    page.wait_for_selector('article:has-text("298")')
    assert not errors, errors
    print('WebGL, journal, catalogue, navigation OK')
    browser.close()
    server.shutdown()
