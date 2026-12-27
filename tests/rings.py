"""Editor regression for sketch cleanup and ring-relative camera controls."""
import os
import math
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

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
    def coords():
        return page.evaluate('draft.atoms.map(a=>a.slice(1,4))')
    def thickness(points):
        a,b,c=points[::2][:3]
        u,v=[[x-y for x,y in zip(p,a)] for p in (b,c)]
        n=[u[i-2]*v[i-1]-v[i-2]*u[i-1] for i in range(3)]
        return max(abs(sum((x-y)*z for x,y,z in zip(p,a,n)))/math.hypot(*n) for p in points)
    def assemble(orders):
        page.click('#blank')
        page.click('#quick button:text-is("C")')
        page.click('#attach')
        for order in orders[:-1]:
            page.click('#orders button:nth-child(%d)'%order)
            page.click('#attach')
        page.select_option('#pickAtom','5')
        page.select_option('#pickSecond','0')
        page.click('#orders button:nth-child(%d)'%orders[-1])
        page.click('#connect')
        page.click('#saturate')
    page.goto(base+'#build')
    assemble([2,1]*3)

    original=coords()
    bonds=page.evaluate('draft.bonds')
    assert len(original)==12 and len(bonds)==12
    page.emulate_media(reduced_motion='no-preference')
    page.select_option('#optSpeed','4000')
    page.set_viewport_size({'width':390,'height':844})
    page.click('#relax')
    page.wait_for_function("document.querySelector('#optProgress').value>.05")
    assert coords()==original
    assert page.evaluate('window.refinementPreview.atoms.some((a,i)=>a[1]!==draft.atoms[i][1])')
    assert page.evaluate('JSON.parse(localStorage.getItem("orbita.draft1")).atoms.map(a=>a.slice(1,4))')==original
    page.click('#optCancel')
    assert coords()==original
    page.click('#relax')
    page.wait_for_function("document.querySelector('#optProgress').value>.05")
    page.click('#optFinish')
    page.wait_for_function("!window.refinementPreview")
    assert page.is_visible('#optResult')
    page.select_option('#optSpeed','0')
    page.set_viewport_size({'width':1366,'height':840})
    aligned=coords()
    assert thickness(aligned)<1e-7
    for i,j,_ in bonds:
        assert abs(math.dist(aligned[i],aligned[j])-(1.397 if max(i,j)<6 else 1.084))<1e-6
    for _ in range(4):
        page.click('#relax')
        page.wait_for_function("!window.refinementPreview")
        assert coords()==aligned
    page.click('#undo')
    assert coords()==original
    page.click('#redo')
    assert coords()==aligned
    assert page.evaluate('draft.bonds')==bonds

    def view(button):
        page.click(button)
        page.wait_for_function('!queued && positions.length===draft.atoms.length')
        return page.evaluate('positions.map(p=>[p.x,p.y,p.z])')

    for width in (1366,390,320):
        page.set_viewport_size({'width':width,'height':844})
        top=view('#lookTop')
        assert max(abs(p[2]) for p in top)<1e-6
        side=view('#lookSide')
        assert max(p[1] for p in side)-min(p[1] for p in side)<1e-5
        assert coords()==aligned
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':1366,'height':840})
    # Perturb a single C-H direction just enough to show 0.09° at its carbon.
    page.evaluate("""() => {
       const [i,h]=draft.bonds.find(([i,j])=>i<6&&j>=6)
       const o=draft.atoms[i],a=draft.atoms[h],b=draft.atoms[(i+1)%6]
       const u=[1,2,3].map(k=>(a[k]-o[k])/1.084)
       const v=[1,2,3].map((k,j)=>((b[k]-o[k])/1.397+u[j]*.5)/Math.sin(Math.PI/3))
       const t=.09*Math.sqrt(1.5)*Math.PI/180
       change(()=>u.forEach((x,k)=>a[k+1]=o[k+1]+1.084*(Math.cos(t)*x+Math.sin(t)*v[k])))
       $('fitCenter').value=String(i)
       $('fitCenter').dispatchEvent(new Event('change'))
    }""")
    page.select_option('#fitStyle','sp2')
    assert '0,09°' in page.inner_text('#fitInfo'),page.inner_text('#fitInfo')
    page.check('#optTarget')
    for _ in range(2):
        page.click('#relax')
        page.wait_for_function("!window.refinementPreview")
        assert '0,00°' in page.inner_text('#fitInfo'),page.inner_text('#fitInfo')
    page.uncheck('#optTarget')
    page.select_option('#fitStyle','off')
    assemble([1]*6)
    page.click('#relax')
    page.wait_for_function("!window.refinementPreview")
    assert thickness(coords()[:6])>.1
    assert len(coords())==18
    for cid,planar in [(241,True),(8078,False)]:
        page.goto(base+'#db?cid='+str(cid))
        page.wait_for_selector('#source:has-text("'+str(cid)+'")')
        page.click('#edit')
        page.click('#relax')
        page.wait_for_function("!window.refinementPreview")
        assert (thickness(coords()[:6])<1e-6)==planar
        if planar:
            assert thickness(coords())<1e-6
            first=coords()
            page.click('#relax')
            page.wait_for_function("!window.refinementPreview")
            assert coords()==first
    assert not errors,errors
    browser.close()
    print('Benzene, cyclohexane, history and views OK')
