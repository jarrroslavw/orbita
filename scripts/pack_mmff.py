"""Build the on-demand browser engine from extracted openchemlib@9.26.0.
Use esbuild@0.28.2 on PATH. Keep the debug build's stable MMFF term properties.
"""
import json, subprocess, sys
from hashlib import sha256
from pathlib import Path
src=Path(sys.argv[1])
dist=Path(__file__).resolve().parents[1]/'dist'
for path,digest in {
    'dist/openchemlib.debug.js':'1d344130d8811701c8beec3e966c50e21c63afb56843547793eba6435c49ec58',
    'dist/resources.json':'d2741130d5a5546aeebebc43eb3dac937881b04755fefe5925e4b228a56bee14',
    'LICENSE':'38dc3aed3def8cc4dd15ac879daa4af9b0d71af86fef82611ca1752497c6f464',
}.items():
    if sha256((src/path).read_bytes()).hexdigest()!=digest:
        raise ValueError('Unexpected openchemlib distribution')
raw=json.loads((src/'dist/resources.json').read_text())
data={k:v for k,v in raw.items() if '/mmff94/' in k and '/94s/' not in k}
license_text=(src/'LICENSE').read_text().strip()
module=subprocess.check_output(['esbuild',str(src/'dist/openchemlib.debug.js'),'--minify','--format=esm','--charset=ascii']).decode()
(dist/'ocl926.js').write_text('/* openchemlib 9.26.0 · https://github.com/cheminfo/openchemlib-js\n'+license_text+'\n*/\n'+module)
(dist/'mmff926.js').write_text('export default '+json.dumps(data,separators=(',',':'))+'\n')
