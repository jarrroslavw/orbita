"""Generate COD search index and selected ordered cells from local cod_full.parquet.
Run python scripts/cod_index.py FILE from the repository root (pyarrow and gemmi).
"""
import json, math, re, sys
from pathlib import Path
import gemmi
import pyarrow.parquet as pq

folder=Path('dist/cod')
folder.mkdir(exist_ok=True)
columns='file a b c alpha beta gamma sg sgNumber commonname chemname mineral formula year doi'.split()
groups={0,8,9,23}
def dump(name,v):
    (folder/(name+'.json')).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':'),allow_nan=False))
def model(r):
    try:
        block=gemmi.cif.read_string(r['cif_text']).sole_block()
        st=gemmi.make_small_structure_from_block(block)
        if not st.spacegroup or not st.sites or len(st.sites)>160:return
        if any(not s.element.atomic_number or abs(s.occ-1)>0.00001 or not math.isfinite(s.occ) for s in st.sites):return
        sites=st.get_all_unit_cell_sites()
        if not 1<=len(sites)<=160:return
        points=[]
        for s in sites:
            pos=[round(x%1,6)%1 for x in s.fract]
            if not all(math.isfinite(x) for x in pos):return
            points.append([s.element.atomic_number,*pos])
        if len(set(tuple(p[1:]) for p in points))!=len(points):return
        if not 0<st.cell.volume<1e7:return
        return [st.cell.parameters,points,r['doi'] or '']
    except (ValueError,RuntimeError,TypeError,IndexError):return

def build(read):
    cells={};seen=set();batch=[];shard=1;examples=[]
    for i in range(54):
        rows=read(i,i in groups)
        for j,r in enumerate(rows):
            cid=r['file']
            if cid in seen:raise ValueError(cid)
            seen.add(cid)
            formula=(r['formula'] or '').strip(' -').replace(' ','')
            mineral=r['mineral'] or ''
            label=mineral or r['commonname'] or r['chemname'] or ''
            cell=None
            if i in groups and (mineral or not re.search('C(?![a-z])',formula)):
                cell=model(r)
            item=[cid,formula,label[:130],r['sg'] or '',r['sgNumber'] or 0,r['year'] or 0,shard if cell else 0]
            if cell:
                cells[cid]=cell
                if mineral.lower() in ['halite','quartz','rutile','anatase','calcite','fluorite','magnetite','pyrite','corundum','gypsum','galena','spinel','diamond','graphite','perovskite','hematite','aragonite','sphalerite','wurtzite','olivine','zincite','cuprite','barite','dolomite','sylvite','tenorite','cassiterite','brucite','beryl','malachite'] and not any(x[2]==mineral for x in examples):
                    examples.append(item+[i*10000+j])
                if len(cells)==500:
                    dump('cells'+str(shard),cells);cells={};shard+=1
            batch.append(item)
        if i%6==5:
            dump('index'+str(i//6),batch);batch=[]
        print(i,len(seen),shard,len(cells),flush=True)
    if cells:dump('cells'+str(shard),cells)
    assert len(seen)==533486
    dump('examples',examples)
    print('total',len(seen),500*(shard-1)+len(cells),len(examples))
if __name__=='__main__':
    db=pq.ParquetFile(sys.argv[1])
    build(lambda i,cif:db.read_row_group(i,columns=columns+(['cif_text'] if cif else [])).to_pylist())
