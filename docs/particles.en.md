# Particle blocks

Use the `particles` renderer for a moving field, a continuous emitter or a timed burst. The `bounds` rectangle positions the emitter in the 1920 × 1080 scene. Its `nodes` array describes the artwork of **one particle**, with its center at `(0, 0)`. `glyphSize` sets the width and height of that artwork's square drawing area. A particle can use the same shapes, strokes, gradients, text and scene assets as a vector block.

The library includes sparks, snowflakes, falling leaves, bubbles, ash, rain, a fountain, confetti, stardust and airborne seeds. Their behavior is defined in their manifests. Open one in the block editor to change its settings or use its JSON as the starting point for a new effect.

## An emitter with an interactive burst

This example puts glowing diamonds in a rectangular area. The source emits continuously and a click adds a burst. The continuous flow increases during a storm. Each diamond's opacity also depends on its age.

```json
{
  "version": 1,
  "id": "own_glow-diamonds",
  "title": "Glowing diamonds",
  "group": "effects",
  "renderer": "particles",
  "phase": "motion",
  "programs": ["content/effects/particles.js"],
  "bounds": [580, 280, 760, 550],
  "defaults": {
    "rate": 14, "capacity": 72, "life": 3.2, "emitY": 0.8, "areaX": 0.25,
    "speed": 92, "spread": 65, "gravity": -25, "windInfluence": 5,
    "glyphSize": 14, "particleSize": 1.5, "burst": 0, "gem": "#81e4b7"
  },
  "controls": [
    { "key": "gem", "label": "Diamond color", "type": "color" },
    { "key": "rate", "label": "Particles per second", "type": "range", "min": 0, "max": 60, "step": 1 }
  ],
  "variants": [{ "when": { "weather": ["storm"] }, "set": { "rate": 24, "spread": 95 } }],
  "script": { "particleOpacity": "clamp(0.5 + night * 0.5)" },
  "events": [{
    "id": "click-burst", "title": "Burst on click", "trigger": "click", "source": "self",
    "duration": 0.4, "actions": [{ "target": "self", "start": 0, "end": 0.4,
      "from": { "burst": 30 }, "to": { "burst": 0 }, "ease": "out" }]
  }],
  "nodes": [{
    "type": "polygon", "points": [[0, -6], [4, 0], [0, 6], [-4, 0]],
    "fill": "$gem", "stroke": "#e4ffea", "strokeWidth": 0.7,
    "opacity": "=0.45 + 0.55 * sin(pi * progress)"
  }]
}
```

## Emitter settings

| Parameters | Behavior |
| --- | --- |
| `rate`, `capacity`, `life`, `lifeSpread` | Births per second, maximum simultaneously alive, lifetime in seconds and a random spread in seconds. Use `rate: 0` for a burst-only effect. |
| `emitX`, `emitY`, `areaX`, `areaY` | Source center and the width and height of its spawn rectangle, as fractions of emitter bounds. Values outside 0 to 1 can place a source beyond the border. |
| `direction`, `spread`, `speed`, `speedSpread` | Initial heading and full angular spread in degrees, then initial speed and its spread in scene units per second. `0°` points right and `90°` points down. |
| `gravity`, `forceX`, `windInfluence`, `drag` | Vertical and horizontal acceleration, multiplier for the world's signed crosswind and velocity damping. Positive gravity pulls down. |
| `floor`, `bounce` | A horizontal collision plane as a fraction of the bounds height, and its coefficient of restitution. Use `floor: -1` to omit the plane. |
| `sway`, `swayHz` | Horizontal oscillation in scene units and cycles per second. Each particle has a different phase. |
| `particleSize`, `sizeSpread`, `endScale`, `glyphSize` | Initial scale, relative scale spread, scale multiplier at the end of life and the size of the centered artwork. |
| `particleOpacity`, `fadeIn`, `fadeOut` | Base opacity and the entrance and exit fades as fractions of particle lifetime. The layer's own opacity also applies. |
| `startAngle`, `angleSpread`, `spin`, `spinSpread`, `orient` | Initial rotation and angular spread in degrees, rotation and its spread in degrees per second, and orientation. `velocity` adds the current heading to the rotation. `fixed` uses the authored rotation. |
| `emitterSeed`, `warmStart`, `clip` | Seed for reproducible random variation, prefill for ambient flows and clipping to emitter bounds. |
| `burst`, `burstSize`, `burstEvery` | `burst` emits once when it changes from zero to a positive count. `burstSize` sets the initial burst and any subsequent periodic bursts. `burstEvery` is the period in seconds, with `0` for an initial burst only. |

Set `controls` to expose selected parameters in Studio. Use `variants[].when` to apply values by time, season or weather. The event conditions in `events[].when` gate a trigger. Event actions and layer `script` assignments can change the same emitter values. New births sample the current speed, lifetime, spread and initial scale. Changes to acceleration, drag, fading, and glyph colors also affect particles already in flight.

## Formulas in the glyph

Glyph properties use the [vector block syntax](block-api.en.md). Along with layer parameters and the environment, formulas in the glyph can read these local names.

| Name | Value |
| --- | --- |
| `progress`, `age`, `life` | Lifetime progress from 0 to 1 and age and total life in seconds |
| `index`, `seed`, `seed2` | The particle's sequential index and two stable per-particle numbers from 0 up to 1 |
| `velocity`, `vx`, `vy`, `heading` | Speed, its horizontal and vertical components, and current heading in degrees |
| `particleX`, `particleY`, `particleScale`, `spin` | Position inside the emitter, current scale and spin in degrees per second |

Within a vector `repeat`, `index` refers to that repeat's child index. Use `seed` for stable variation that stays with the particle, such as selecting one of several colored leaves. Use `progress` for features that change as the particle ages.

An emitter accepts up to 96 simultaneous particles. Its glyph accepts up to 24 declared nodes, six levels and 48 node visits after expanding repeats. A glyph `repeat` requires an integer from 0 to 8. Glyph polygons and command-based paths allow up to 32 points or commands, and SVG path strings allow up to 1,024 characters. Each canvas has per-frame budgets for births, updates and drawing. The renderer reuses sprites for glyphs whose artwork does not change per particle or across frames.
