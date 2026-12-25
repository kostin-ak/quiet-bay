# Build a web panel for Studio

New panels use the `SceneHarbor` API. Earlier panels can still use `QuietBay` as an alias.

[Русский](panels.ru.md) · [Collection format](collections.en.md)

This example changes the sky palette in a scene draft. It uses two bindings on the shipped **Небосвод** block (`sky`). The drop-down chooses a palette, the slider mixes it with the original sky, and the **Медный свет · 100%** button sets both values in one request.

## Build and try it in Studio

1. In **Конструктор**, open the stock **Тихая бухта** scene or use another scene with an unlocked **Небосвод** layer.
2. Choose **Паки → Собрать пак**. On **1 · Состав**, click **Снять** while viewing **Сцены** to share only the panel and its required block. Studio automatically includes `sky` once you bind to it. Keep the scene selected if you also want to include it in the pack.
3. In **2 · Панели**, click **＋ HTML / CSS / JS**. Set **Заголовок** to `Палитра неба`. Click **Из файлов** and select [panel.html](examples/panel/panel.html), [panel.css](examples/panel/panel.css), and [panel.js](examples/panel/panel.js) together. You can also paste them into their tabs.
4. Under **Доступ из JavaScript**, edit the existing row and click **＋ Элемент** for the second. Set the block and property first, then enter the key. Leave **Слой** at **Выбранный или первый** for both.

   | Key | Type | Block | Property |
   | --- | --- | --- | --- |
   | `palette` | **Настройка** | **Небосвод** (`sky`) | **Палитра неба** (`skyPalette`) |
   | `mix` | **Настройка** | **Небосвод** (`sky`) | **Доля выбранной палитры** (`skyMix`) |

5. In **3 · Описание**, set the pack name to `Пробная панель неба` and the ID to `sky-panel-demo`. Click **Скачать .baypack**. Go back to **Паки → Открыть .baypack**, select the file, review the source and click **Установить**.
6. Open **Панель · Палитра неба** from the pack library or select it in **Панели паков**. Expand **Исходные файлы** and review **Привязки**. Click **Запустить на этот сеанс**.
7. Select **Ледниковый воздух** and move the slider to 40%. The preview blends that palette with the original sky. Click **Медный свет · 100%** to switch palettes and bring the mix back to full strength. With **Погода и местное время** selected, the sky uses its natural palette. When finished, click **Остановить панель** or reach it with Tab and press Enter. Click **Применить** only to save the draft to the selected wallpaper.

If the fields are disabled, return to **К слоям** and check that the active scene contains an unlocked `sky` layer. When a binding names a specific layer, its ID must refer to an instance of the same block in the current scene.

## Files and bindings

If you assemble the archive by hand, use this panel record inside the `panels` array of `pack.json`. The [source files](examples/panel/) go under `panels/sky-demo/`. The `id` determines that folder name. Include the `sky` block in the pack's `blocks` list and its archive at `blocks/sky.bayblock`.

```json
{
  "id": "sky-demo",
  "title": "Палитра неба",
  "web": true,
  "bindings": [
    { "key": "palette", "label": "Палитра неба", "kind": "control", "block": "sky", "property": "skyPalette" },
    { "key": "mix", "label": "Доля выбранной палитры", "kind": "control", "block": "sky", "property": "skyMix" }
  ]
}
```

The [binding array](examples/panel/bindings.json) uses the same keys as the JavaScript. `SceneHarbor.bind('palette', '#palette')` sends the select's string value. `SceneHarbor.bind('mix', '#mix')` reads a numeric range value. The button calls `SceneHarbor.patch({ palette: 'copper', mix: 1 })`. Studio checks both entries before accepting the changes. `SceneHarbor.onChange((values, env) => ...)` runs immediately with the current snapshot and again after host updates. Use the returned function to unsubscribe when managing temporary listeners.

`bind` reads a boolean from a checkbox, a number from a range or number input, and a string from other inputs. For a select bound to numeric or boolean options, convert the value to the exact option type and call `SceneHarbor.set` yourself. Write to a binding declared as `control`. For a binding of kind `preset`, use `SceneHarbor.invoke(key)` to apply its declared value. Bindings of kind `add`, `scene`, and `event` also use `invoke` and display **Выполнить** or **Отмена** in Studio before acting. `SceneHarbor.has(key)` reports availability, while `SceneHarbor.values` and `SceneHarbor.get(key)` expose the current bound control values.

A range value must be finite and inside the declared minimum and maximum. A color value uses `#RRGGBB` or `#RRGGBBAA`. Text controls accept up to 1,024 characters. If any value in a `patch` fails validation, Studio rejects that entire request.

## Consent and limits

- Studio saves the source during installation. A user reviews the code and bindings, then grants permission by clicking **Запустить на этот сеанс**. The permission belongs to that loaded panel in that Studio session. **Остановить панель** revokes it and removes the frame. Edits already accepted remain in the draft.
- Panel JavaScript runs in an iframe with `sandbox="allow-scripts"` and an opaque origin. Studio sends bound control values and scene context through a private message port. Scene context includes `season`, `weather`, `time`, `month`, `hours`, `ground`, and `frozen`. When the celestial layer is available it can also include `skyNight`, `skyDusk`, `skyCloud`, `lunarPhase`, `sunPercentX`, `sunPercentY`, `moonPercentX`, and `moonPercentY`. These are preview values, not the live settings file. The panel receives no full scene, profile, Studio token or server URL.
- The frame's content policy blocks network connections and remote scripts, styles, images and fonts. It permits inline JavaScript and CSS, `data:` or `blob:` images, and `data:` fonts. Put executable code in `panel.js`. Studio removes scripts and inline event attributes from the HTML fragment, blocks link clicks and form submissions, and stops the panel if its frame navigates. Permission to run the panel does not give it access to the parent document, camera, microphone, location or clipboard.
- Each of `panel.html`, `panel.css`, and `panel.js` is a UTF-8 file of up to 96 KiB. HTML must contain markup. The pack may contain up to 768 KiB of panel files and up to 64 bindings per web panel. Keys must be unique within a panel and match `[A-Za-z_$][A-Za-z0-9_$]{0,63}`. `constructor`, `prototype`, and `__proto__` are reserved.
- Studio batches edits in 40 ms intervals, stops a panel that sends more than 240 messages in its one-second rate window, and limits `SceneHarbor.resize(height)` to 80–1600 pixels. Panel files are used by Studio and excluded from the generated wallpaper scripts.
