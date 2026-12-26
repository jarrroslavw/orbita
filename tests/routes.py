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
    page.on('pageerror',lambda e: print('ERROR',e))
    page.goto(base+'engine.html#home')
    page.click('#labTiles a[href="./#geometry"]')
    frame=page.frame_locator('#geometry')
    picker=frame.locator('#browse select')
    expect(picker.locator('option').first).to_contain_text('Молекулы',timeout=20000)
    frame.locator('#browse input').fill('этанол')
    frame.locator('#browse input').press('Enter')
    expect(frame.locator('article')).to_contain_text('C₂')
    frame.locator('.rail button').last.click()
    expect(frame.locator('section p')).to_contain_text('шаблон')
    assert page.locator('#geometry').is_visible()
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    frame.locator('nav button').first.click()
    expect(frame.locator('h1')).to_have_text('Вода')
    page.goto(base+'#atlas')
    page.click('.atlasPaths a[href*="rcsb"]')
    expect(page.locator('#cards button').first).to_contain_text('RCSB')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':1366,'height':840})
    page.goto(base+'#geometry?cid=PDB%20ATP')
    expect(frame.locator('#recordLink')).to_be_visible(timeout=20000)
    frame.locator('#recordLink').click()
    page.wait_for_selector('#source:has-text("ATP")')
    page.goto(base+'#db?cid=962')
    page.wait_for_selector('#source:has-text("962")')
    page.select_option('#fitStyle','sp3')
    expect(page.locator('#fitInfo')).to_contain_text('109,47')
    page.click('#edit')
    page.wait_for_selector('#build')
    page.click('#more')
    before=page.evaluate('[angle,tilt,zoom]')
    assert page.locator('#studio').evaluate('e=>e.tagName!=="DIALOG"')
    page.click('#geoLink')
    expect(frame.locator('h1')).to_have_text('Мой черновик')
    frame.locator('#recordLink').click()
    page.wait_for_selector('#build')
    assert page.evaluate('[angle,tilt,zoom]')==before
    assert not errors,errors
    browser.close()
    print('Atlas, lab and geometry OK')
