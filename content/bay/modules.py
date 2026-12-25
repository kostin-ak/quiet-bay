"""Which authored programs travel with a brush. Keys are manifest renderer names."""
from studio import programs

SOURCE = {
    'train rail-line': 'landscape/palette transport/railway',
    'sky': 'landscape/art landscape/theme',
    'stars aurora celestial ridge slopes foothills bridge haze lake': 'landscape/art',
    'peaks': 'landscape/peaks',
    'west-forest east-forest inlet cape cabin footpath porch-light pier pier-lamp bank grasses bush-east bush-west eggs':
        'landscape/shore',
    'pine fir festive-fir': 'landscape/fir landscape/shore',
    'ornaments': 'landscape/ornaments',
    'pumpkins candlelight trick-or-treat': 'landscape/halloween',
    'ghosts': 'landscape/haunted',
    'house-lights pier-glow smoke clouds waves birds perch': 'landscape/life',
    'lightning flash': 'weather/lightning',
    'rain snow': 'weather/precip',
    'ripples drifts': 'core/interaction',
    'prop decorations objects': 'world/props world/snowman',
    'actor': 'actors/rigs',
    'stories': 'world/world world/director stage',
    'visits': 'world/trips world/crossing',
    'path-snow': 'world/world',
    'garden': 'world/gardening world/soil',
    'orchard': 'world/orchard',
}
# The runtime loads shared content once even when many blocks use the same brush.
HORIZON = {'valley','switchback','village','belfry','lodge','observatory','cablecar','firewatch',
           'field','lighthouse','glitter','icicles','pollen'}
BASE = {key: ['content/bay/' + part + '.js' for part in paths.split()]
        for names, paths in SOURCE.items() for key in names.split()}


def programs_for(block):
    key = block['renderer']
    paths = set(BASE.get(key, ()))
    if key not in {'train', 'rail-line'}:
        paths.add('content/bay/brushes.js')
        paths.add('content/bay/landscape/palette.js')
    installed = programs.registered()
    if key in {'stories','tracks','objects'}:
        paths.add('content/bay/actions.js')
    if key in HORIZON:
        paths.add('scenarios/horizon.js')
    if key == 'widget':
        paths = {path for path in installed if path.startswith('content/widgets/')}
    if key in {'sky','stars','aurora','celestial','haze','clouds'} and 'content/bay/landscape/skylight.js' in installed:
        paths.add('content/bay/landscape/skylight.js')
    if key == 'sky':
        paths.update(path for path in installed if path.startswith('content/environment/'))
    if key == 'actor':
        paths.update(path for path in installed if path.startswith('content/bay/actors/'))
    if key == 'stories':
        paths.update(path for path in installed if path.startswith('scenarios/') or path.startswith('content/bay/actors/'))
    if key == 'tracks':
        paths.update(path for path in installed if path.split('/')[-1] in ('imprints.js','memory.js','trails.js'))
    panels = {
        'stories': ['stories.js', 'tabs.js'],
        'actor-cat': ['cat-pane.js'],
        'festive-fir': ['customize.js'],
        'garden': ['yard-pane.js'],
        'sky': ['environment.js', 'styles-pane.js', 'styles-pane.css'],
        'visits': ['studio-screens.js', 'studio-objects.js', 'quick/panel.html', 'quick/panel.css', 'quick/panel.js'],
    }
    for name in panels.get(block['id'], ()):
        paths.add('content/bay/studio/' + name)
    if key == 'sky':
        paths.update(('content/bay/appearance.json', 'content/bay/studio/appearance.js',
                      'content/bay/studio/previews.js'))
    if key == 'widget':
        paths.update(('content/bay/studio/widgets-pane.js', 'content/bay/studio/widgets-pane.css'))
    if key in {'train', 'rail-line'}:
        paths.add('content/bay/studio/rail-pane.js')
    return sorted(paths)
