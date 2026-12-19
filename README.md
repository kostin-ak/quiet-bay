# Quiet Bay

**English** · [Русский](README.ru.md) · [Gallery](https://kostin-ak.github.io/quiet-bay/) · [User and creator guide](docs/guide.en.md) · [Downloads](https://github.com/kostin-ak/quiet-bay/releases)

[![Build and release](https://github.com/kostin-ak/quiet-bay/actions/workflows/ci.yml/badge.svg)](https://github.com/kostin-ak/quiet-bay/actions/workflows/ci.yml)
[![License MPL 2.0](https://img.shields.io/badge/license-MPL--2.0-blue)](LICENSE)

A living mountain lake for Wallpaper Engine on Windows. A painter sets up an easel by the water and sketches the view you see. Snow covers yesterday's tracks. Neighbours visit across monitors, and the house lights come on as the sky darkens.

![Quiet Bay on a snowy evening](docs/images/bay.jpg)

## [Gallery · 108 scenes](https://kostin-ak.github.io/quiet-bay/)

[Seasons](https://kostin-ak.github.io/quiet-bay/#seasons) · [Weather](https://kostin-ak.github.io/quiet-bay/#weather) · [Holidays](https://kostin-ak.github.io/quiet-bay/#holidays) · [Stories](https://kostin-ak.github.io/quiet-bay/#stories) · [Wildlife](https://kostin-ak.github.io/quiet-bay/#wildlife) · [The cat](https://kostin-ak.github.io/quiet-bay/#details)

Open a frame for a full-size view. Use the arrow keys or swipe to move between scenes. For offline viewing, open `docs/gallery/index.html`.

| | Dawn | Day | Dusk | Night |
|---|---|---|---|---|
| **Spring** | [![Spring](docs/gallery/images/spring-dawn.jpg)](docs/gallery/images/spring-dawn.jpg) | [![Spring](docs/gallery/images/spring-day.jpg)](docs/gallery/images/spring-day.jpg) | [![Spring](docs/gallery/images/spring-dusk.jpg)](docs/gallery/images/spring-dusk.jpg) | [![Spring](docs/gallery/images/spring-night.jpg)](docs/gallery/images/spring-night.jpg) |
| **Summer** | [![Summer](docs/gallery/images/summer-dawn.jpg)](docs/gallery/images/summer-dawn.jpg) | [![Summer](docs/gallery/images/summer-day.jpg)](docs/gallery/images/summer-day.jpg) | [![Summer](docs/gallery/images/summer-dusk.jpg)](docs/gallery/images/summer-dusk.jpg) | [![Summer](docs/gallery/images/summer-night.jpg)](docs/gallery/images/summer-night.jpg) |
| **Autumn** | [![Autumn](docs/gallery/images/autumn-dawn.jpg)](docs/gallery/images/autumn-dawn.jpg) | [![Autumn](docs/gallery/images/autumn-day.jpg)](docs/gallery/images/autumn-day.jpg) | [![Autumn](docs/gallery/images/autumn-dusk.jpg)](docs/gallery/images/autumn-dusk.jpg) | [![Autumn](docs/gallery/images/autumn-night.jpg)](docs/gallery/images/autumn-night.jpg) |
| **Winter** | [![Winter](docs/gallery/images/winter-dawn.jpg)](docs/gallery/images/winter-dawn.jpg) | [![Winter](docs/gallery/images/winter-day.jpg)](docs/gallery/images/winter-day.jpg) | [![Winter](docs/gallery/images/winter-dusk.jpg)](docs/gallery/images/winter-dusk.jpg) | [![Winter](docs/gallery/images/winter-night.jpg)](docs/gallery/images/winter-night.jpg) |

## Try it

1. Download the **QuietBay-*.zip** archive from [Releases](https://github.com/kostin-ak/quiet-bay/releases) and extract it into a writable folder. If you use a Git checkout or GitHub's source archive, run `python manager.pyw --pack` first.
2. Open **studio/studio.html** in a browser for a quick preview. The UI is currently in Russian. The [English guide](docs/guide.en.md) includes the labels to look for.
3. To edit scenarios, run `python manager.pyw` from that folder. Choose a character, place a route on the landscape and select actions at each stop.

## Install on the desktop

Use Windows, Wallpaper Engine, Python 3.12 and PowerShell. Run the following from the extracted folder to replace the wallpaper on **monitor 0**.

```powershell
.\\install.ps1 -Monitors 0
```

Omit `-Monitors 0` to apply to every display. To select a different installation path, add `-Engine 'D:\\SteamLibrary\\steamapps\\common\\wallpaper_engine'`. Studio live sync and the optional desktop zoom helper currently target `C:\\Program Files\\Wallpaper Engine`. For a custom path, save the Studio profile before the first install. To restore other wallpapers, select them in Wallpaper Engine.

### Zoom in

![A close view of a bird and the bridge reflected in the lake](docs/images/pier.png)

Scroll over the scene in Studio to zoom up to 8×. Drag the background to pan, including while paused. On the desktop, the optional `pythonw windows/desktop_lens.pyw` helper checks double clicks on empty space using Windows accessibility information. It writes a timestamp to the installed wallpaper directory. No network listener is needed. Double click to zoom 3.5× and again to return.

## What you can change

| Area | Examples |
| --- | --- |
| Landscape | Season, weather, lake ice, lighting, simulated or NOAA-based auroras |
| People and wildlife | 25 bundled characters, seasonal outfits, SVG skeletons, animation clips and cat breeds |
| Stories | 720 local scenarios and 301 trips between displays, with multi-character routes, actions and conditions |
| Displays | Independent layouts, residents and objects, mirrored views and neighbour visits |
| Widgets | Clock with seconds, audio spectrum, weather, media and optional market quotes |

### Data and privacy

Automatic weather sends the selected coordinates to [Open-Meteo](https://open-meteo.com/) every 15 minutes. The initial default is central Omsk. Choose a manual weather preset to stop updates. Real auroras use the public NOAA forecast. Optional quotes use Coinbase. Weather data is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Studio saves local settings to `settings.local.js`. The wallpaper keeps world history in browser storage. Share a clean release archive to keep your personal profile private.

## Project layout

| Directory | Contents |
| --- | --- |
| [src](src/) | Core loop, landscape, weather, actors, persistent world and widgets |
| [scenarios](scenarios/) | Local stories and cross-display visits |
| [studio](studio/) | Scenario editor, character designer and settings panels |
| [characters](characters/) | Character packs and editable SVG sources |
| [windows](windows/) | Optional desktop hit testing and zoom helper |
| [tools](tools/) | Manifest generation, scenario discovery and release packaging |
| [tests](tests/) | Unit tests, browser checks and Windows performance measurements |
| [docs](docs/) | User guide and sample scenes |

Wallpaper Engine opens `project.json` and `index.html` at the root. Use `manager.pyw` for Studio and `install.ps1` to apply the wallpaper.

## Development

Use Node.js 24, npm, Python 3.12, PowerShell 7 and Microsoft Edge on Windows. The wallpaper itself uses Canvas 2D and plain JavaScript. Playwright is a development dependency.

```powershell
npm ci
npm run build
npm test
npm run test:browser
npm run test:studio
npm run package
```

The build regenerates the Wallpaper Engine manifest, character bundles and scenario script list. The package command uses the Git index, including staged changes, and creates a ZIP with blank settings and a SHA-256 checksum in `dist/`. Newly imported character files are ignored by default. Review and explicitly stage any new public models.

[GitHub Actions](https://github.com/kostin-ak/quiet-bay/actions/workflows/ci.yml) checks main and pull requests on Windows. A manual run adds extended playback tests. To release, match the version in both npm manifests and push a tag such as `v0.1.0`. Only a successful tag build can publish the ZIP and checksum to GitHub Releases. Nothing is uploaded to Steam Workshop.

### Known limitations

The landscape is composed for 16:9. CI exercises browser rendering and Studio. It cannot validate the native Wallpaper Engine process, physical multi-monitor setups or graphics drivers. One native crash was observed during development after reloading two displays. The trigger has not been established.

## License

Copyright © 2026 [Alex Kostin](https://github.com/kostin-ak). Distributed under the [Mozilla Public License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution and external data providers.

Rebuild the gallery with `npm run gallery`. Scene selection, camera positions and timestamps are in [tools/gallery-scenes.cjs](tools/gallery-scenes.cjs). GitHub Pages publishes only `docs/gallery/`.
