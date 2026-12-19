# Quiet Bay user and creator guide

[Project home](../README.md) · [Русская версия](../README.ru.md)

Quiet Bay is a web wallpaper for Wallpaper Engine on Windows. The landscape uses a 16:9 composition. Studio and the wallpaper controls currently use Russian labels. This guide pairs them with English instructions.

## Choose how to run Quiet Bay

Extract the `QuietBay-*.zip` release archive into a writable directory. If you cloned the repository, run `python manager.pyw --pack` first to generate the character library. Use Python 3.12 for the installation and editing steps.

| Goal | How to start |
| --- | --- |
| Try the landscape in a browser | Open `studio/studio.html`. Choose a season, weather preset or holiday. The clock keeps local time. |
| Edit and save scenarios | Run `python manager.pyw` in the project root. Use the browser tab the manager opens. |
| Set the wallpaper | Run the PowerShell installer below with Wallpaper Engine installed. |
| Inspect the desktop scene up close | After installation, run `pythonw windows/desktop_lens.pyw` on Windows. |

The manager uses the Python standard library. It serves Studio on the local loopback interface. Opening `studio/editor.html` directly skips this connection, so saving will fail. A prepared web wallpaper can play without Python.

### Install on Windows

Open PowerShell in the project root. Running the installer without a monitor list applies Quiet Bay to **all connected displays**.

```powershell
.\install.ps1
```

To target only the first display, use `.\install.ps1 -Monitors 0`. To select a different Wallpaper Engine folder, supply `-Engine` followed by the full path to the directory containing `wallpaper64.exe` in quotes.

The installer rebuilds the scenario list and character bundle, copies the runtime to `projects/myprojects/QuietBay` inside Wallpaper Engine and verifies the copied files. It preserves the installed settings on subsequent runs. The hidden marker `.quiet-bay` identifies a managed installation. If the installer reports an unrelated directory, check its contents before choosing a destination.

### Save an edit

1. In Studio, choose **Все экраны** (all screens) or a particular display.
2. Open **Пейзаж** (landscape) and set a persistent option. The selectors under the preview only change what you see in Studio.
3. Click **Применить** (apply). The manager writes `settings.local.js`. A connected installation normally sees changes within five seconds while running. Show the desktop if Wallpaper Engine has paused it.
4. To remove overrides for one section, choose **Наследовать** (inherit) and apply again.

Check the save message. If Studio only saved the source copy, verify the installed destination. With a custom Wallpaper Engine folder, check the installation paths in `manager.pyw` and `windows/desktop_lens.pyw`. Both must point at the managed QuietBay directory. Keep `settings.local.js` private when sharing a project. It can contain your location and monitor preferences.

## Set up your desktop

### Weather and time

In **Место и время** (location and time), set latitude and longitude as decimal degrees. Use negative numbers for south and west. The Windows time zone supplies the clock and calendar. A forced month uses the 15th for the landscape. You can choose a holiday separately.

- **Automatic weather** sends the configured coordinates to [Open-Meteo](https://open-meteo.com/en/docs) every 15 minutes. The first request may use the project defaults before Wallpaper Engine supplies your properties. A temperature marked ≈ comes from the cache. After six hours without fresh data the temperature disappears and the scene falls back to clear weather. A manual weather choice stops updates. Weather data by Open-Meteo, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Северное сияние** (aurora) offers simulation and live conditions. Live mode downloads NOAA's [OVATION map](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast) and Kp data. The location lookup happens locally. Stale map data disables the live effect. Darkness and cloud cover affect both modes.
- **Lake and snow** respond to season and temperature. Use manual ice or water for a particular look. Snowfall covers tracks, rain darkens paths and grass recovers over time. Use **Пейзаж** to tune these effects or clear tracks.

Automatic mode keeps a local journal of tracks, drifts, paths and story progress for each display and location. Preview modes use temporary history. The simulation does not reconstruct events that happened while the computer was off. Clearing embedded browser data can erase world history. Moving a monitor may select another journal.

### Widgets and sound

Open **Виджеты** (widgets) in Studio. Select a widget and drag its frame. Coordinates are percentages measured from the top left to the widget's center. You can also enable **Редактор на рабочем столе** (desktop editor) in Wallpaper Engine, drag widgets directly, then press **Готово** (done) and switch the editor off.

The default layout includes a clock with seconds, date, temperature and audio spectrum. The spectrum fades during silence. Enable audio processing in Wallpaper Engine and check the active playback device. The wallpaper uses the local audio API without requesting microphone access. Track titles require a player that shares media information with Windows.

Use **Вторые часы** for a second time zone. Enter a countdown date as `YYYY-MM-DD`. The optional BTC and ETH widget queries Coinbase for USD spot prices every five minutes while enabled. **Кэш** flags a cached response.

### Camera and interaction

In Studio, scroll over a detail to zoom up to 8×. Drag the background with the left or middle button. Pause first to study a pose. **1:1** restores the overview. Drag panel dividers to resize them, or double-click one to reset it.

On the desktop, enable Wallpaper Engine mouse input and start the optional desktop helper. Double-click empty desktop space to zoom 3.5× around that point. Double-click empty space again to return. Widgets hide during close-ups. Each monitor has its own camera. The scene redraws the visible area while offscreen actors continue their activities.

The Windows helper checks left-button presses against the Explorer desktop. It writes a confirmation timestamp to `lens.local.js` in the installed wallpaper folder. It stores no click locations or file names. Without confirmation, the camera stays put. For automatic startup, add a shortcut to the helper in `shell:startup`. Remove that shortcut to stop future launches.

Try approaching the bird on the pier on a calm day. Moving across open water makes ripples. **Отклик на курсор** switches pointer reactions on or off. Widget editing suspends these reactions.

## Create a story

Open **Сценарии** (scenarios). Search for **Огонёк у дома** to see a resident carry a lantern, or **Художник пишет бухту** to see the painter capture a miniature of the landscape. The painting excludes desktop windows and widgets.

1. Pick **＋ Создать** (create) or use **Копия** (copy) on an existing scene. Use **＋ Персонаж** to add a character. Each scene supports up to eight tracks.
2. Click the landscape to add waypoints. Drag the numbered markers or select their cards below the scene. Other routes appear as dotted lines.
3. Right-click a waypoint to set an action, duration and condition. A zero-second wait creates a pass-through point. The route checks waypoint conditions at the start. A failed check skips the stop. A return journey retraces the route without repeating the actions.
4. In **Условия** (conditions), choose all or any, set the probability, initial delay and cooldown. **Заменить исходные условия** replaces the built-in start check. The animation's own ending rules still apply.
5. Press **Показать** (preview) to bypass the start checks. Free routes support scrubbing. Native scenes play in real time. To test automatic scheduling, return to normal playback.
6. Click **Применить** to save. **Экспорт** and **Импорт** transfer scenarios as JSON. Importing a route creates a copy. Special object settings update the corresponding draft.

### Coordinate the cast

Under **Связи и предметы** (links and objects), choose an earlier track as the partner. You can follow its route, meet at a point, wait for a signal or start after it finishes. Following uses the leader's path. Allow time for pointer reactions and native animation.

For a handoff, give the first character a pickup action and a transfer action. Keep both characters within 105 canvas units for several seconds. Each display stores one instance of each story prop. Decorations placed through **Экраны** are independent and can repeat.

To make a sequel, use **Условия → После какого сценария** and select its predecessor. After that scene completes, the sequel waits for its own weather and time. Once played, it needs another completion. **Самостоятельно** removes the dependency.

### Adjust appearance and activities

| Studio section | What to try |
| --- | --- |
| **Стили** (styles) | Adjust colors and lighting. Name the palette, click **Сохранить**, then apply. |
| **Гардероб** (wardrobe on a human track) | Preview seasonal outfits, rainwear and accessories. |
| **Кот** (cat) | Pick a household pet, coat and temperament for the selected screen. |
| **Участок** (yard) | Preview planting, watering, weeding, harvesting or snow clearing. Adjust snowman settling and melting. |
| **Ёлка** (holiday tree) | Change the lights, baubles, topper, presents and display period. |
| **Горная железная дорога** (mountain railway scenario) | Choose trains and their appearance. |

Restart an animal's preview after changing the month to refresh coat and antler stages. For a winter test, search for **Житель с лопатой** (resident with a shovel). To inspect a power flicker, preview **Перебои света после молнии**. The test flash alone only demonstrates lighting.

## Connect displays

In **Экраны** (screens), drag the monitor rectangles or enter X and Y. This changes travel directions without changing Windows display settings. Use **Хозяин дома** to choose each resident. Each screen can have its own scenery, rules and up to 40 decorations.

Enable visits on both displays. Select a trip in **Сценарий визита** or leave it automatic. Edit the host's scenario library to change the meeting. For Halloween, select the holiday on both screens and try **За конфетами к соседям**. For a holiday table, local residents can fill empty roles.

Visits use a local `BroadcastChannel`. Each wallpaper instance needs a distinct display identity and access to the same browser channel. A paused, closed or isolated instance cannot participate. Active screens still run local stories. Studio previews do not join the channel.

## Design a character

Open **Персонажи** (characters) and select a model. Use **Окрас** (appearance) to select shapes and change colors. In **Скелет** (skeleton), move joints or enter pivot coordinates. In **Анимация** (animation), move the playhead and drag a joint to insert a keyframe. Match the first and last poses for a seamless loop. **Поведение** (behavior) controls stride, speed, sensitivity and habits.

**Сохранить копию** immediately creates a file in `characters/`. Add the new model to a scenario, then apply the profile. Built-in scenes retain native animation by default. Switching the main actor to SVG can convert the scene to a route. Some tool actions use specialized rendering.

### Character exchange format

A version 1 `.baychar` file is an unencrypted ZIP of at most 256 KiB. It contains exactly five root files, each at most 128 KiB. The combined SVG with embedded profile must also fit within 128 KiB.

| File | Contents |
| --- | --- |
| `manifest.json` | Version 1, display name and unique ID matching `[a-z][a-z0-9_-]{0,47}`. |
| `model.svg` | Right-facing shapes anchored at (0, 0). Use groups, paths, circles, ellipses and rectangles with solid hex colors. Apply transforms before export. Use `data-joint` to connect a group to the skeleton. |
| `skeleton.json` | Joint names and rotation pivots in SVG coordinates. Nested groups define the hierarchy. |
| `profile.json` | Kind, motion traits, reactions, habits, palettes and clothing or breeds. |
| `animations.json` | Gait, poses and clips. Bone keyframes use normalized time, X/Y offsets and rotation in degrees. |

Import from the character gallery or place the package in `characters/` before starting Studio. Use a new ID for an independent variant. For standalone SVG examples with `data-bone` and `data-pivot`, see [character sources](../characters/sources/). Rebuild with `python manager.pyw --pack`. The manager generates the JavaScript bundles.

## Extend the simulation

Save this example as `scenarios/shore-beacon.js`. Use a unique ID and group. Only one scene in a group runs at a time.

```js
World.register({
  id: 'shoreBeacon',
  title: 'Shore beacon',
  group: 'beacon',
  condition: 'A clear view at night',
  when: s => s.night > 0.8 && s.kind !== 'fog',
  delay: [10, 30],
  cooldown: [60, 110],
  start() {
    return {
      draw(c, s, age) {
        if (age >= 6) return false;
        c.globalAlpha = Math.sin(Math.PI * age / 6);
        c.fillStyle = '#ffe4ae';
        c.fillRect(570, 720, 4, 2);
      },
    };
  },
});
```

Run `.\tools/sync-scenarios.ps1` before previewing locally. Reinstall to update the desktop copy. Scenario scripts execute as code, so only install trusted files. The canvas uses 1920 × 1080 world coordinates. Time is in seconds. The complete signatures are `start(state, world)` and `draw(context, state, age, dt, world)`. Return `false` to end the scene.

For a new state rule, start with `src/core/state.js`. Static landscape drawing lives in `src/landscape/art.js` and `src/landscape/shore.js`. The animation loop lives in `src/core/app.js`. For a text widget, extend `Layout` in `src/core/schema.js`, call `show` in `src/widgets/widgets.js`, then run `node tools/build.cjs` to regenerate `project.json` and reinstall.

## Keyboard reference

| Keys | Studio action |
| --- | --- |
| F1 | Open command help |
| Ctrl+F | Find a scenario |
| Ctrl+Enter | Start or stop a preview |
| Space | Pause or resume |
| M / Z | Toggle routes / zoom around a point |
| Arrow keys / Shift + arrows | Move a selected point by one / ten units |
| Ctrl+Z / Ctrl+Y | Undo / redo |
| Ctrl+S | Apply the profile |

If animation is expensive, try **Экономное** (economy) and 15 FPS. Quiet Bay respects the lower of its own frame limit and Wallpaper Engine's limit. For a local measurement, run `.\tests\measure.ps1 -Seconds 15 -Runs 3 -ShowDesktop` in PowerShell. This temporarily minimizes windows. Keep the same screens visible when comparing runs.
