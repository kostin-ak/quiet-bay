# Procedural footprints and trails

Add a block whose `renderer` is `tracks` to show footprints, grooves, skate marks, and worn paths. The stock block covers the foreground. In Studio, set **Track area** (`trackArea`) to `scene` for marks anywhere on the 1920 × 1080 scene. The block keeps the original foreground-sized drawing buffer when `trackArea` is `foreground`.

## Settings in Studio

| Parameter | Effect |
| --- | --- |
| `footShape`, `pawShape` | Choose a sole, oval or tread for footwear, or an oval or pads for paw prints. |
| `footSize`, `footDepth`, `footStep` | Scale the print, set its opacity, and set the minimum distance between nearby prints. A value of `0` for `footStep` preserves the spacing provided by the actor. |
| `skiWidth`, `sledWidth`, `skateWidth` | Set the main stroke widths in scene units. The lighter edge has its own width in the preset. |
| `skiStep`, `sledStep`, `skateStep` | Set how far a runner or blade moves before adding another segment. |
| `snowResistance`, `rainResistance`, `skateCover` | Control burial by snowfall and washout by rain. Larger values preserve marks longer. `skateCover` applies specifically to ice marks. |
| `edgeSeconds`, `edgeLimit` | Limit the lifetime and count of ice segments. `edgeSeconds = -1` and `edgeLimit = 0` inherit the screen settings. `edgeSeconds = 0` turns off ice marks. |
| `trailWidth`, `trailDepth`, `pathPasses`, `regrowDays` | Set the spread, strength, number of passes needed to wear a path, and grass recovery time. Zero passes or recovery days inherit the screen settings. |
| `autoMud`, `mudDepth`, `mudDryMinutes` | Set whether rain affects the stock Bay path, how dark the mud appears, and how long it takes to dry. `mudDryMinutes = -1` inherits the screen setting. `0` skips rain-driven mud. |
| `customTrackColors`, `snowColor`, `pathColor`, `mudColor` | Enable custom colors for snow impressions, worn ground and mud. Groove and blade colors are independently adjustable. |
| `grooveDepth`, `skateDepth`, `traceDepth` | Adjust the opacity of grooves, ice marks and the entire tracks layer. `grooveDepth = -1` inherits the screen setting. |

Layer controls, `variants`, and `script` can change these settings. For example, a layer script can assign `footSize: "clamp(0.9 + night * 0.3, 0.5, 2)"`. The renderer applies the current settings to marks already on the ground.

## Custom geometry

An optional `imprints` object in `block.json` defines named presets. Use the block editor's JSON tab to change existing presets or add one. The built-in names `boot`, `paw`, `ski`, `sled`, `skate`, and `mud` are available when the field is omitted. The stock presets `oval`, `tread`, and `pads` are also available. Preset names use lowercase letters, digits, underscores and hyphens, beginning with a letter. The name `grass` emits wear into the grass grid.

| Field | Values |
| --- | --- |
| `mode` | `stamp` for a single mark, `segment` for a line between two world points. |
| `surface` | `snow` for sufficient snow cover, `ice` for frozen water, `wet` following rain, or `any` for any surface. |
| `size` | Scale factor. For a stamp it scales the geometry. For a segment it scales stroke widths and offsets. Defaults to `1`. |
| `step` | Minimum gap for stamps and runner samples. In a direct segment emission it sets the minimum segment length. An omitted value uses the layer settings for actor tracks. |
| `weather` | Additional resistance to burial and washout, from `0.05` to `8`. Defaults to `1`. |
| `parts` | One to eight parts, in paint order. Each part uses `color` and optional `opacity` from `0` to `1`. |

A stamp can contain an `ellipse` with `x`, `y`, `rx`, `ry`, and optional `angle`, or a `stroke` with `x`, `y`, `x2`, `y2`, and `width`. The part coordinates are relative to the mark center. The local X axis follows the heading. Angles are in radians. A segment contains `stroke` parts with `width`, optional perpendicular `offset`, and optional scene-vertical `screenY` for a highlight or shadow.

Use numbers, `"=expression"`, or `"$parameter"` for scalar fields. Use a hex string or a `"$parameter"` reference for `color`. The numeric environment includes the weather, time, layer settings, plus `size`, `length`, `angle`, `worldX`, `worldY`, `freshness`, and `visits`. In a segment, `size` and `length` both describe its length. The renderer makes the palette-aware `snowTone` and `mudTone` colors available to presets. When `customTrackColors` is enabled, those names use the block's selected colors.

The following `imprints` object adds a wheel-track preset with two strokes. Existing presets omitted from the object still use their built-in definitions.

```json
{
  "wheel": {
    "mode": "segment",
    "surface": "any",
    "weather": 2.5,
    "parts": [
      { "type": "stroke", "offset": -4, "width": "=clamp(length / 16, 1, 3)", "color": "#62472fbb", "opacity": 0.65 },
      { "type": "stroke", "offset": 4, "width": "=clamp(length / 16, 1, 3)", "color": "#62472fbb", "opacity": 0.65 }
    ]
  }
}
```

## Emitting a trace from an event

Call `Journal.emit(kind, x, y, angle = 0, size = 1, pose?)` after the world opens the current project's history. `x` and `y` are scene coordinates, and `angle` is the heading in radians. A stamp uses `size` as a value available to its formulas. A segment extends from `(x, y)` by `size` along `angle`. If you supply `pose.fromX` and `pose.fromY`, `(x, y)` becomes the segment's endpoint. `pose.source` can identify a series of stamps from the same actor for the spacing check.

```js
Journal.emit('boot', 420, 312, Math.PI / 3, 5, { source: 'guide' });
Journal.emit('wheel', 580, 400, 0, 1, { fromX: 530, fromY: 396 });
Journal.emit('grass', 450, 323);
```

The function returns `true` when the history receives a mark. The tracks layer has a bounded history, and the archive accepts up to 24 authored presets. Named projects keep their own track history. The `bay` project and profiles without a project ID use the original key.
