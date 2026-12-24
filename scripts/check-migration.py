"""Compare build output with an unchanged baseline; report inherited link errors."""
import sys
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

class Document(HTMLParser):
    def __init__(self, text):
        super().__init__(); self.links=[]; self.feed(text)
    def handle_starttag(self, tag, attrs):
        self.links.extend(v for k,v in attrs if k in ('href','src') and v)

def audit(root):
    broken=set()
    for page in root.rglob('*.html'):
        for link in Document(page.read_text()).links:
            url=urlsplit(link)
            if url.scheme or url.netloc or not url.path: continue
            dest=(root/unquote(url.path).lstrip('/')) if url.path.startswith('/') else page.parent/unquote(url.path)
            if not dest.exists(): broken.add((str(page.relative_to(root)),link))
    return broken

baseline, migrated=map(Path, sys.argv[1:])
old={str(p.relative_to(baseline)) for p in baseline.rglob('*.html')}
new={str(p.relative_to(migrated)) for p in migrated.rglob('*.html')}
missing=old-new
changed_assets=[str(p.relative_to(baseline)) for folder in ('img','docs','js','css') for p in (baseline/folder).rglob('*') if p.is_file() and (not (migrated/p.relative_to(baseline)).is_file() or p.read_bytes()!=(migrated/p.relative_to(baseline)).read_bytes())]
inherited=audit(baseline); current=audit(migrated); introduced=current-inherited
print(f'HTML pages: {len(old)} baseline, {len(new)} migrated')
print('Missing pages:', sorted(missing)); print('Changed/missing legacy assets:',changed_assets)
print('Inherited broken links:',sorted(inherited)); print('New broken links:',sorted(introduced))
assert not missing and not changed_assets and not introduced
