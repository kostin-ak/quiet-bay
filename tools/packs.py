"""Build the bundled Studio panels and example collections from public assets."""
from pathlib import Path
import json
import sys
import tempfile
import shutil
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))

from studio import blockpack, collection, baypack, export_runtime
from content.bay import library, sky, events


def source_scene(root, key):
    """Make only the approved template and its embedded blocks available to the exporter."""
    folder = root / 'blocks/templates'
    folder.mkdir(parents=True, exist_ok=True)
    filename = key + '.bayscene'
    data = blockpack.read_path(ROOT / 'blocks/templates' / filename, blockpack.MAX_SCENE)
    project, _ = blockpack.unpack_scene(data)
    if project.get('id') != key:
        raise ValueError(f'Unexpected world ID in {filename}')
    (folder / filename).write_bytes(data)
    return project


def world_tour(root):
    """Resolve the shared library solely from the six standalone scene archives."""
    scenes, samples = [], []
    clicks = {'attic': 'play-record', 'orbit': 'call-courier', 'reef': 'flare'}
    for key in ('attic', 'dunes', 'orbit', 'rail', 'reef', 'town'):
        project = source_scene(root, key)
        scenes.append(project)
        if key in clicks:
            selected = [e for e in project['events'] if e['id'] == clicks[key] and e.get('trigger') == 'click']
            if not selected:
                raise ValueError(f'Missing click event {clicks[key]} in {key}.bayscene')
            samples.extend(events.parts({**project, 'events': selected}))
    save(root, id='world-tour', title='Другие миры',
         description='Шесть миров от мансарды до орбиты. Включите проигрыватель, вызовите курьера или зажгите огни медуз.',
         scenes=scenes, events=samples)


def studies(root):
    """Apply the gallery recipes to an isolated set of public worlds."""
    worlds = {key: source_scene(root, key) for key in ('bay', 'dunes', 'town', 'orbit')}
    # Lake Station keeps the story director and its cast. Ignore all local model overrides.
    sources = ROOT / 'characters/sources'
    target = root / 'characters/sources'
    target.mkdir(parents=True, exist_ok=True)
    for key in sorted(export_runtime.bundled_cast(sources)):
        name = key + '.svg'
        (target / name).write_bytes(blockpack.read_path(sources / name, baypack.MAX_FILE))

    recipes = json.loads((ROOT / 'content/worlds/mixes.json').read_text(encoding='utf-8'))
    scenes = []
    for key, recipe in recipes.items():
        base = worlds[recipe['base']]
        remove = set(recipe.get('remove', []))
        keep = [dict(layer) for layer in base['layers'] if not layer['id'].startswith('hud-')
                and layer['id'] not in remove and layer.get('parent') not in remove]
        active = {layer['id'] for layer in keep}
        for layer in keep:
            if layer.get('parent') not in active:
                layer.pop('parent', None)
        cues = [e for e in base.get('events', [])
                if (not e.get('source') or e.get('trigger') == 'scenario' or e['source'] in active)
                and all(a['target'] in active for a in e['actions'])]

        def extra(position):
            return [{'id': f'preview-{position}-{i}', **entry} for i, entry in enumerate(recipe.get(position, []))]

        scenes.append({**base, 'id': key, 'title': recipe['title'], 'events': cues,
                       'layers': [*extra('sky'), *keep, *extra('front')]})
    save(root, id='studies', title='Этюды из галереи',
         description='Четыре сцены из галереи. Станция у озера, рынок в пустыне и два мира под инопланетным небом.',
         scenes=scenes)


def sky_panel():
    folder = ROOT / 'content/panels/sky-atlas'
    return dict(id='sky-atlas', title='Небесный атлас',
                description='Перетаскивайте светила на миниатюре и меняйте палитру неба.',
                bindings=json.loads((folder/'bindings.json').read_text(encoding='utf-8')),
                web={kind: (folder/f'panel.{kind}').read_text(encoding='utf-8') for kind in ('html','css','js')})


def save(root, **data):
    archive = collection.export(root, dict(author='Alex Kostin', **data))
    out = ROOT / 'blocks/packs' / (data['id']+'.baypack')
    out.parent.mkdir(exist_ok=True,parents=True)
    if not out.exists() or out.read_bytes()!=archive:
        out.write_bytes(archive)
    print(out.name, len(archive), 'bytes')


def build():
    library.scene()
    with tempfile.TemporaryDirectory() as work:
        root = Path(work)
        blocks = root / 'blocks'
        (blocks/'library').mkdir(parents=True)
        for key in library.blocks:
            shutil.copyfile(ROOT / 'blocks/library' / (key+'.bayblock'),blocks/'library'/(key+'.bayblock'))
        shutil.copytree(ROOT/'characters/sources',root/'characters/sources')
        for path in sorted((root/'characters/sources').glob('*.svg')):
            (path.parent.parent / (path.stem+'.baychar')).write_bytes(baypack.pack(path.read_text(encoding='utf-8-sig')))
        bay = blockpack.unpack_scene((ROOT/'blocks/templates/bay.bayscene').read_bytes(),template=True)[0]
        panels = [sky.make_panel(), sky_panel()]
        save(root,id='quiet-bay',title='Тихая бухта',description='Озеро, посёлок и железная дорога. Штатные объекты и панели Студии.',
             blocks=sorted(library.blocks),scenes=[bay],events=list(events.parts(bay)),panels=panels)
        save(root,id='sky-workshop',title='Мастерская неба',description='Два способа настроить одно небо. Исходный код панелей внутри архива.',panels=panels)
        world_tour(root / 'tour')
        studies(root / 'studies')


if __name__ == '__main__':
    build()
