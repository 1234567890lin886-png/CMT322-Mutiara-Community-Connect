"""Build a portable, offline demo archive using an explicit file list."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys

root = Path(__file__).resolve().parent.parent
dest = Path(sys.argv[1]) if len(sys.argv)>1 else root.parent / 'Mutiara-Part-B-Enhanced-local.zip'
paths = [
    'package.json', 'package-lock.json', 'README.md', '.gitignore', 'START.command', 'START.cmd', 'DEMO.command', 'DEMO.cmd',
    'scripts/package-local.py', 'drizzle/meta/_journal.json',
    'node_modules/jsqr/dist/jsQR.js', 'node_modules/jsqr/LICENSE', 'node_modules/jsqr/package.json',
    'node_modules/qrcode-generator/qrcode.js', 'node_modules/qrcode-generator/package.json'
]
for folder, extensions in {
    'server': ('.sql','.js'), 'public':('.js','.html','.css','.svg','.jpg'),
    'drizzle':('.sql',), 'scripts':('.mjs',), 'tests':('.test.mjs',)
}.items():
    for item in sorted((root / folder).iterdir()):
        if not item.name.startswith('.') and item.name.endswith(extensions):
            paths.append(str(item.relative_to(root)))
paths.append('public/credits.txt')
prefix = 'Mutiara-Part-B-Enhanced/'
for name in paths:
    item=root/name
    if not item.is_file() or item.resolve() != item:
        raise ValueError('Missing file or symbolic link: '+name)
with ZipFile(dest,'x',compression=ZIP_DEFLATED) as z:
    for name in paths:
        z.write(root/name,prefix+name)
with ZipFile(dest) as z:
    assert z.testzip() is None
    print(dest, len(z.namelist()), 'verified files')
