# Scene Harbor block authoring API

## A clock tower block

A `.bayblock` file is a ZIP archive with a UTF-8 `block.json` at its root. `bounds` contains the scene position and size as `[left, top, width, height]`. The scene measures 1920 × 1080. The drawing below uses a local origin at the top left of its 120 × 180 bounds. Set `phase` to `motion` for shapes that update every frame.

```json
{
  "version": 1,
  "id": "clock-tower",
  "title": "Clock tower",
  "group": "town",
  "renderer": "vector",
  "phase": "motion",
  "bounds": [810, 475, 120, 180],
  "defaults": { "stone": "#705d57", "dial": "#f2dfb6", "hand": "#231a29" },
  "controls": [{ "key": "stone", "label": "Stone", "type": "color" }],
  "variants": [{ "when": { "time": ["night"] }, "set": { "dial": "#e8c987" } }],
  "script": {
    "hourAngle": "(mod(hour, 12) + minute / 60) * 30",
    "minuteAngle": "(minute + second / 60) * 6"
  },
  "nodes": [
    { "type": "rect", "x": 18, "y": 52, "width": 84, "height": 128, "fill": "$stone" },
    { "type": "polygon", "points": [[9, 56], [60, 8], [111, 56]], "fill": "#46516a" },
    { "type": "circle", "cx": 60, "cy": 87, "r": 27, "fill": "$dial" },
    { "type": "repeat", "count": 12, "children": [
      { "type": "line", "x1": 60, "y1": 64, "x2": 60, "y2": 68, "stroke": "$hand",
        "transform": { "rotation": "=index * 30", "originX": 60, "originY": 87 } }
    ] },
    { "type": "line", "x1": 60, "y1": 87, "x2": 60, "y2": 74, "stroke": "$hand", "strokeWidth": 3,
      "transform": { "rotation": "$hourAngle", "originX": 60, "originY": 87 } },
    { "type": "line", "x1": 60, "y1": 87, "x2": 60, "y2": 68, "stroke": "$hand", "strokeWidth": 2,
      "transform": { "rotation": "$minuteAngle", "originX": 60, "originY": 87 } },
    { "type": "line", "x1": 60, "y1": 90, "x2": 60, "y2": 66, "stroke": "#a84a40",
      "transform": { "rotation": "=second * 6", "originX": 60, "originY": 87 } }
  ]
}
```

## Parameters and formulas

Studio exposes `controls` for editing values. Use `defaults` for the initial values, `variants` for changes based on conditions such as season or weather, and layer `params` for per-instance values. Both vector and built-in renderers can use `script`. The runtime evaluates the manifest script and then the layer script, after merging parameters and applying event tracks. Each script evaluates its entries in JSON property order. Later entries can read earlier results. An error discards that script's assignments.

Each assignment produces a finite number. Parameter and script names used in expressions must match `[A-Za-z_][A-Za-z0-9_]{0,63}`. `pi`, `tau`, `e`, `true`, and `false` are constants. `__proto__`, `prototype`, and `constructor` are reserved. A node value such as `"=sin(time) * 3"` evaluates a numeric expression. `"$windowColor"` reads a parameter directly and also works for strings and booleans. Place a color or text string in a parameter when you want to make it configurable.

| Expressions | Supported syntax |
| --- | --- |
| Numbers | `12`, `.5`, `2e-3`, `-wind` |
| Arithmetic | `+`, `-`, `*`, `/`, `%`, `**`, parentheses |
| Conditions | `!`, `<`, `<=`, `>`, `>=`, `==`, `!=`, `===`, `!==`, `&&`, `\|\|`, `condition ? yes : no` |
| Functions | `abs`, `acos`, `asin`, `atan`, `atan2`, `ceil`, `cos`, `exp`, `floor`, `log`, `pow`, `round`, `sign`, `sin`, `sqrt`, `tan`, `trunc`, `hypot`, `min`, `max` |
| Animation helpers | `clamp(value, min = 0, max = 1)`, `mix(a, b, t)`, `smoothstep(edge0, edge1, value)`, `step(edge, value)`, `fract`, `mod`, `radians`, `degrees` |

Flags and comparisons produce `0` or `1`. `&&`, `||`, and `?:` only evaluate the operands they need. The trigonometric functions use radians. Drawing rotations and `star.angle` use degrees. `min`, `max`, and `hypot` take one to eight values. The grammar accepts numbers, flat names and the listed operators and functions. Strings, property access, indexing, assignment and loops are outside the grammar.

| Available names | Values |
| --- | --- |
| `time`, `dt` | Elapsed scene time and frame interval, in seconds |
| `hour`, `minute`, `second` | Local clock time. `second` includes fractions. Manual hour preview keeps its chosen hour and minute, and cycles `second` using scene time. |
| `month`, `day`, `weekday` | Scene calendar. Months start at 1. Sunday is 0. |
| `night`, `dusk`, `cloud`, `ground`, `pack`, `lit`, `awake`, `smoke`, `intensity` | Scene lighting, weather and activity values |
| `wind`, `gust`, `crosswind`, `direction`, `temperature`, `solarAltitude` | Wind speed and its components in m/s, azimuth and solar altitude in degrees, temperature in °C |
| `clear`, `clouds`, `fog`, `rain`, `storm`, `snow`, `frozen` | Flags for weather and frozen water |
| `pointerX`, `pointerY`, `pointerDown`, `pointerActive` | Pointer in scene coordinates and its state flags |
| `index`, `ratio` | In a `repeat` child, the zero-based index and progress from 0 to 1. A single child instance has `ratio = 0`. In nested repeats, the innermost repeat supplies these names. |

## Drawing nodes

The renderer paints `nodes` and `children` in array order. Each node inside the block uses local coordinates. In addition to its geometry, a node accepts `visible`, `opacity`, and `transform: {x, y, rotation, scaleX, scaleY, originX, originY}`. Rotation and scale use the specified origin, which defaults to `(0, 0)`. Group opacity multiplies each child's opacity. Use `clip` with a geometry node to limit a node's drawing in its local coordinates. The clip takes the geometry fields and optional `fillRule`.

| Node `type` | Fields |
| --- | --- |
| `rect` | `x`, `y`, `width`, `height`, optional corner `radius` |
| `circle`, `ellipse` | `cx`, `cy`, `r` for a circle or `rx`, `ry` for an ellipse |
| `line` | `x1`, `y1`, `x2`, `y2` |
| `polygon` | `points` as `[[x, y], ...]` |
| `star` | `cx`, `cy`, `r`, `innerRadius`, `points` from 3 to 64, `angle` starting at −90° by default |
| `path` | A literal SVG `d`, or `commands` for geometry that can use formulas. Commands accept `M`, `L`, `Q`, `C`, `Z` with absolute coordinates, for example `[["M", 0, 0], ["L", "=wind * 3", 20], ["Z"]]`. |
| `text` | `x`, `y`, `text`, `fontSize`, `fontFamily`, `fontWeight`, `align`, `baseline`, `maxWidth`. Supply a numeric weight from 100 to 900 or `"normal"` or `"bold"`. |
| `image` | `x`, `y`, `width`, `height`, `asset`. Zero or omitted dimensions use the corresponding native image dimensions. |
| `group` | `children` array |
| `repeat` | `count` from 0 to 64 and a `children` array. Put per-copy transforms on the children to use `index` and `ratio`. |

Geometry and text accept `fill`, `stroke`, `strokeWidth`, `lineCap` (`butt`, `round`, `square`) and `lineJoin` (`miter`, `round`, `bevel`). Geometry also accepts a `fillRule` of `nonzero` or `evenodd`. Shapes default to a black fill. Lines default to a black stroke. Use `null` or `"none"` to omit a paint. CSS colors can include alpha, such as `"#745329af"`.

Use a gradient object as `fill` or `stroke`. A linear gradient takes `x1`, `y1`, `x2`, `y2`; a radial gradient also takes `r1`, `r2`. A gradient takes two to twelve `stops` in the form `[position, color]` with positions from 0 to 1. Positions can use formulas and colors can read parameters.

```json
{
  "type": "linear",
  "x1": 0, "y1": 0, "x2": 0, "y2": 120,
  "stops": [[0, "$lampColor"], ["=clamp(0.6 + night * 0.2)", "#e7aa5d30"], [1, "#00000000"]]
}
```

For `image`, use a literal filename such as `"dial.svg"` and put it at `assets/dial.svg` in the archive. Accepted extensions are `.svg`, `.png`, `.jpg`, and `.webp`. Asset names start with an alphanumeric character and may also contain underscores and hyphens before the extension. SVG assets are subject to the same archive validation as other images.

## Diagnostics and limits

Studio can report invalid fields with paths such as `nodes[2].children[0].transform.rotation`. Static validation checks structure and formula syntax. During drawing, a failed expression or wrong parameter type skips its node and reports the error. A failing script preserves the values supplied before its evaluation. Formulas use at most 320 characters, 160 tokens and 24 levels of nesting. A script has at most 48 assignments. A manifest has at most 256 nodes and 12 levels. One draw has a budget of 512 node visits and 8,192 geometry segments. A polygon and each path can have up to 128 points or segments. Literal SVG paths can use up to 4,096 characters.

For browser integrations, `window.BlockExpressions.compile(source)` returns a function that takes the flat numeric environment. `window.BlockVector.scope(state, time, dt, pointer)` creates that environment. After merging layer values into it, use `BlockVector.run(script, env)` to update it and `BlockVector.draw(context, manifest, env, redraw)` to draw in local coordinates. Drawing returns diagnostic strings and calls `redraw` when an image load completes. `BlockVector.validate(manifest)` checks a manifest without evaluating its formulas or decoding its images.
