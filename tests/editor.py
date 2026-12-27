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
    # Enter the editor from two independent records and return from the 3D analysis.
    for cid,width in [(2519,1440),(962,390)]:
        page.set_viewport_size({'width':width,'height':844})
        page.goto(base+f'#db?cid={cid}')
        page.wait_for_selector(f'#source:has-text("{cid}")')
        page.select_option('#fitCenter',index=0)
        original=page.evaluate('JSON.stringify(selected.atoms)')
        page.click('#edit')
        page.wait_for_selector('#build')
        page.click('#studioModel')
        page.wait_for_selector('.studioData')
        page.keyboard.press('Escape')
        page.wait_for_selector('#viewport canvas:visible')
        assert original==page.evaluate('JSON.stringify(draft.atoms)')

    def scene(index=None,offset=0):
        page.wait_for_function('positions.length===draft.atoms.length && !queued')
        return page.evaluate("""([index,offset])=>{
            const r=canvas.getBoundingClientRect()
            const p=positions[index] || {x:r.width/2+offset,y:r.height/2}
            return [r.left+p.x,r.top+p.y]
        }""",[index,offset])

    def draw(handle,destination,abort=False):
        if isinstance(handle,str):
            button=page.locator(handle)
            button.scroll_into_view_if_needed()
            box=button.bounding_box()
            handle=[box['x']+box['width']/2,box['y']+box['height']/2]
        page.mouse.move(*handle)
        page.mouse.down()
        page.mouse.move(*destination(),steps=4)
        if abort:
            page.keyboard.press('Escape')
        page.mouse.up()

    page.set_viewport_size({'width':1440,'height':900})
    page.evaluate('()=>{angle=.72;tilt=-.5;zoom=1.2;invalidate()}')
    draw('#quick button:text-is("H")',lambda:scene(0))
    assert page.evaluate('draft.atoms.length===4 && draft.bonds.length===3')
    assert original==page.evaluate('JSON.stringify(selected.atoms)')
    assert original==page.evaluate('JSON.stringify(draft.atoms.slice(0,3))')
    page.click('#blank')
    draw('#quick button:text-is("O")',scene)
    for _ in range(2):
        draw('#quick button:text-is("H")',lambda:scene(0))
    assert page.evaluate('formula()')=='H₂O'
    snapshot='JSON.stringify([draft,past,future,localStorage.getItem("orbita.draft1")])'
    previous=page.evaluate(snapshot)
    draw('#attach',lambda:scene(0),abort=True)
    draw('#attach',lambda:(2,2))
    for event in ('pointercancel','lostpointercapture'):
        page.locator('#attach').hover()
        page.mouse.down()
        page.mouse.move(*scene(0),steps=3)
        page.dispatch_event('#attach',event,{'pointerId':1})
        page.mouse.up()
        assert page.evaluate(snapshot)==previous
    assert page.evaluate(snapshot)==previous
    page.click('#blank')
    draw('#quick button:text-is("C")',lambda:scene(None,-75))
    draw('#quick button:text-is("C")',lambda:scene(None,75))
    assert page.evaluate('draft.bonds.length')==0
    page.click('#drawBond')
    page.click('#orders button:nth-child(2)')
    draw(scene(0),lambda:scene(1))
    assert page.evaluate('draft.bonds')==[[0,1,2]]
    a,b=scene(0),scene(1)
    page.mouse.click(*[(x+y)/2 for x,y in zip(a,b)],button='right')
    assert page.evaluate('draft.bonds[0][2]')==1
    page.click('#undo')
    previous=page.evaluate(snapshot)
    draw(scene(1),lambda:scene(0))
    draw(scene(0),lambda:scene(0))
    assert page.evaluate(snapshot)==previous
    page.click('#undo')
    assert page.evaluate('draft.bonds.length')==0
    page.click('#redo')
    assert page.evaluate('draft.bonds')==[[0,1,2]]
    page.click('#undo')
    page.click('#orders button:nth-child(1)')
    draw(scene(0),lambda:scene(1))
    page.click('#drawBond')
    a,b=scene(0),scene(1)
    page.mouse.move(min(a[0],b[0])-32,min(a[1],b[1])-50)
    page.mouse.down()
    page.wait_for_timeout(350)
    page.mouse.move(max(a[0],b[0])+32,max(a[1],b[1])+50,steps=4)
    page.mouse.up()
    assert page.evaluate('picked')==[0,1]
    old=page.evaluate('draft.atoms')
    draw(a,lambda:[a[0]+22,a[1]+18])
    new=page.evaluate('draft.atoms')
    assert old!=new
    for k in (1,2,3):
        assert abs(new[1][k]-new[0][k]-old[1][k]+old[0][k])<1e-8
    page.click('#undo')
    assert old==page.evaluate('draft.atoms')
    page.click('#relax')
    page.wait_for_function("!window.refinementPreview")
    assert abs(page.evaluate('Math.hypot(...[1,2,3].map(k=>draft.atoms[0][k]-draft.atoms[1][k]))')-1.52)<.001
    page.click('#undo')
    assert old==page.evaluate('draft.atoms')
    draw('#quick button:text-is("O")',lambda:scene(1))
    page.click('#saturate')
    assert page.evaluate('formula()')=='C₂H₆O',page.evaluate('[formula(),draft,order]')
    saved=page.evaluate('JSON.stringify(draft)')
    page.reload()
    page.wait_for_selector('#build')
    assert saved==page.evaluate('JSON.stringify(draft)')
    page.click('#allElements summary')
    assert page.locator('#atomGrid button').count()==118
    page.fill('#findAtom','оганесон')
    draw('#atomGrid button:visible',lambda:scene(None,-160))
    assert page.evaluate('draft.atoms.at(-1)[0]')==118
    page.click('#undo')
    page.click('#allElements summary')
    page.select_option('#elem','118')
    draw('#attach',lambda:scene(None,-160))
    assert page.evaluate('draft.atoms.at(-1)[0]')==118
    mol = ('Sample\nOrbita 3D\n\n  2  1  0  0  0  0            999 V2000\n'
           '0 0 0 Si 0 0\n1.6 0 0 F 0 0\n  1  2  1\nM  END\n')
    page.set_input_files('#file',dict(name='sample.mol',mimeType='chemical/x-mdl-molfile',
                                      buffer=mol.encode()))
    page.wait_for_function('draft.atoms[0][0] === 14')
    draw('#quick button:text-is("H")',lambda:scene(0))
    assert page.evaluate('draft.bonds')==[[0,1,1],[0,2,1]]
    for width in (320,390):
        mobile=browser.new_page(viewport={'width':width,'height':844},has_touch=True,
                                device_scale_factor=2,reduced_motion='reduce')
        mobile.goto(base+'#build')
        mobile.wait_for_selector('#quick button')
        mobile.locator('#blank').click()
        mobile.locator('#elem').select_option('8')
        mobile.locator('#attach').focus()
        mobile.keyboard.press('Enter')
        mobile.wait_for_function('draft.atoms.length===1 && draft.atoms[0][0]===8 && positions.length===1')
        button=mobile.locator('#quick button:text-is("H")')
        button.evaluate("el=>el.scrollIntoView({block:'end'})")
        mobile.wait_for_function('!queued')
        box=button.bounding_box()
        point=mobile.evaluate("""()=>{
            const r=canvas.getBoundingClientRect()
            return {x:r.left+positions[0].x,y:r.top+positions[0].y}
        }""")
        session=mobile.context.new_cdp_session(mobile)
        for event,points in [('touchStart',[dict(x=box['x']+10,y=box['y']+10)]),
                             ('touchMove',[point]),('touchEnd',[])]:
            session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
        mobile.wait_for_function('draft.atoms.length===2',timeout=4000)
        assert mobile.evaluate('draft.bonds')==[[0,1,1]]
        assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth')
        mobile.close()
    assert not errors,errors
    browser.close()
    server.shutdown()
    print('Editor actions and responsive canvas OK')
