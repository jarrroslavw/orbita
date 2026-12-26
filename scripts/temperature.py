"""Temperature metadata keyed by pinned bank file and equation line."""
from equilibria import FILES, DEST, REV
from hashlib import sha1
from pathlib import Path
import math
import json
import sys

def build(folder):
    data = json.loads(DEST.read_bytes())
    curves = {}
    for file,digest in FILES.items():
        raw = (folder/(file+'.dat')).read_bytes().replace(b'\r\n',b'\n')
        assert sha1(b'blob %d\0'%len(raw)+raw).hexdigest()==digest
        lines = raw.decode('latin1').splitlines()
        for line,phase,eq,k,analytic in data['records'][file]:
            key = f'{file}:{line}'
            if analytic is None:
                continue
            for source in lines[line:line+18]:
                fields = source.partition('#')[0].strip().split()
                if fields and fields[0].lower().lstrip('-').startswith('analyt'):
                    t = 298.15
                    values = list(map(float,fields[1:]))
                    check = math.fsum(a*b for a,b in zip(values,[1,t,1/t,math.log10(t),t**-2,t*t]))
                    assert abs(check-analytic)<1e-8
                    curves[key]=values
                    break
            assert key in curves,key
    result = dict(revision=REV,curves=curves)
    DEST.with_name('temperature.json').write_text(json.dumps(result,separators=(',',':'),allow_nan=False),encoding='utf8')
    print(len(curves),'temperature functions')

if __name__=='__main__':
    build(Path(sys.argv[1]))
