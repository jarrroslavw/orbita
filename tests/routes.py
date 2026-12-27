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
    page.fill('#taskSearch','кальцит')
    page.wait_for_selector('#taskResults a:has-text("Все совпадения")')
    page.locator('#taskResults a').first.click()
    page.wait_for_selector('#bankRows:has-text("Calcite")')
    page.goto(base+'engine.html#home')
    page.click('#labTiles a[href="./#geometry"]')
    frame=page.frame_locator('#geometry')
    picker=frame.locator('#browse select')
    expect(picker.locator('option').first).to_contain_text('Молекулы',timeout=20000)
    frame.locator('#browse input').fill('этанол')
    frame.locator('#browse input').press('Enter')
    expect(frame.locator('article')).to_contain_text('C₂')
    page.emulate_media(reduced_motion='reduce')
    frame.locator('.rail button').nth(1).click()
    expect(frame.locator('section p')).to_contain_text('1,420 Å')
    canvas=frame.locator('canvas')
    before=canvas.evaluate('c=>c.toDataURL()')
    canvas.press('ArrowRight')
    expect(frame.locator('.rail .on')).to_have_text('Центр')
    frame.locator('#closer').click()
    assert before!=canvas.evaluate('c=>c.toDataURL()')
    frame.locator('aside button').nth(1).click()
    page.set_viewport_size({'width':390,'height':840})
    # Ethanol, carbon C2 in the default oxygen view
    # Locate the rendered atom from its canvas label, independent of viewport.
    canvas.evaluate('''c=>{
      const g=c.getContext('2d'),draw=g.fillText.bind(g)
      g.fillText=(name,x,y,...args)=>{
       if(name==='C2'){const pt=new DOMPoint(x,y).matrixTransform(g.getTransform())
        c.point={x:pt.x*c.clientWidth/c.width,y:pt.y*c.clientHeight/c.height}}
       draw(name,x,y,...args)
      }
    }''')
    frame.locator('aside button').nth(1).click()
    pt=canvas.evaluate('c=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(c.point))))')
    assert pt
    canvas.click(position=pt)
    expect(frame.locator('#sitePick')).to_have_value('1')
    page.set_viewport_size({'width':1366,'height':840})
    page.emulate_media(reduced_motion='no-preference')
    frame.locator('#sitePick').select_option(index=1)
    frame.locator('#anglePick').select_option(index=1)
    expect(frame.locator('section p')).to_contain_text('°')
    frame.locator('.rail button').last.click()
    expect(frame.locator('section p')).to_contain_text('шаблон')
    assert page.locator('#geometry').is_visible()
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert frame.locator('nav button').count()==0
    frame.locator('#browse input').fill('297')
    frame.locator('#browse input').press('Enter')
    expect(frame.locator('.rail button')).to_have_count(5)
    frame.locator('.rail button').nth(2).click()
    expect(frame.locator('section p')).to_contain_text('Граней 4')
    frame.locator('.rail button').nth(3).click()
    expect(frame.locator('section p')).to_contain_text('109,47°')
    frame.locator('.rail button').last.click()
    expect(frame.locator('h2')).to_contain_text('Тетраэдр')
    expect(frame.locator('section p')).to_contain_text('Δ 0°')
    assert frame.locator('body').evaluate('e=>e.scrollWidth<=e.clientWidth')
    frame.locator('#browse input').fill('вода')
    picker.select_option('lesson0')
    expect(frame.locator('h1')).to_have_text('Вода')
    expect(frame.locator('.rail button')).to_have_count(4)
    page.goto(base+'#atlas')
    expect(page.locator('#pubCount')).to_contain_text('694 записи')
    expect(page.locator('#ligCount')).to_contain_text('52 записи')
    page.click('.atlasPaths a[href*="rcsb"]')
    expect(page.locator('.atlasPaths')).to_be_hidden()
    page.fill('#needle','ATP')
    page.click('#clearFilters')
    expect(page.locator('#hits')).to_contain_text('52')
    expect(page.locator('#cards button').first).to_contain_text('RCSB')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':1366,'height':840})
    page.goto(base+'#geometry?cid=PDB%20ATP')
    expect(frame.locator('#recordLink')).to_be_visible(timeout=20000)
    frame.locator('#recordLink').click()
    page.wait_for_selector('#source:has-text("ATP")')
    expect(page.locator('#recordLinks a[href="#complex"]')).to_be_visible()
    page.goto(base+'#table')
    page.click('#grid button:nth-child(6)')
    expect(page.locator('#elementLinks')).not_to_contain_text('Кальцит')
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
    server.shutdown()
    print('Atlas, lab and geometry OK')
