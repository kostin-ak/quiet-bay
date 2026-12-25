"""Static Studio bootstrap for the developer-supplied content packs only.

The official manifest and sources live in the repository. User shelves have
no path into this bootstrap. Downloaded code panels are always frame content.
"""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from . import blockpack, collection, programs


def prepare(root, write):
    shipped = []
    scripts, styles = [], []
    for declaration in programs.studio_packs():
        name = declaration['file']
        if Path(name).name != name or not name.endswith('.baypack'):
            raise ValueError('Неверное имя штатного пакета')
        # A distribution may omit a world. A present but modified bundle
        # must still pass every integrity check before its tools can run.
        if not (root / 'blocks/packs' / name).is_file():
            continue
        archive = blockpack.runtime_file(root, 'blocks/packs/' + name, collection.MAX_PACK)
        package = collection.unpack(archive)
        if package['id'] != declaration['id']:
            raise ValueError('Открыт другой пакет панелей')
        resources = {}
        metadata = declaration.get('data', {})
        wanted = set(declaration['modules'] + declaration['styles'] + declaration.get('assets', [])) | set(metadata.values())
        with ZipFile(BytesIO(archive)) as packed:
            for key, block in package['blocks'].items():
                paths = wanted.intersection(block.get('programs', []))
                if not paths:
                    continue
                with ZipFile(BytesIO(packed.read(f'blocks/{key}.bayblock'))) as asset:
                    for path in paths:
                        raw = asset.read('programs/' + path)
                        if raw != programs.source(path):
                            raise ValueError('Проверка кода штатной панели не пройдена')
                        resources[path] = raw.decode('utf-8-sig')
        if resources.keys() != wanted:
            raise ValueError('В штатном паке не хватает файлов Студии')
        scripts.extend(resources[path] for path in declaration['modules'])
        styles.extend(resources[path] for path in declaration['styles'])
        shipped.append({**{k: package[k] for k in ('id', 'title', 'author', 'description', 'panels')},
                        'data': {key: blockpack.read_json(resources[file].encode()) for key,file in metadata.items()},
                        'match': declaration.get('match'), 'groups': declaration.get('groups', {}),
                        'builtin': True, 'events': list(package['events'].values()),
                        **{k: list(package[k]) for k in ('templates','characters','blocks')}})
    write(root, 'studio-modules.js', '\n;\n'.join(scripts))
    write(root, 'studio-modules.css', '\n'.join(styles))
    return shipped
