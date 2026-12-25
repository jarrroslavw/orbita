"""Version browser assets by content, including dependencies loaded after startup."""
from hashlib import sha256
from pathlib import Path
import re

DIST = Path(__file__).resolve().parents[1] / 'dist'
PARENTS = ('practice.js', 'gpu.js', 'app.js', 'cod.js', 'compare.js', 'atlas.js', 'aq-worker.js', 'vessel.js', 'engine.html', 'index.html')
REF = re.compile(r'''(?P<quote>['"])(?P<path>(?:\./)?[\w-]+\.(?:css|js|html))(?:\?v=[\da-f]+)?(?P=quote)''')

def update(check=False):
    def replace(m):
        path = m['path']
        digest = sha256((DIST / path).read_bytes()).hexdigest()[:12]
        quote = m['quote']
        return f'{quote}{path}?v={digest}{quote}'

    for name in PARENTS:
        file = DIST / name
        source = file.read_text(encoding='utf-8')
        result = REF.sub(replace, source)
        if result != source:
            if check:
                raise ValueError(f'Outdated browser asset URL in {name}. Run python scripts/assets.py')
            file.write_text(result, encoding='utf-8', newline='\n')

if __name__ == '__main__':
    update()
