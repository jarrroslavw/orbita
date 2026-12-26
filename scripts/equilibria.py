"""Rebuild the offline index from a pinned USGS PHREEQC database directory."""
from pathlib import Path
from hashlib import sha1
import json
import math
import re
import sys

REV = 'ad051df9e511c5d3636386b4cf19fa0f8dd1903d'
FILES = {'phreeqc':'33f1d5a3c3cf7fccd00bdba300f9b280b696b20f',
         'minteq.v4':'17b0f3cd8d7c3fd50fdf5e802b4caddce70ce589',
         'llnl':'37725f06ce0e207c2af3190fcac47097d193648e'}
DEST = Path(__file__).resolve().parents[1]/'dist'/'equilibria.json'

def parse(lines):
    block, phase, row = '', '', None
    for i, line in enumerate(lines, 1):
        for part in line.partition('#')[0].split(';'):
            text = ' '.join(part.split())
            if not text:
                continue
            if text in ('SOLUTION_SPECIES','PHASES','SURFACE_MASTER_SPECIES',
                        'EXCHANGE_MASTER_SPECIES','GAS_BINARY_PARAMETERS','END'):
                block, phase, row = text, '', None
                continue
            if block not in ('SOLUTION_SPECIES','PHASES'):
                continue
            key, _, arg = text.partition(' ')
            if '=' in text:
                a,b = text.split('=',1)
                row = [i,phase,text,None,None]
                phase = ''
                if a.strip()!=b.strip() and (block!='PHASES' or row[1]):
                    yield row
            elif not arg and not key.startswith('-') and block=='PHASES':
                phase, row = text, None
            elif row:
                name = key.lower().lstrip('-')
                if name in ('log_k','logk'):
                    row[3] = float(arg)
                elif name.startswith('analyt'):
                    t = 298.15
                    terms = [1,t,1/t,math.log10(t),t**-2,t*t]
                    coeff = list(map(float,arg.split()))
                    assert 0 < len(coeff) <= 6
                    row[4] = round(math.fsum(c*x for c,x in zip(coeff,terms)),9)
                elif name.startswith(('add_log','no_check','mole_balance')):
                    row[3] = None
                    row = None

def build(folder):
    data = {}
    for name,digest in FILES.items():
        raw = (folder/(name+'.dat')).read_bytes().replace(b'\r\n',b'\n')
        assert sha1(b'blob %d\0'%len(raw)+raw).hexdigest()==digest, name
        rows = list(parse(raw.decode('latin1').splitlines()))
        data[name] = [r for r in rows if r[3] is not None]
        print(name,len(data[name]))
    DEST.write_text(json.dumps(dict(revision=REV,records=data),separators=(',',':'),allow_nan=False),encoding='utf8',newline='\n')

if __name__=='__main__':
    build(Path(sys.argv[1]))
