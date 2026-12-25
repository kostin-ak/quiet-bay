# Share a collection

[Русский](collections.ru.md) · [Block API](block-api.en.md) · [Web panel tutorial](panels.en.md) · [User guide](guide.en.md)

A `.baypack` can carry several scenes, individual blocks, events and characters in one file. Use it to move a whole project between installations or give someone a few objects with a small settings panel.

## Make a pack in Studio

1. Start `manager.pyw`. In **Конструктор** (builder), open **Паки → Собрать пак**.
2. Select content in **Состав**. For example, choose the stone clock tower and the cat. The current scene starts selected. Clear that selection if you want to share just the two assets.
3. In **Панели** add a panel and a section. Add the tower's **Показывать секунды** switch, **Подсветка** slider and a preset for a favorite brightness. You can mix settings from different blocks in one section.
4. In **Описание** give the pack a title and an ID. The author field is optional. Choose **Скачать .baypack**.

Studio includes blocks used by the selected scenes, events and panels. It finds character models in actor layers, variants, event actions, panel presets and story tracks, including companions. Shared story systems can also bring in the supplied cast. Each model goes into the ZIP once.

If a pack needs models from your own library, Studio lists their names and IDs before download. The list distinguishes manually selected models from dependencies. Choose **Назад к составу** to review your selection or **Включить и скачать** to share the listed models, including drawings, bones, settings and animations. To remove a required model, change the layer, route or panel that uses it, or deselect the corresponding content. If a model changes before download, Studio asks you to review it again.

**Before sharing**, review your selected images, labels, descriptions, formulas and character metadata. The pack carries this material as authored. The exporter omits your monitor layout, live settings file and saved world history.

## Load it on another screen

Open **Паки → Открыть .baypack**. Review the contents and proposed names, then select **Установить**. Identical resources are reused. If an ID belongs to something different, the incoming resource gets a stable suffix. Studio updates references in scenes, events and panels. If the library changed between preview and installation, review the file again.

Installation adds the content to the local library. Select the destination display, open a scene or insert an event from **Паки**, adjust it in **Панели паков** and click **Применить** to update the wallpaper. A standard panel uses a matching layer with the specified ID, the selected matching layer or the first instance, in that order. If there is no instance yet, the standard panel offers to add one. A web panel with an explicit layer ID requires that exact instance. To make a variation, open the collection and choose **Собрать свою версию**.

## Archive reference

`pack.json` lists IDs in UTF-8. Each ID must match its filename and the ID inside that file. Assets are shared at pack level. A nested scene or event contains just its `scene.json` with references to those assets.

| Entry | Contents |
| --- | --- |
| `blocks/<id>.bayblock` | [Block manifest, formulas and assets](block-api.en.md) |
| `characters/<id>.baychar` | SVG, bones, profile and animation clips |
| `scenes/<id>.bayscene` | Template for the scene picker |
| `events/<id>.bayevent` | Scene fragment containing one or more events and their layers |

This minimal `pack.json` uses the shipped `blocks/library/town-clock-tower.bayblock` and `characters/cat.baychar`. Place them in the ZIP at `blocks/town-clock-tower.bayblock` and `characters/cat.baychar`.

```json
{
  "version": 1,
  "id": "evening-square",
  "title": "Evening square",
  "description": "A clock tower and a cat",
  "author": "",
  "blocks": ["town-clock-tower"],
  "characters": ["cat"],
  "scenes": [],
  "events": [],
  "panels": [{
    "id": "tower",
    "title": "Town clock",
    "sections": [{
      "title": "Clock face",
      "items": [
        {"kind": "add", "label": "Add tower", "block": "town-clock-tower"},
        {"kind": "control", "label": "Seconds", "block": "town-clock-tower", "property": "secondsHand"},
        {"kind": "control", "label": "Light", "block": "town-clock-tower", "property": "lampPower"},
        {"kind": "preset", "label": "Lanterns on", "block": "town-clock-tower", "property": "lampPower", "value": 0.9}
      ]
    }]
  }]
}
```

A `control` or `preset` targets a block property. The optional `layer` identifies an instance. You can also target `x`, `y`, `rotation`, `scaleX`, `scaleY`, `opacity` and `visible`. A `preset` supplies one value of the matching type. A `scene` button has a `scene` field, and an `event` button has an `event` field. Both refer to project IDs in the pack.

Use up to 64 characters per ID, or 48 for characters. Start with a lowercase ASCII letter and continue with lowercase letters, digits, hyphens or underscores. Reserved object keys and Windows device names are rejected.

A pack can occupy up to 8 MiB and contain 256 blocks, 96 characters, 32 scenes and 128 event fragments. A pack supports up to 16 panels with 16 sections per panel, 64 controls per section and 512 controls in total. Individual asset and expanded-size limits also apply. Studio verifies copies of shipped script modules against the installed sources. If versions differ, update Studio or rebuild the pack with matching sources.

## Custom HTML panels

The [web panel tutorial](panels.en.md) walks through building, installing and running a small sky-palette panel in Studio. It includes ready-to-load HTML, CSS and JavaScript files, the exact settings for the two bindings, and the consent and runtime limits.

In the **Панели** tab choose **＋ HTML / CSS / JS**. Edit the three files in Studio or select **Из файлов** to load your own. Configure the bindings under **Доступ из JavaScript**. To try it from the previous pack, add this object to the `panels` array in `pack.json` and create the following files inside `panels/illumination/` in the ZIP.

```json
{
  "id": "illumination",
  "title": "Lanterns",
  "web": true,
  "bindings": [{
    "key": "power",
    "label": "Tower light",
    "kind": "control",
    "block": "town-clock-tower",
    "property": "lampPower"
  }]
}
```

`panel.html`

```html
<label>Light <input id="power" type="range" min="0" max="1" step="0.05"></label>
<output></output>
```

`panel.css`

```css
label { display: grid; gap: 8px; }
output { color: #ffcb8e; }
```

`panel.js`

```js
SceneHarbor.bind('power', '#power')
SceneHarbor.onChange(({ power }) => {
  document.querySelector('output').value =
    power == null ? 'Add a tower first' : Math.round(power * 100) + '%'
})
```

All three files must be present in UTF-8. HTML needs content. CSS and JS may be empty. Each file can take up to 96 KiB and all panel sources together up to 768 KiB. A web panel has at most 64 bindings. Each uses the same fields as a standard panel item, plus a unique `key` matching `[A-Za-z_$][A-Za-z0-9_$]{0,63}`. Object keys `constructor`, `prototype` and `__proto__` are reserved.

**Run only code you trust.** Inspect the source and bindings before choosing **Запустить на этот сеанс**. Studio runs the panel in a sandboxed frame after you give permission. Its changes stay in the draft until you apply them. Importing the pack does not start the panel. Web panel sources stay in the Studio library and are excluded from the generated wallpaper scripts.

| Function | Use |
| --- | --- |
| `SceneHarbor.has(key)`, `SceneHarbor.get(key)` | Check availability or read a bound control |
| `SceneHarbor.bind(key, selector)` | Connect an input element to a control and return a function to detach it |
| `SceneHarbor.onChange((values, env) => …)` | Receive snapshots of values and environment data immediately and on changes. Returns an unsubscribe function |
| `SceneHarbor.set(key, value)`, `SceneHarbor.patch(values)` | Change one or more bound controls in the draft |
| `SceneHarbor.invoke(key)` | Apply a preset. Adding a block, opening a scene or inserting an event requires separate confirmation |
| `SceneHarbor.resize(height)` | Request a panel height in pixels, clamped to 80–1600 |

`SceneHarbor.env` supplies the scene's season, weather, time of day, month, decimal hour, ground cover and ice state. Use `SceneHarbor.values` for current bound control values. Keep the keys in JavaScript stable when renaming objects. Studio resolves the target IDs in `bindings` when installing a colliding pack.
