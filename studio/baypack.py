"""Scene Harbor character exchange format v1. Archives are read in memory, never extracted."""
import io
import json
import math
import re
import zipfile
import xml.etree.ElementTree as ET

NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
FILES = {'manifest.json', 'model.svg', 'skeleton.json', 'profile.json', 'animations.json'}
MAX_FILE = 131072
MAX_PACK = 262144
KEY = re.compile('[a-z][a-z0-9_-]{0,47}')


def require(condition, message='Неверный пакет персонажа'):
    if not condition:
        raise ValueError(message)


def xml(text):
    require(len(text.encode()) <= MAX_FILE and not re.search(r'<!DOCTYPE|<!ENTITY|<\?xml-stylesheet', text, re.I))
    root = ET.fromstring(text)
    require(root.tag in ('svg', '{'+NS+'}svg'))
    return root


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, indent=2)


def base_clips():
    # Each keyframe is [normalized time, dx, dy, degrees] in the parent joint space.
    return {
        'nod': {'title': 'Кивнуть', 'seconds': 1.35, 'bones': {
            'head': [[0,0,0,0],[.22,0,0,-8],[.55,0,1,19],[.76,0,0,5],[1,0,0,0]]}},
        'shake': {'title': 'Встряхнуться', 'seconds': 1.2, 'bones': {
            'body': [[0,0,0,0],[.25,-1,-1,-4],[.5,1,-1,4],[.72,-1,0,-3],[1,0,0,0]],
            'head': [[0,0,0,0],[.22,0,0,12],[.43,0,0,-15],[.64,0,0,10],[.84,0,0,-6],[1,0,0,0]]}},
        'listen': {'title':'Прислушаться', 'seconds':3.4, 'bones': {
            'head': [[0,0,0,0],[.17,0,-1,-14],[.76,0,-1,-9],[1,0,0,0]],
            'ear': [[0,0,0,0],[.26,0,0,27],[.41,0,0,-6],[.62,0,0,14],[1,0,0,0]]}},
        'stretch': {'title':'Потянуться', 'seconds':2.8, 'bones': {
            'body': [[0,0,0,0],[.31,0,-1,-3],[.74,0,-1,-3],[1,0,0,0]],
            'head': [[0,0,0,0],[.4,0,0,-18],[.8,0,0,-12],[1,0,0,0]],
            'frontLeg': [[0,0,0,0],[.37,0,0,-44],[.73,0,0,-33],[1,0,0,0]],
            'arm': [[0,0,0,0],[.37,0,0,-151],[.73,0,0,-137],[1,0,0,0]],
            'wing': [[0,0,0,0],[.37,0,0,74],[.73,0,0,47],[1,0,0,0]]}},
    }


def pack(svg):
    root = xml(svg)
    manifest = {'version': 1, 'id': root.attrib.pop('data-id'), 'name': root.attrib.pop('data-name')}
    metadata = next((el for el in root if el.tag.split('}')[-1] == 'metadata'), None)
    profile = json.loads(metadata.text or '{}') if metadata is not None else {}
    require(isinstance(profile, dict))
    if metadata is not None:
        root.remove(metadata)
    skeleton = {}
    for node in root.iter():
        if 'data-bone' in node.attrib:
            ref = 'j' + str(len(skeleton))
            node.set('data-joint', ref)
            skeleton[ref] = {'name': node.attrib.pop('data-bone'),
                             'pivot': [float(x) for x in node.attrib.pop('data-pivot').replace(',', ' ').split()]}
    animations = {k: profile.pop(k) for k in ('stride','lift','swing','period','motion','poses','clips') if k in profile}
    animations.setdefault('clips', base_clips())
    files = {'manifest.json': encode(manifest), 'skeleton.json': encode(skeleton),
             'model.svg': ET.tostring(root, encoding='unicode'), 'profile.json': encode(profile),
             'animations.json': encode(animations)}
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as archive:
        for key in sorted(files):
            archive.writestr(zipfile.ZipInfo(key), files[key].encode(), compress_type=zipfile.ZIP_DEFLATED)
    return buf.getvalue()


def unpack(data):
    require(len(data) <= MAX_PACK, 'Пакет больше 256 КБ')
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        require(len(archive.infolist()) == len(FILES) and set(archive.namelist()) == FILES,
                'Проверьте состав .baychar')
        files = {}
        for entry in archive.infolist():
            require(entry.file_size <= MAX_FILE and not entry.flag_bits & 1 and
                    entry.compress_type in (zipfile.ZIP_DEFLATED, zipfile.ZIP_STORED))
            with archive.open(entry) as handle:
                raw = handle.read(MAX_FILE + 1)
            require(len(raw) <= MAX_FILE)
            text = raw.decode('utf-8-sig')
            if entry.filename == 'model.svg':
                root = xml(text)
            else:
                obj = json.loads(text)
                require(isinstance(obj,dict))
                files[entry.filename] = obj
    manifest = files['manifest.json']
    require(manifest.get('version') == 1 and KEY.fullmatch(manifest['id']), 'Проверьте версию и id')
    root.set('data-id', manifest['id'])
    root.set('data-name', manifest['name'])
    skeleton = files['skeleton.json']
    require(0 < len(skeleton) <= 128)
    for node in root.iter():
        require(node.tag.split('}')[-1] != 'metadata' and 'data-bone' not in node.attrib)
        if 'data-joint' not in node.attrib:
            continue
        joint = skeleton.pop(node.attrib.pop('data-joint'))
        pivot = joint['pivot']
        require(len(pivot)==2 and all(math.isfinite(x) and abs(x)<=4096 for x in pivot))
        node.set('data-bone',joint['name'])
        node.set('data-pivot',' '.join(str(x) for x in pivot))
    require(not skeleton, 'Лишний сустав в skeleton.json')
    profile = files['profile.json']
    profile.update(files['animations.json'])
    metadata = ET.Element('metadata')
    metadata.text = json.dumps(profile, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
    root.insert(0,metadata)
    svg = ET.tostring(root, encoding='unicode')
    require(len(svg.encode()) <= MAX_FILE)
    return svg


def checked(data):
    try:
        return unpack(data)
    except Exception as exc:
        raise ValueError('Неверная структура .baychar') from exc
