"""Rebuild in isolation. Only --apply replaces the data shipped with the app."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from check import DIST, ROOT, validate, require

parser = argparse.ArgumentParser()
parser.add_argument('--apply', action='store_true', help='Install validated catalogue')
parser.add_argument('--offline', type=Path, help='Use a previously captured set of response files')
args = parser.parse_args()
cache = ROOT / '.cache'
cache.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=cache) as work:
    work = Path(work)
    stage = work / 'stage'
    stage.mkdir()
    shutil.copyfile(DIST/'pack.json', stage/'pack.json')
    if args.offline:
        shutil.copytree(args.offline,work/'responses')
    else:
        subprocess.run([sys.executable, ROOT/'scripts/catalog.py'],cwd=stage,check=True)
    subprocess.run([sys.executable, ROOT/'scripts/assemble.py'],cwd=stage,check=True)
    old = validate()
    new = validate(stage)
    require(old <= new, f'Lost {len(old-new)} compounds, catalogue unchanged')
    print('Added',len(new-old))
    if args.apply:
        for name in ['extended.json','pack.json']:
            (stage/name).replace(DIST/name)
        print('Updated dist. Review git status before committing.')
    else:
        print('Preview only. dist unchanged.')
