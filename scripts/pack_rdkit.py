"""Package the RDKit browser module for the static JS-only publication allowlist.
Run python scripts/pack_rdkit.py <extracted rdkit-wasm@0.2.0 directory>.
"""
from pathlib import Path
from hashlib import sha256
from base64 import b64encode
import gzip,sys

src=Path(sys.argv[1])
dest=Path(__file__).resolve().parents[1]/'dist'
glue=(src/'dist/rdkit-wasm.mjs').read_bytes()
wasm=(src/'dist/rdkit-wasm.wasm').read_bytes()
if sha256(wasm).hexdigest()!='8b72ba5b3a3ba9f5bf3f171b965cdbf37abbf2ee4fad14052e7db2c616e1b020' or sha256(glue).hexdigest()!='92ecc9bb00bb093d6a691a9c80ecc0962d19320be51519e51ec46a6c62757406':
    raise ValueError('Unexpected rdkit-wasm distribution')
license_text='\n'.join((src/name).read_text() for name in ('LICENSE','THIRD_PARTY_LICENSES.md'))
encoded=b64encode(gzip.compress(wasm,mtime=0)).decode()
output='/* rdkit-wasm@0.2.0 https://www.npmjs.com/package/rdkit-wasm\n'+license_text+'\n*/\n'
output+=glue.decode()+'\nexport const compressed="'+encoded+'"\n'
(dest/'rdkit-v020.js').write_text(output,encoding='utf8',newline='\n')
