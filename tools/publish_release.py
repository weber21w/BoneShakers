"""Publish the staged, verified BoneShakers UZE using UzeNet catalog methods.

Run on the maintenance server with manifest.json and BONESHKR.UZE beside this
script. --check performs read-only catalog and payload validation.
"""
from pathlib import Path
import hashlib
import json
import os
import sys

release = Path(__file__).resolve().parent
sys.path.insert(0, '/opt/uzenet/uzenet-api')
from account_store import AccountStore
from app import UzeNetApplication

manifest = json.loads((release / 'manifest.json').read_text())
blob = (release / manifest['file_name']).read_bytes()
digest = hashlib.sha256(blob).hexdigest()
assert digest == manifest['sha256'] and len(blob) == manifest['file_size']
UzeNetApplication._validate_uze_blob(blob)
assert UzeNetApplication._validate_uzenet_release_identity(
    blob, manifest['room_rom_id'], manifest['build'])
store = AccountStore.__new__(AccountStore)
store.database_path = '/var/lib/uzenet/accounts.db'
old = store.get_official_rom_by_room_id(manifest['room_rom_id'], include_unpublished=True)
if old:
    assert old['sha256'] == digest and old['published'], 'Catalog identity already exists with different contents'
    print(json.dumps({'unchanged': True, 'id': old['id'], 'sha256': digest}))
    raise SystemExit(0)
with store.connect() as db:
    actor = db.execute(
        "SELECT u.id FROM users u JOIN account_founders f ON f.user_id=u.id "
        "WHERE u.display_name=?", ('D3thAdd3r',)).fetchone()
    assert actor
if '--check' in sys.argv:
    print(json.dumps({'validated': True, 'room_rom_id': manifest['room_rom_id'],
                      'build': manifest['build'], 'sha256': digest}))
    raise SystemExit(0)
backup = release / 'catalog-before.json'
assert not backup.exists()
os.umask(0o077)
with store.connect() as db:
    db.execute('BEGIN')
    snapshot = {name: [dict(row) for row in db.execute('SELECT * FROM ' + name)]
                for name in ('official_roms', 'official_rom_releases')}
with backup.open('x') as output:
    json.dump(snapshot, output, indent=2)
    output.write('\n')
backup.chmod(0o600)
directory = Path('/var/lib/uzenet/roms')
target = directory / ('boneshakers-' + digest + '.uze')
with target.open('xb') as output:
    output.write(blob)
target.chmod(0o640)
owner = directory.stat()
os.chown(target, owner.st_uid, owner.st_gid)
try:
    result = store.create_official_rom(
        actor[0], manifest['room_rom_id'], manifest['build'], manifest['title'],
        manifest['version'], manifest['description'], manifest['release_notes'],
        manifest['file_name'], target.name, len(blob), digest, 'local-deploy')
except BaseException:
    target.unlink()
    raise
(release / 'published-rom.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'id': result['id'], 'sha256': digest, 'published': result['published']}))
