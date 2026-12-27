"""Check every available 3D catalogue centre and independently verify angles by the cosine rule."""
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
    url=f'http://127.0.0.1:{server.server_port}/'
    page.goto(url+'#db?cid=702')
    page.wait_for_selector('#source:has-text("702")')
    if not page.locator('#moleculeFocus').evaluate('e=>e.open'): page.click('#moleculeFocus summary')
    page.locator('#moleculeFocus select').first.select_option('1')
    page.click('#moleculeFocus .hint a')
    f=page.frame_locator('#geometry')
    expect(f.locator('#sitePick')).to_have_value('1')
    print(page.url,flush=True)
    counts=page.evaluate('''async ()=>{
     let n=0,m=0,pairs=0,degenerate=0
     const rows=await orbitaStructures.records()
     for(const {p,id} of rows){
      let found=false
      for(let k=0;k<p.atoms.length;k++){
       const s=orbitaStructures.inspect(p,k)
       if(!s.fits)continue
       found=true;m++
       const l=s.links.length
       if(s.pairs.length!==l*(l-1)/2||!s.fits.every(f=>Number.isFinite(f.rms)&&f.aligned.every(v=>Math.abs(Math.hypot(...v)-1)<1e-7)))throw Error(id+' '+k)
       if(l>=3&&!s.faces.length)degenerate++
       for(const {i,j,actual} of s.pairs){
        const a=p.atoms[s.links[i].i],b=p.atoms[s.links[j].i],d=Math.hypot(...[1,2,3].map(q=>a[q]-b[q]))
        const x=s.lengths[i],y=s.lengths[j]
        if(!(Math.abs(x*x+y*y-2*x*y*Math.cos(actual*Math.PI/180)-d*d)<1e-7))throw Error(id+' '+k)
        pairs++
       }
      }
      if(found)n++
     }
     return {rows:rows.length,n,m,pairs,degenerate}
    }''')
    print(counts,flush=True)
    assert counts['n']>=5159 and counts['m']>=89751 and counts['degenerate']==0
    assert not errors
    browser.close()
    server.shutdown()
