#!/usr/bin/env python3
"""Verify the current catalog's installer checksums and embedded canonical EULA."""
import hashlib
import re
import struct
import sys
import xml.etree.ElementTree as ET
import zlib
from pathlib import Path
from html import unescape

ROOT = Path(__file__).resolve().parents[1]


def agreement_from_pkg(package):
    with package.open('rb') as stream:
        magic, header_size, _, compressed_size, _, _ = struct.unpack('>4sHHQQI', stream.read(28))
        if magic != b'xar!':
            raise ValueError(f'{package.name}: invalid installer archive')
        stream.seek(header_size)
        toc = ET.fromstring(zlib.decompress(stream.read(compressed_size)))
        resources = next(node for node in toc.findall('./toc/file') if node.findtext('name') == 'Resources')
        license_file = next(node for node in resources.findall('file') if node.findtext('name') == 'license.txt')
        data = license_file.find('data')
        stream.seek(header_size + compressed_size + int(data.findtext('offset')))
        content = stream.read(int(data.findtext('length')))
        if 'gzip' in data.find('encoding').get('style'):
            content = zlib.decompress(content, 47)
        return content


def verify(package, canonical, expected_sha=None):
    if expected_sha is not None and hashlib.sha256(package.read_bytes()).hexdigest() != expected_sha:
        raise ValueError(f'{package.name}: installer checksum mismatch')
    if agreement_from_pkg(package) != canonical:
        raise ValueError(f'{package.name}: embedded agreement does not match canonical text')
    print(f'PASS {package.name}')


def main():
    canonical = (ROOT / 'license-agreement.txt').read_bytes()
    website = unescape(re.sub(r'<[^>]*>', '', (ROOT / 'license-agreement.html').read_text()))
    for line in canonical.decode().splitlines()[4:]:
        if line and not re.match(r'^\d+\. [A-Z -]+$', line) and line not in website:
            raise ValueError(f'Website license agreement differs from canonical text: {line}')
    if len(sys.argv) > 1:
        for argument in sys.argv[1:]:
            verify(Path(argument), canonical)
        return
    entries = (ROOT / 'downloads/SHA256SUMS.txt').read_text().splitlines()
    if len(entries) != 8:
        raise ValueError('Current installer manifest must cover all eight released products')
    for line in entries:
        digest, name = line.split(maxsplit=1)
        verify(ROOT / 'downloads' / name, canonical, digest)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, StopIteration, ET.ParseError, struct.error) as exc:
        sys.exit(f'FAIL: {exc}')
