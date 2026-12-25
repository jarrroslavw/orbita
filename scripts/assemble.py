"""Build the offline catalogue after catalog.py. Prefer 3D without inventing z."""
import json,math
import pathlib
from catalog import cache,original,ids
props={}
models={}
for i in range(0,len(ids),100):
 def read(kind):
  p=cache/f'{i}-{kind}'
  return json.loads(p.read_bytes()) if p.is_file() else {}
 for p in read('p').get('PropertyTable',{}).get('Properties',[]):
  props[p['CID']]=p
 for kind in ['3','2']:
  for c in read(kind).get('PC_Compounds',[]):
   cid=c['id']['id']['cid']
   if cid in models or not c.get('coords'):continue
   at=c['atoms'];b=c.get('bonds',{})
   coord=c['coords'][0];v=coord['conformers'][0]
   ix={k:j for j,k in enumerate(at['aid'])}
   pos={k:j for j,k in enumerate(coord['aid'])}
   charge={e['aid']:e['value'] for e in at.get('charge',[])}
   if not ix or ix.keys()!=pos.keys() or not all(0<n<=118 for n in at['element']):continue
   atoms=[[at['element'][i],v['x'][pos[k]],v['y'][pos[k]],v['z'][pos[k]] if 'z' in v else 0,charge.get(k,0)] for k,i in ix.items()]
   bonds=[[ix[a],ix[d],o] for a,d,o in zip(b.get('aid1',[]),b.get('aid2',[]),b.get('order',[]))]
   if not all(math.isfinite(x) for a in atoms for x in a):continue
   models[cid]=dict(dim=3 if 'z' in v else 2,atoms=atoms,bonds=bonds)
out={p['CID']:dict(p,**props.get(p['CID'],{})) for p in original}
for cid,p in props.items():
 if cid not in models or not p.get('MolecularFormula') or not p.get('MolecularWeight'):continue
 m=models[cid]
 if sum(a[4] for a in m['atoms'])!=p.get('Charge'):continue
 if cid not in out or m['dim']>=out[cid]['dim']:out[cid]={**p,**m}
for p in out.values():
 p.setdefault('Title',p.get('IUPACName') or 'CID '+str(p['CID']))
def dump(name,seq):
 tmp=pathlib.Path(name+'.tmp')
 tmp.write_text(json.dumps(list(seq),ensure_ascii=False,separators=(',',':'),allow_nan=False))
 tmp.replace(name)
print(len(out),sum(p['dim']==3 for p in out.values()),len(props),len(models))
if len(out)<6000:raise RuntimeError('Incomplete PubChem download')
dump('pack.json',[out[p['CID']] for p in original])
dump('extended.json',list(out.values())[len(original):])
