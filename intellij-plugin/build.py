#!/usr/bin/env python3
"""Build an installable plugin against a locally installed IntelliJ (no downloads)."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--ide', type=Path, default=None, help='IntelliJ .app or installation directory')
args = parser.parse_args()
candidates = [args.ide, Path.home() / 'Applications/IntelliJ IDEA.app',
              Path('/Applications/IntelliJ IDEA.app')]
ide = next((p for p in candidates if p is not None and p.exists()), None)
if ide is None:
    parser.error('Pass --ide /path/to/IntelliJ')
if (ide / 'Contents').is_dir():
    ide = ide / 'Contents'
metadata = next((p for p in [ide / 'Resources/product-info.json', ide / 'product-info.json'] if p.exists()), None)
if metadata is None:
    parser.error('Cannot find the IntelliJ product-info.json')
product = json.loads(metadata.read_text())
if not product['buildNumber'].startswith('253.'):
    parser.error('This plugin targets IntelliJ 2025.3 (build 253). Update its compatibility range before targeting another version.')
java_home = next((p for p in [ide / 'jbr/Contents/Home', ide / 'jbr'] if (p / 'bin/javac').exists()), None)
if java_home is None:
    parser.error('The selected IDE must include javac in its JetBrains Runtime')
classes = ROOT / 'build/classes'
if classes.exists():
    shutil.rmtree(classes)
classes.mkdir(parents=True)
sources = sorted((ROOT / 'src/main/java').rglob('*.java'))
subprocess.run([str(java_home / 'bin/javac'), '--release', '21', '-encoding', 'UTF-8',
                '-classpath', str(ide / 'lib/*'), '-d', str(classes), *map(str, sources)], check=True)
shutil.copytree(ROOT / 'src/main/resources', classes, dirs_exist_ok=True)
jar_path = ROOT / 'build/simmer-intellij.jar'
with zipfile.ZipFile(jar_path, 'w', zipfile.ZIP_DEFLATED) as jar:
    for source in sorted(classes.rglob('*')):
        if source.is_file():
            jar.write(source, source.relative_to(classes).as_posix())
dist = ROOT / 'dist'
dist.mkdir(exist_ok=True)
archive = dist / 'simmer-intellij-0.2.0.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as package:
    package.write(jar_path, 'simmer-intellij/lib/simmer-intellij.jar')
print(f'Built for {product["name"]} {product["version"]} ({product["buildNumber"]})')
print(archive)
