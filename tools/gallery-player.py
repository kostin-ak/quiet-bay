"""Build the on-demand website player from public, self-contained templates.

Do not scan a user's library or consume volatile files from the Studio server.
Only the selected world's branch and block table are loaded in a browser.
"""
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from studio import blockpack as bp, collection, export_runtime
from tools.check_public import verify, check

OUTPUT = ROOT / 'docs/gallery/player'
WORLDS = ('bay', 'orbit', 'town', 'dunes', 'reef', 'rail', 'attic')
SCRIPT = re.compile(r'<script\s+src="([^"]+)"></script>')


def build():
    raw = bp.runtime_file(ROOT, 'index.html')
    files, programs, catalog = {}, {}, {}

    def add(name, data):
        if isinstance(data, str):
            data = data.encode('utf-8')
        verify(name, data)
        if name in files and files[name] != data:
            raise ValueError(f'Inconsistent shared resource: {name}')
        files[name] = data
        return name + '?v=' + hashlib.sha256(data).hexdigest()[:12]

    def cast():
        archive = bp.runtime_file(ROOT, 'blocks/packs/quiet-bay.baypack', collection.MAX_PACK)
        characters = collection.unpack(archive)['characters']
        data = {key + '.baychar': model['svg'] for key, model in characters.items()}
        text = json.dumps(data, ensure_ascii=True, separators=(',', ':'))
        tag = hashlib.sha256(text.encode()).hexdigest()[:16]
        return f'window.BayRigs.load({text}, "{tag}");'

    def script(name):
        if name not in programs:
            programs[name] = cast() if name == 'characters.js' else bp.runtime_file(ROOT, name).decode('utf-8-sig')
        return programs[name]

    extra = bp.runtime_file(ROOT, 'blocks/packs/studies.baypack', collection.MAX_PACK)
    studies = collection.unpack(extra)
    bp.require(studies['id'] == 'studies')
    add('downloads/studies.baypack', extra)
    for key in WORLDS + tuple(studies['templates']):
        if key in WORLDS:
            archive = bp.runtime_file(ROOT, f'blocks/templates/{key}.bayscene', bp.MAX_SCENE)
            add(f'downloads/{key}.bayscene', archive)
            scene, blocks = bp.unpack_scene(archive)
        else:
            scene = studies['templates'][key]
            blocks = {name: studies['blocks'][name] for name in bp.dependencies(scene)}
        bp.require(scene['id'] == key and bp.dependencies(scene) == blocks.keys())
        scene['layers'] = [layer for layer in scene['layers'] if blocks[layer['block']]['renderer'] != 'widget']
        objects = [blocks[name] for name in sorted(bp.dependencies(scene))]
        extras = export_runtime.dependencies({item['renderer'] for item in objects})
        page, _ = bp.wallpaper_page(raw, 'Scene Harbor', extras=extras)
        scripts = SCRIPT.findall(page.decode('utf-8'))
        start, stop = scripts.index('blocks.js'), scripts.index('src/core/app.js')
        bp.require(scripts[start + 1] == bp.WALLPAPER_SETTINGS and stop == len(scripts) - 1)
        source = '\n;\n'.join(script(name) for name in scripts[start + 2:stop])
        variant = 'cast' if extras is None else 'rail' if extras else 'vector'
        catalog[key] = [
            add('core.js', '\n;\n'.join(script(name) for name in scripts[:start])),
            add(f'worlds/{key}/blocks.js', bp.blocks_script(objects, [scene])[0]),
            add(f'{variant}.js', source),
            add('app.js', script('src/core/app.js')),
        ]
    template = raw.decode('utf-8').split('<script', 1)[0].rstrip()
    template = re.sub(r'\s*<link[^>]*>', '', template).replace('lang="ru"', 'lang="en"')
    policy = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data: 'self'; base-uri 'none'; form-action 'none'"
    template = template.replace('<head>', f'<head>\n    <meta http-equiv="Content-Security-Policy" content="{policy}">')
    matrices = bp.runtime_file(ROOT, 'docs/gallery/matrices.js').decode('utf-8')
    episodes = matrices + '\n;\n' + bp.runtime_file(ROOT, 'docs/gallery/episodes.js').decode('utf-8')
    launch = episodes + '\n;\n' + bp.runtime_file(ROOT, 'tools/gallery-launch.js').decode('utf-8')
    launch = launch.replace('/* WORLD_CATALOG */ {}', json.dumps(catalog, separators=(',', ':')))
    entry = add('launch.js', launch)
    add('index.html', template + f'\n    <script src="{entry}"></script>\n  </body>\n</html>\n')
    for name in ('LICENSE', 'NOTICE'):
        add(name, bp.runtime_file(ROOT, name))
    for name, data in files.items():
        target = OUTPUT / name
        if not target.resolve().is_relative_to(OUTPUT.resolve()) or bp.reparse_point(OUTPUT):
            raise ValueError('Unsafe player output path')
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    check(OUTPUT)
    print(f'{len(WORLDS)} live worlds + {len(studies["templates"])} studies, {len(files)} public resources, {sum(map(len, files.values())):,} bytes in total')


if __name__ == '__main__':
    build()
