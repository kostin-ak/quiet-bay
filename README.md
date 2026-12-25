# Scene Harbor

**English** · [Русский](README.ru.md) · [Interactive gallery](https://kostin-ak.github.io/scene-harbor/) · [Download for Windows](https://github.com/kostin-ak/scene-harbor/releases/latest) · [Creator guide](docs/guide.en.md)

Scene Harbor is a live wallpaper engine and visual editor for Wallpaper Engine. Build a scene from reusable blocks, give its characters something to do, and choose a different world for each display. **Quiet Bay** is the original world, included with six more.

[![Leviathan's rings over an orbital station at dusk](docs/gallery/images/builder/orbit-blue-hour.jpg)](https://kostin-ak.github.io/scene-harbor/?world=orbit&episode=call-courier&light=dusk#world-orbit)

## Try a scene in your browser

Pick an image to start an episode. Switch the light, weather or season, then use **Copy link** to share the result. The [gallery](https://kostin-ak.github.io/scene-harbor/#builder) has 217 stills, seven live worlds and four compositions made by combining their blocks. The player runs on demand with simulated conditions.

| [Dispatch the express](https://kostin-ak.github.io/scene-harbor/?world=rail&episode=green-signal&light=dusk#world-fjord) | [Look inside the tower clock](https://kostin-ak.github.io/scene-harbor/?world=town&episode=show-clockwork#world-town) |
| --- | --- |
| [![Fjord Station](docs/gallery/images/builder/fjord-dusk.jpg)](https://kostin-ak.github.io/scene-harbor/?world=rail&episode=green-signal&light=dusk#world-fjord) | [![Clock Tower Square](docs/gallery/images/builder/town-day.jpg)](https://kostin-ak.github.io/scene-harbor/?world=town&episode=show-clockwork#world-town) |
| [**Wake the cat**](https://kostin-ak.github.io/scene-harbor/?world=attic&episode=cat-wakes#world-attic) | [**Follow the caravan**](https://kostin-ak.github.io/scene-harbor/?world=dunes&episode=caravan#world-dunes) |
| [![The Attic](docs/gallery/images/builder/attic-rain.jpg)](https://kostin-ak.github.io/scene-harbor/?world=attic&episode=cat-wakes#world-attic) | [![The Copper Dunes](docs/gallery/images/builder/dunes-day.jpg)](https://kostin-ak.github.io/scene-harbor/?world=dunes&episode=caravan#world-dunes) |
| [**Signal the jellyfish**](https://kostin-ak.github.io/scene-harbor/?world=reef&episode=flare#world-reef) | [**Join the family at Quiet Bay**](https://kostin-ak.github.io/scene-harbor/?world=bay&episode=family_breakfast#world-bay) |
| [![Lantern Reef](docs/gallery/images/builder/reef-sunlit.jpg)](https://kostin-ak.github.io/scene-harbor/?world=reef&episode=flare#world-reef) | [![Quiet Bay](docs/gallery/images/builder/bay-dusk.jpg)](https://kostin-ak.github.io/scene-harbor/?world=bay&episode=family_breakfast#world-bay) |

## Start building

1. Download **SceneHarbor-*.zip** from [Releases](https://github.com/kostin-ak/scene-harbor/releases/latest) and extract it to a writable folder. Open `studio/studio.html` for an offline preview. For a source checkout, run `python manager.pyw --pack` first.
2. With Python 3.12 installed, run `python manager.pyw`. Studio opens in your browser. The interface currently uses Russian labels. The [English guide](docs/guide.en.md) explains them.
3. Pick a display at the top. Press **B** for the builder, then click the scene title to choose a template or **Чистый холст** (blank canvas). Add a block, drag it into place and try an event on the timeline.
4. Choose **Файлы** (files) to save an editable scene or a standalone Wallpaper Engine ZIP. For the managed desktop installation, use **Применить** (apply) to save your profile and sync it to the wallpaper.

[![Editing a curved railway and two trains in Scene Harbor Studio](docs/images/studio-rail.jpg)](docs/guide.en.md)

### Install on the desktop

On Windows with Wallpaper Engine and Python installed, run the following in PowerShell from the extracted directory. This selects the wallpaper on **monitor 0**.

```powershell
.\install.ps1 -Monitors 0
```

Omit `-Monitors` to apply it to all displays. Use `-Engine 'D:\SteamLibrary\steamapps\common\wallpaper_engine'` for a custom installation. The `-FilesOnly` option updates files without asking Wallpaper Engine to switch wallpapers. The installer recognizes an existing managed QuietBay directory. Keep your original folder and profile when upgrading. See [installation and display setup](docs/guide.en.md#install-on-windows).

### What travels with a project

| File | Contents | Guide |
| --- | --- | --- |
| `.bayblock` | One object or effect, its controls, drawings, formulas and conditional variants | [Block API](docs/block-api.en.md) |
| `.bayevent` | A reusable timeline or story with the layers it needs | [Events and routes](docs/guide.en.md#events-and-routes) |
| `.baychar` | An SVG character, bones, clips, appearance and behavior | [Character design](docs/guide.en.md#design-a-character) |
| `.bayscene` | A composition with its blocks, bindings, events and optional visual settings | [Scene editing](docs/guide.en.md#build-a-scene) |
| `.baypack` | A collection of scenes, blocks, events, characters and Studio panels | [Collections](docs/collections.en.md) · [Panel API](docs/panels.en.md) |

Try [the four gallery studies](https://kostin-ak.github.io/scene-harbor/player/downloads/studies.baypack) in **Паки** (packs). Imported objects use a bounded expression language. Developers can also write trusted rendering modules in JavaScript and build opt-in HTML, CSS and JavaScript panels. See the [extension model](docs/architecture.en.md), [particle fields](docs/particles.en.md) and [footprints and ski tracks](docs/imprints.en.md).

Quiet Bay includes 25 character models, 720 local scenarios and 301 cross-display visits. Its widgets include a clock with seconds and a small audio spectrum. The optional [Windows helper](windows/desktop_lens.pyw) lets you double-click an empty area of the desktop to inspect a detail.

## Privacy and runtime limits

Automatic weather sends the configured coordinates to [Open-Meteo](https://open-meteo.com/) at 15-minute intervals. Choose a manual forecast to stop these requests. Real auroras use NOAA data. Market quotes use Coinbase when enabled. Weather data is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Keep `settings.local.js`, `installation.local.json`, `blocks/local/` and personal character files local. Review text, art, names and character dependencies before sharing an archive. Only run panels and scripts from authors you trust.

Scenes use a 16:9 canvas. Browser tests cover the editor and renderer. Native Wallpaper Engine behavior depends on the display configuration and graphics driver. One crash during a two-screen reload was reported on an earlier version. Its cause is still unknown.

## Development

Use Node.js 24, Python 3.12, PowerShell 7 and Microsoft Edge on Windows. The runtime uses Canvas 2D and JavaScript. Playwright is a development dependency.

```powershell
npm ci
npm run build
npm test
npm run test:python
npm run test:browser
npm run test:studio
npm run test:builder
npm run test:extended
npm run package
```

[Source layout and build flow](docs/architecture.en.md) · [CI](https://github.com/kostin-ak/scene-harbor/actions/workflows/ci.yml) · [Gallery publishing](.github/workflows/gallery.yml)

The packager reads the Git index, including staged changes. It creates a clean release ZIP and a SHA-256 checksum in `dist/`. A version tag matching `package.json` publishes the tested artifacts on GitHub Releases. The gallery workflow publishes only `docs/gallery/`.

## License

Copyright © 2026 [Alex Kostin](https://github.com/kostin-ak). Distributed under [MPL-2.0](LICENSE). See [NOTICE](NOTICE) for attribution and data providers.
