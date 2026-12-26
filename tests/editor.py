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
    page.emulate_media(reduced_motion='reduce')
    page.goto(base+'#db?cid=2519')
    page.wait_for_selector('#source:has-text("2519")')
    center=page.input_value('#fitCenter')
    page.click('#edit')
    page.wait_for_selector('#build')
    assert page.input_value('#pickAtom')==center
    for w in [1440,900,390,320]:
        page.set_viewport_size({'width':w,'height':844})
        page.wait_for_function('canvas.width===Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio))')
        assert page.evaluate("positions.every(p=>p.x>=p.r && p.x+p.r<=canvas.clientWidth)")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if page.is_visible('#expandView'):
        page.click('#expandView')
        page.wait_for_function('document.fullscreenElement===document.getElementById("viewport")')
        page.click('#expandView')
        page.wait_for_function('!document.fullscreenElement')
    page.click('#blank')
    page.click('#quick button:text-is("C")')
    page.click('#attach')
    page.click('#depthDrag')
    page.wait_for_function('positions.length===1')
    x,y=page.evaluate('()=>{const r=canvas.getBoundingClientRect();return [r.left+positions[0].x,r.top+positions[0].y]}')
    start=page.evaluate('[positions[0].x,positions[0].y,positions[0].z]')
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+18,y-32,steps=3)
    page.mouse.up()
    page.wait_for_function('positions[0].z>0.01')
    assert page.evaluate('p=>Math.hypot(positions[0].x-p[0],positions[0].y-p[1])<1',start)
    page.click('#depthDrag')
    page.click('#quick button:text-is("O")')
    expect(page.locator('#attach')).to_have_text('Присоединить O')
    page.click('#attach')
    page.select_option('#pickAtom','0')
    page.select_option('#pickSecond','1')
    page.click('#bondOrders button:nth-child(2)')
    assert page.evaluate('draft.bonds[0][2]')==2
    page.click('#disconnect')
    assert page.evaluate('draft.bonds.length')==0
    page.click('#orders button:nth-child(2)')
    page.click('#connect')
    assert page.evaluate('draft.bonds[0][2]')==2
    page.click('#undo')
    assert page.evaluate('draft.bonds.length')==0
    page.click('#redo')
    assert page.evaluate('draft.bonds[0][2]')==2
    page.select_option('#pickAtom','1')
    page.click('#atomFields summary')
    page.locator('#coords input').last.fill('-1')
    page.locator('#coords input').last.press('Enter')
    page.locator('#coords input').last.blur()
    assert page.evaluate('draft.atoms[1][4]')==-1
    page.click('#deselect')
    page.reload()
    page.wait_for_selector('#build')
    assert page.evaluate('draft.atoms[1][4]')==-1
    page.click('#atlas')
    page.click('#database')
    page.wait_for_selector('#fitLayer #fitStyle')
    assert not page.is_visible('#editBar')
    assert not errors,errors
    browser.close()
    print('Editor actions and responsive canvas OK')
