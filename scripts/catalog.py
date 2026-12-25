"""Run from dist. Fetch PubChem PUG REST records, preserving original CIDs."""
import json,subprocess,time,concurrent.futures,pathlib,threading
cache=pathlib.Path('../responses')
cache.mkdir(exist_ok=True)
original=json.load(open('pack.json'))
ids=list(dict.fromkeys([p['CID'] for p in original]+list(range(1,6601))))
fields='Title,MolecularFormula,MolecularWeight,IUPACName,Charge,ConnectivitySMILES,ExactMass,TPSA,XLogP,HBondDonorCount,HBondAcceptorCount,InChIKey,RotatableBondCount'
lock=threading.Lock()
def get(item):
 i,kind=item
 path=cache/f'{i}-{kind}'
 if path.exists():return
 url='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/'+','.join(map(str,ids[i:i+100]))+{'3':'/JSON?record_type=3d','2':'/JSON','p':'/property/'+fields+'/JSON'}[kind]
 for trial in range(3):
  with lock:time.sleep(.32)
  r=subprocess.run(['curl','-fsS','--max-time','55',url],capture_output=True)
  if not r.returncode:
   try:
    obj=json.loads(r.stdout)
    if 'PC_Compounds' in obj or 'PropertyTable' in obj:
     path.write_bytes(r.stdout);return
   except ValueError:pass
  time.sleep(2**trial)
 raise RuntimeError(f'PubChem batch {i} {kind} unavailable')
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(get,[(i,k) for i in range(0,len(ids),100) for k in 'p32']))
