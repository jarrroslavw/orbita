"""Version browser assets by content, including dependencies loaded after startup."""
from hashlib import sha256
from pathlib import Path
import re

DIST = Path(__file__).resolve().parents[1] / 'dist'
PARENTS = ('pose-worker.js', 'force-worker.js', 'opt-worker.js', 'optimization-ui.js', 'practice.js', 'gpu.js', 'app.js', 'cod.js', 'compare.js', 'geometry.html', 'atlas.js', 'aq-worker.js', 'vessel.js', 'system-worker.js', 'system-ui.js', 'virtual-ui.js', 'engine.html', 'index.html')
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
        if name == 'engine.html':
            # Keep one canonical header. Avoid a circular digest for the lab link.
            home = (DIST/'index.html').read_text(encoding='utf-8')
            header = re.search('<header id="top">.*?</header>',home).group()
            header = header.replace('href="#','href="./#')
            header = re.sub('<a id="learn" [^>]+>', '<a id="learn" class="current" href="#home">',header)
            original = source
            source = re.sub('<header.*?</header>',lambda _: header,source)
        else:
            original = source
        result = REF.sub(replace, source)
        if result != original:
            if check:
                raise ValueError(f'Outdated browser asset URL in {name}. Run python scripts/assets.py')
            file.write_text(result, encoding='utf-8', newline='\n')

if __name__ == '__main__':
    update()
