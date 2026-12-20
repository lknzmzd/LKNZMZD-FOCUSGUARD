"""Build the extension, source archive and deployable static site with deterministic ZIPs."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from urllib.parse import urlsplit
import json, os, re, shutil

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
ext = root / 'extension'
site = dist / 'site'
manifest = json.loads((ext / 'manifest.json').read_text(encoding='utf-8'))
base = 'LKNZMZD-FocusGuard-' + manifest['version']
assert manifest['version'] == json.loads((root / 'package.json').read_text())['version']
assert not manifest.get('host_permissions') and not manifest.get('externally_connectable')
matches = manifest['content_scripts'][0]['matches']
origin = os.environ.get('FOCUSGUARD_ORIGIN', '').strip().rstrip('/')
if origin:
    url = urlsplit(origin)
    if (url.scheme != 'https' or not url.hostname or url.hostname != url.netloc or
        url.path or url.query or url.fragment or not re.fullmatch(r'(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}',url.hostname)):
        raise ValueError('FOCUSGUARD_ORIGIN must be an HTTPS host, without path, port or wildcard.')
    if origin+'/*' not in matches:
        matches.append(origin+'/*')
assert all(p.startswith('https://') and '*' not in p[:-1] for p in matches)
for entry in [manifest['background']['service_worker'], manifest['options_page'],
              manifest['action']['default_popup'], *manifest['icons'].values(), 'website.js', 'blocked.html']:
    assert (ext / entry).is_file(), entry
source = ['.gitignore', 'extension', 'tests', 'tools', 'website', 'package.json',
          'package-lock.json', 'README.md', 'PRIVACY.md', 'CLOUDFLARE.md', 'wrangler.jsonc']
if (root/'.github').exists():
    source.append('.github')
def pack(kind,basepath,paths):
    dest = dist / (base+'-'+kind+'.zip')
    with ZipFile(dest,'w') as archive:
        for location in paths:
            assert location.exists(), location
            for item in sorted(location.rglob('*')) if location.is_dir() else [location]:
                if not item.is_file() or item.name == '.DS_Store' or '__pycache__' in item.parts: continue
                name = item.relative_to(basepath).as_posix()
                data = item.read_bytes()
                if kind=='Chrome' and name=='manifest.json':
                    data=(json.dumps(manifest,indent=2)+'\n').encode()
                info=ZipInfo(name,(2026,12,20,0,0,0))
                info.external_attr=0o100644<<16
                archive.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)
    with ZipFile(dest) as check: assert not check.testzip()
    print(dest.name, dest.stat().st_size)
    return dest
chrome=pack('Chrome',ext,[ext])
shutil.copyfile(chrome,site/'downloads'/chrome.name)
pack('Cloudflare',site,[site])
pack('Source',root,[root / name for name in source])
