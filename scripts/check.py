"""Check static app and compact PubChem data offline, without dumping compounds."""
import json
import math
from pathlib import Path
import subprocess
import re

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'


def require(test, message):
    if not test:
        raise ValueError(message)


def validate(folder=DIST):
    seen = set()
    total3 = 0
    for filename in ('pack.json', 'extended.json'):
        rows = json.loads((folder / filename).read_bytes())
        require(rows, f'{filename} is empty')
        for p in rows:
            cid = p['CID']
            require(type(cid) is int and cid > 0 and cid not in seen, f'Invalid or duplicate CID {cid}')
            seen.add(cid)
            atoms = p['atoms']
            require(atoms and p['dim'] in (2, 3), f'Geometry {cid}')
            require(p['MolecularFormula'] and 0 < float(p['MolecularWeight']) < math.inf, f'Metadata {cid}')
            for atom in atoms:
                require(len(atom) == 5 and all(map(math.isfinite, atom)), f'Coordinates {cid}')
                require(1 <= atom[0] <= 118 and (p['dim'] == 3 or atom[3] == 0), f'Atom {cid}')
            require(sum(a[4] for a in atoms) == p['Charge'], f'Charge {cid}')
            for a,b,order in p['bonds']:
                require(0 <= a < len(atoms) and 0 <= b < len(atoms) and a != b, f'Bond {cid}')
            total3 += p['dim'] == 3
        print(filename, len(rows))
    print(f'PubChem {len(seen)} | 3D {total3} | 2D {len(seen)-total3}')
    return seen


if __name__ == '__main__':
    from equilibria import FILES, REV
    bank=json.loads((DIST/'equilibria.json').read_bytes())
    require(bank['revision']==REV and bank['records'].keys()==FILES.keys(),'Bank revision')
    for name,count in zip(FILES,(261,1814,2425)):
        rows=bank['records'][name]
        require(len(set(row[0] for row in rows))==len(rows)==count,name)
        for line,phase,eq,k,analytic in rows:
            require(line>0 and eq.count('=')==1 and math.isfinite(k) and
                    (analytic is None or math.isfinite(analytic)),(name,line))
    calcite=next(row for row in bank['records']['phreeqc'] if row[1]=='Calcite')
    require(calcite[3]==-8.45 and abs(calcite[4]+8.447933552)<1e-8,'Calcite polynomial')
    curves=json.loads((DIST/'temperature.json').read_bytes())
    require(curves['revision']==REV and len(curves['curves'])==1631,'Temperature data')
    t=298.15
    for name,rows in bank['records'].items():
        for line,phase,eq,k,analytic in rows:
            if analytic is None:
                continue
            a=curves['curves'][f'{name}:{line}']
            calculated=math.fsum(c*x for c,x in zip(a,[1,t,1/t,math.log10(t),t**-2,t*t]))
            require(abs(calculated-analytic)<1e-8,(name,line))
    print('Equilibrium data OK')
    from assets import update
    update(check=True)
    validate()
    for name in ('elements','ligands','crystals'):
        rows = json.loads((DIST / (name+'.json')).read_bytes())
        require(len(rows) == 118 if name=='elements' else bool(rows), name)
        print(name, len(rows))
    for html in DIST.glob('*.html'):
        for link in re.findall(r'(?:src|href)="([^"#?]+)',html.read_text()):
            if ':' not in link and link != './':
                require((DIST/link).is_file(), f'{html.name} missing {link}')
    for js in DIST.glob('*.js'):
        subprocess.run(['node','--input-type=module','--check'],input=js.read_bytes(),check=True)
    # The row number is used to verify a remote CIF against its COD identifier.
    cod = DIST/'cod'
    cells = {}
    for path in sorted(cod.glob('cells*.json')):
        shard = int(path.stem[5:])
        for key, (params, sites, _) in json.loads(path.read_bytes()).items():
            require(len(params)==6 and all(math.isfinite(n) and n>0 for n in params),key)
            require(0<len(sites)<=160,key)
            for z,x,y,w in sites:
                require(1<=z<=118 and all(0<=n<1 for n in (x,y,w)),key)
            require(int(key) not in cells, key)
            cells[int(key)]=shard
    registry = subprocess.check_output(['node','-e',
        (DIST/'objects.js').read_text(encoding='utf-8')+';console.log(JSON.stringify(chemistry.rows))'])
    linked = {row[0]:row for row in json.loads(registry)}
    entries=set()
    count = len(cells)
    for i in range(9):
        rows=json.loads((cod/f'index{i}.json').read_bytes())
        require(len(rows)==(60000 if i<8 else 53486),i)
        for cid,formula,name,sg,number,year,shard in rows:
            if cid in linked:
                require([cid,formula,name,sg,number,year,shard]==linked.pop(cid), f'Linked COD {cid}')
            require(cid not in entries and 1000000<=cid<=9999999,cid)
            entries.add(cid)
            require(cells.pop(cid,0)==shard,cid)
    require(not linked, 'Missing linked COD rows')
    require(not cells and count==11960,'COD cells')
    print('COD records',len(entries),'local cells',count)
    subprocess.run(['node',str(ROOT/'tests/spatial.js')],check=True)
    subprocess.run(['node',str(ROOT/'tests/local-shapes.js')],check=True)
    subprocess.run(['node',str(ROOT/'tests/fit.js')],check=True)
    subprocess.run(['node',str(ROOT/'tests/optimize.js')],check=True)
    subprocess.run(['node',str(ROOT/'tests/force-fields.mjs')],check=True)
    subprocess.run(['node',str(ROOT/'tests/pose.mjs')],check=True)
    subprocess.run(['node',str(ROOT/'tests/chemical.js')],check=True)
    subprocess.run(['node',str(ROOT/'tests/systems.js')],check=True)
    print('Offline checks OK')
