"""Package Whisker Bakery into a clean ZIP ready for itch.io / CrazyGames HTML5 upload."""
import os
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DIST_DIR = os.path.join(ROOT, 'dist')
ZIP_PATH = os.path.join(DIST_DIR, 'whisker-bakery-itch.zip')

INCLUDE_FILES = [
    'index.html',
    'styles.css',
    'manifest.webmanifest',
    'sw.js',
    'assets/icon.svg',
]
INCLUDE_DIRS = ['src']


def build_zip():
    os.makedirs(DIST_DIR, exist_ok=True)
    added = []
    with zipfile.ZipFile(ZIP_PATH, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for rel in INCLUDE_FILES:
            full = os.path.join(ROOT, rel)
            zf.write(full, arcname=rel)
            added.append(rel)

        for folder in INCLUDE_DIRS:
            base = os.path.join(ROOT, folder)
            for dirpath, _, filenames in os.walk(base):
                for fname in sorted(filenames):
                    if fname.endswith('.js'):
                        full = os.path.join(dirpath, fname)
                        arc = os.path.relpath(full, ROOT).replace('\\', '/')
                        zf.write(full, arcname=arc)
                        added.append(arc)

    size_kb = os.path.getsize(ZIP_PATH) / 1024
    print(f'Created {ZIP_PATH} ({size_kb:.1f} KB, {len(added)} files):')
    for f in added:
        print(f'  - {f}')


if __name__ == '__main__':
    build_zip()
