# Extending Scene Harbor

[Studio guide](guide.en.md) · [Русский](architecture.ru.md)

A scene is a back-to-front list of instances, each referencing one block. The same definition can be the roof of a station, a distant signal or a cloud of animated dust. An instance has an ID, a transform and overrides. Parenting attaches a lamp to a moving carriage. Events target instances by ID. The display profile chooses a scene and supplies local settings.

## Choose a starting point

| What you want to make | Where to start |
| --- | --- |
| A portable clock or animated sign | Draw shapes or import SVG in Studio. Expose a color and animate a rotation with the [expression language](block-api.en.md). |
| A world with independent moving layers | Study [the reef](../content/worlds/reef.cjs), the [railway](../content/worlds/rail.cjs) or [a mixed composition](../content/worlds/mixes.json). These are authoring sources. Players read the assembled archives. |
| A new effect | Use a [particle field](particles.en.md), a [track recipe](imprints.en.md) or an event that changes layer properties. |
| An editing tool | Add [controls or a panel](panels.en.md) and distribute the tool with matching objects in a [collection](collections.en.md). |
| A new kind of procedural drawing | Add an installed JavaScript renderer using the API below. This requires rebuilding the distribution. |

For a portable experiment, open **Конструктор**, choose a blank canvas and add a vector block. Add an event on click, target this block and animate its rotation. Export a `.bayscene`, open it in a second profile and test it before sharing. A `.baypack` can also carry independent objects, character files, panels and events.

## From a file to a frame

1. [studio/blockpack.py](../studio/blockpack.py) checks ZIP members, bounds, manifests, typed controls and dependencies. [studio/collection.py](../studio/collection.py) resolves conflicts and linked IDs across a collection. The manager builds the local catalogue for offline use.
2. [src/core/display.js](../src/core/display.js) resolves the current display. [src/core/host.js](../src/core/host.js) registers trusted renderers, actions and the environment. The installed provider supplies climate, time and defaults.
3. [src/blocks/model.js](../src/blocks/model.js) evaluates conditions, variants, transforms, expressions and event tracks. Timeline scrubbing samples the pose without committing side effects.
4. [src/blocks/composer.js](../src/blocks/composer.js) paints the static prefix once and caches stable runs between animated layers up to a shared pixel budget. A full cache falls back to ordered drawing. Adapters can provide bounds to cull off-screen instances and a cheap `active` predicate to skip inactive effects.
5. The frame loop stops scheduling continuous work for a fully static scene. The clock, input and configuration can wake it. Use `BayComposer.diagnostics` in a local preview to inspect layer counts, cache use and errors.

## Installed modules

Here is a minimal drawing adapter for an installed renderer named `pulse`. The coordinates inside `draw` use the 1920 × 1080 scene space after the instance transform. This example anchors a circle to the middle of the block.

```js
BayEngine.renderer('pulse', {
  animated: true,
  tightBounds: true,
  draw(ctx, entry, seconds) {
    const [x, y, w, h] = entry.block.bounds;
    const r = Math.min(w, h) * (0.32 + 0.1 * Math.sin(seconds * 2));
    ctx.fillStyle = entry.values.tint || '#ffc86b';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, r, 0, 2 * Math.PI);
    ctx.fill();
  },
});
```

Register the source under `content/` in the runtime load order before the app starts. Declare the block, its typed defaults and the renderer in the trusted catalogue. Associate source files with the block as in [modules.py](../content/bay/modules.py). For a standalone renderer, add its ordered dependencies to [runtime.json](../content/runtime.json) and exercise the offline export. See [the train adapter](../content/bay/transport/railway.js) and its [block declarations](../content/bay/transport/catalog.py). A new renderer also needs to pass the server-side renderer checks.

Use `BayEngine.command(name, handler)` for a side effect, `BayEngine.use(hooks)` for lifecycle integration and `BayEngine.connect(provider)` for the installed environment. Register and validate new action arguments on the server and provide an editor before exposing the action to imported scenes. See [actions.js](../content/bay/actions.js), [stage.js](../content/bay/stage.js) and [the Studio slots](../studio/slots.js).

## Trust and packaging

Installed JS runs with the host's privileges. Archived copies of trusted programs are checked against the installed source by [programs.py](../studio/programs.py). Importing an unfamiliar script cannot register a new runtime adapter. Portable objects use validated data, SVG and formulas. Third-party web panels have a separate, opt-in sandbox with named bindings. Enable only panels from trusted authors.

[content/studio.json](../content/studio.json) declares the built-in tools. The loader reads the corresponding packs and assembles their verified modules. The cat, decorations, railway and other Quiet Bay tools live with their respective content. An exported vector-only wallpaper can omit the bay simulation and character library.

Use `npm run build` after changing a trusted source. Check in both the authoring files and the rebuilt archives under `blocks/`. Run `python -B tools/check_generated.py` after staging, then use the [test commands](../README.md#development). The public gallery assembles its on-demand player from the shipped scene archives with `npm run gallery:player`. The release builder uses the Git index. Keep local settings and downloaded assets outside that index.
