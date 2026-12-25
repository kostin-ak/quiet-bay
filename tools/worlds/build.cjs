'use strict';

const path = require('node:path');
const { spawnSync } = require('node:child_process');
const directory = path.resolve(__dirname, '../../content/worlds');
const names = ['orbit', 'dunes', 'town', 'town-square', 'rail', 'attic', 'reef'];
const worlds = names.map(name => require(path.join(directory, `${name}.cjs`)));
const blocks = worlds.flatMap(world => world.blocks);
const templates = worlds.flatMap(world => world.scene ? [world.scene] : []);

if (require.main === module) {
  // The Studio packer validates both manifests and references and uses
  // sorted member names, canonical JSON and a fixed ZIP member date.
  const pack = String.raw`
import json
from pathlib import Path
import sys

from studio.blockpack import dependencies, pack_block, pack_scene, unpack_block

data = json.load(sys.stdin.buffer)
library = {block['id']: block for block in data['blocks']}
if len(library) != len(data['blocks']):
    raise ValueError('Duplicate world block ID')

archives = {
    Path('blocks/library', block_id + '.bayblock'): pack_block(block)
    for block_id, block in library.items()
}
native = set().union(*(dependencies(scene) for scene in data['templates'])) - library.keys()
for block_id in sorted(native):
    file = Path('blocks/library', block_id + '.bayblock')
    if not file.is_file():
        raise ValueError(f'В библиотеке отсутствует {block_id}. Сначала выполните python -B tools/blocks.py.')
    block = unpack_block(file.read_bytes())
    if block['id'] != block_id:
        raise ValueError(f'Идентификатор блока {block_id} не совпадает с именем файла')
    library[block_id] = block
archives.update({
    Path('blocks/templates', scene['id'] + '.bayscene'): pack_scene(scene, library)
    for scene in data['templates']
})

for path, raw in archives.items():
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or path.read_bytes() != raw:
        path.write_bytes(raw)
`;
  const result = spawnSync('python', ['-c', pack], {
    cwd: path.resolve(__dirname, '../..'),
    input: Buffer.from(JSON.stringify({ blocks, templates }), 'utf8'),
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
  else console.log(`Generated ${blocks.length} block archives and ${templates.length} scene templates.`);
}

module.exports = { blocks, templates };
