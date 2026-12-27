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
    for w in (1366,390):
        page.set_viewport_size({'width':w,'height':844})
        page.emulate_media(reduced_motion='reduce' if w==390 else 'no-preference')
        for example,n,d,cod in [('nickel',6,1,1010638),('chelate',3,2,2208391)]:
            page.goto(base+'engine.html#home')
            page.click(f'#labTiles a[href="#system?example={example}"]')
            page.click('#solveSystem')
            view=page.locator('.ligandView')
            plot=view.locator('.stepPlot button')
            expect(plot).to_have_count(n+1)
            canvas=view.locator('canvas')
            view.get_by_text('Полиэдр',exact=True).click()
            view.locator('summary').click()
            last=None
            for i in range(n+1):
                plot.nth(i).click()
                expect(plot.nth(i)).to_have_attribute('aria-pressed','true')
                expect(view.locator('.stepReadout')).to_contain_text('КЧ 6')
                if i:expect(view.locator('.stepReadout')).to_contain_text(f'{i*d} N')
                if i<n:expect(view.locator('.stepReadout')).to_contain_text(f'{6-i*d} O')
                assert view.locator('.activeStep').evaluate('e=>e.sectionRowIndex')==i
                assert view.locator('.activeStep td').nth(1).inner_text() in view.locator('.coordValues').inner_text()
                pixels=canvas.evaluate('c=>c.toDataURL()')
                assert pixels!=last and len(pixels)>3000
                last=pixels
            expect(view.locator('.coordValues')).to_contain_text('8,31' if d==1 else '17,67')
            view.get_by_text('Угол',exact=True).click()
            pairs=view.locator('.coordStage option')
            assert pairs.count()==15
            assert sum('180°' in x for x in pairs.all_text_contents())==3
            view.locator('.coordStage select').select_option(index=2)
            canvas.press('ArrowLeft')
            page.get_by_label('Предыдущая форма').click()
            expect(plot.nth(n-1)).to_have_attribute('aria-pressed','true')
            page.get_by_label('Следующая форма').click()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            with page.expect_popup() as opened:
                view.locator(f'a[href="./#cod?q={cod}"]').click()
            cell=opened.value
            cell.wait_for_selector(f'#codInfo:has-text("{cod}")')
            if d==1:cell.wait_for_selector('#cellTools')
            cell.close()
            expect(plot.nth(n)).to_have_attribute('aria-pressed','true')
            page.fill('[data-id="Ni+2(aq)"]','0.002')
            expect(view).to_have_count(0)
            print(w,example,'OK',flush=True)
        page.goto(base+'engine.html#system?example=competition')
        page.click('#solveSystem')
        expect(view.locator('.coordName')).to_contain_text('Ag')
        view.locator('.seriesHead select').select_option(label='Cu²⁺ + Cl⁻')
        expect(view.locator('.coordName')).to_contain_text('CuCl₄')
        view.get_by_text('Угол',exact=True).click()
        expect(view.locator('.coordStage select')).to_contain_text('109,471°')
        plot.nth(1).click()
        expect(canvas).to_be_hidden()
        expect(view.locator('.stepReadout')).to_contain_text('нет проверенной модели')
        assert not errors,errors
    browser.close()
    server.shutdown()
