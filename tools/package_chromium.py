"""Build and check the unpacked extension, then archive only its runtime files."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
EXTENSION = ROOT / 'dist' / 'chromium'
FILES = (
    'LICENSE', 'Panora.svg', 'bridge.js', 'core.js', 'manifest.json',
    'options.css', 'options.html', 'options.js', 'popup.css', 'popup.html', 'popup.js',
    'icons/16.png', 'icons/32.png', 'icons/48.png', 'icons/128.png',
)


def main():
    subprocess.run(['node','tools/build.mjs'], cwd=ROOT, check=True)
    manifest = json.loads((EXTENSION / 'manifest.json').read_text(encoding='utf8'))
    scripts = manifest['content_scripts']
    if (manifest['manifest_version'] != 3 or manifest['permissions'] != ['storage'] or
            manifest.get('host_permissions') or manifest.get('optional_host_permissions') or
            len(scripts) != 1 or scripts[0]['run_at'] != 'document_start' or
            scripts[0]['js'] != ['bridge.js','core.js']):
        raise ValueError('Review extension permissions and injection settings before packaging')
    for path in (EXTENSION/f for f in FILES if f.endswith('.js')):
        subprocess.run(['node','--check',str(path)], check=True)
    name = re.sub(r'[^a-zA-Z0-9.]+', '-', manifest['version_name'])
    target = ROOT/'dist'/f'Panora-Chromium-{name}.zip'
    contents = {f:(EXTENSION/f).read_bytes() for f in FILES}
    if not all(contents.values()):
        raise ValueError('Empty extension file')
    with ZipFile(target, 'w') as archive:
        for filename, data in contents.items():
            entry = ZipInfo(filename)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(target) as archive:
        if archive.testzip() or archive.namelist() != list(FILES) or any(
                archive.read(f) != data for f,data in contents.items()):
            raise ValueError('Archive verification failed')
    print(target)
    print('SHA256', hashlib.sha256(target.read_bytes()).hexdigest())


if __name__ == '__main__':
    main()
