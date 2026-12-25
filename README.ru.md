# Scene Harbor

[English](README.md) · **Русский** · [Галерея](https://kostin-ak.github.io/scene-harbor/?lang=ru) · [Скачать для Windows](https://github.com/kostin-ak/scene-harbor/releases/latest) · [Руководство](docs/guide.ru.md)

Scene Harbor объединяет движок живых обоев и Студию для Wallpaper Engine. Можно собрать свой мир из блоков, придумать занятия для персонажей и задать отдельную композицию для каждого монитора. **«Тихая бухта»** входит в комплект вместе с шестью другими мирами.

[![Орбитальная станция в лучах заката](docs/gallery/images/builder/orbit-blue-hour.jpg)](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=orbit&episode=call-courier&light=dusk#world-orbit)

## Загляните в галерею

Нажмите на картинку, чтобы запустить эпизод. Попробуйте поменять время суток, сезон или погоду. Кнопка «Ссылка» позволит поделиться выбранным вариантом. В [галерее](https://kostin-ak.github.io/scene-harbor/?lang=ru#builder) собраны 217 кадров, семь миров и четыре композиции из блоков разных миров. Проигрыватель загружается по запросу и использует имитацию погоды.

| [Отправить экспресс](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=rail&episode=green-signal&light=dusk#world-fjord) | [Заглянуть в башенные часы](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=town&episode=show-clockwork#world-town) |
| --- | --- |
| [![Полустанок у фьорда](docs/gallery/images/builder/fjord-dusk.jpg)](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=rail&episode=green-signal&light=dusk#world-fjord) | [![Площадь у часовой башни](docs/gallery/images/builder/town-day.jpg)](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=town&episode=show-clockwork#world-town) |
| [**Разбудить кота**](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=attic&episode=cat-wakes#world-attic) | [**Пойти за караваном**](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=dunes&episode=caravan#world-dunes) |
| [![Мансарда](docs/gallery/images/builder/attic-rain.jpg)](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=attic&episode=cat-wakes#world-attic) | [![Медные дюны](docs/gallery/images/builder/dunes-day.jpg)](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=dunes&episode=caravan#world-dunes) |
| [**Подать сигнал медузам**](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=reef&episode=flare#world-reef) | [**Позавтракать на крыльце**](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=bay&episode=family_breakfast#world-bay) |
| [![Фонарный риф](docs/gallery/images/builder/reef-sunlit.jpg)](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=reef&episode=flare#world-reef) | [![Тихая бухта](docs/gallery/images/builder/bay-dusk.jpg)](https://kostin-ak.github.io/scene-harbor/?lang=ru&world=bay&episode=family_breakfast#world-bay) |

## Первый проект

1. Скачайте **SceneHarbor-*.zip** из [последнего выпуска](https://github.com/kostin-ak/scene-harbor/releases/latest) и распакуйте в папку, куда можно записывать файлы. Откройте `studio/studio.html` для просмотра без сети. Если скачали исходники, сначала выполните `python manager.pyw --pack`.
2. Установите Python 3.12 и выполните `python manager.pyw` в папке проекта. Студия откроется в браузере.
3. Выберите экран сверху, нажмите **B** и щёлкните по названию проекта. Выберите один из миров или «Чистый холст». Добавьте блок, перетащите его на место и попробуйте создать событие на шкале времени.
4. В меню **«Файлы»** сохраните редактируемую сцену или экспортируйте обои в ZIP для Wallpaper Engine. Кнопка **«Применить»** сохранит профиль и передаст изменения в установленную копию.

[![Настройка кривой пути для поездов в Студии](docs/images/studio-rail.jpg)](docs/guide.ru.md)

### Установка на рабочий стол

Понадобятся Windows, Wallpaper Engine и Python. Откройте PowerShell в папке проекта. Следующая команда установит обои на **монитор 0**.

```powershell
.\install.ps1 -Monitors 0
```

Без `-Monitors` установщик применит обои ко всем экранам. Если Wallpaper Engine находится в другой папке, укажите её через `-Engine 'D:\SteamLibrary\steamapps\common\wallpaper_engine'`. Параметр `-FilesOnly` обновит файлы без переключения обоев. При обновлении установщик узнает прежнюю папку QuietBay по маркеру. Сохраните свою копию проекта и локальные настройки. Подробнее в [руководстве](docs/guide.ru.md).

### Что можно передать другим

| Файл | Содержимое | Как создать |
| --- | --- | --- |
| `.bayblock` | Объект или эффект, настройки, рисунок, формулы и варианты для разных условий | [API блоков](docs/block-api.ru.md) |
| `.bayevent` | Событие или сценарий вместе с нужными слоями | [События и маршруты](docs/guide.ru.md#события-и-маршруты) |
| `.baychar` | SVG, скелет, движения, внешность и повадки | [Персонажи](docs/guide.ru.md#персонажи-и-пакеты) |
| `.bayscene` | Сцена, её блоки, связи, события и выбранные параметры оформления | [Сборка сцены](docs/guide.ru.md#сборка-сцены) |
| `.baypack` | Набор сцен, блоков, сценариев, персонажей и панелей Студии | [Паки](docs/collections.ru.md) · [Панели](docs/panels.ru.md) |

Попробуйте [скачать четыре этюда из галереи](https://kostin-ak.github.io/scene-harbor/player/downloads/studies.baypack) и открыть архив через «Паки». Для переносимых объектов есть язык формул. Разработчики могут писать модули отрисовки на JavaScript и подключать панели на HTML, CSS и JavaScript с разрешения пользователя. См. [архитектуру](docs/architecture.ru.md), [частицы](docs/particles.ru.md) и [следы](docs/imprints.ru.md).

В «Тихой бухте» есть 25 моделей персонажей, 720 местных сценариев и 301 поездка между экранами. Среди виджетов есть часы с секундами и визуализация звука. [Помощник для Windows](windows/desktop_lens.pyw) позволяет рассмотреть детали по двойному щелчку на свободном месте рабочего стола.

## Данные и ограничения

В автоматическом режиме обои отправляют выбранные координаты в [Open-Meteo](https://open-meteo.com/) каждые 15 минут. Ручной выбор погоды останавливает эти запросы. Для реального северного сияния используются данные NOAA, для включённых котировок данные Coinbase. Данные о погоде распространяются по [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Храните `settings.local.js`, `installation.local.json`, `blocks/local/` и личных персонажей у себя. Перед публикацией проверьте свои надписи, рисунки, имена и состав архива. Разрешайте запуск скриптов и веб-панелей только от авторов, которым доверяете.

Композиции рассчитаны на 16:9. Браузерные тесты проверяют отрисовку и Студию. В Wallpaper Engine результат также зависит от драйвера и конфигурации мониторов. В одной из прежних версий произошёл сбой при перезагрузке обоев на двух экранах. Его причину установить не удалось.

## Разработка

Для сборки и проверок понадобятся Node.js 24, Python 3.12, PowerShell 7 и Microsoft Edge. Движок использует Canvas 2D и JavaScript. Playwright нужен для тестов и галереи.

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

[Структура и сборка](docs/architecture.ru.md) · [Проверки CI](https://github.com/kostin-ak/scene-harbor/actions/workflows/ci.yml) · [Публикация галереи](.github/workflows/gallery.yml)

Упаковщик берёт файлы из индекса Git, включая подготовленные к коммиту изменения. В `dist/` появятся ZIP с чистым профилем и контрольная сумма SHA-256. По тегу с версией из `package.json` проверенная сборка публикуется на GitHub Releases. Для сайта публикуется только содержимое `docs/gallery/`.

## Лицензия

Автор © 2026 [Alex Kostin](https://github.com/kostin-ak). Проект распространяется по [MPL-2.0](LICENSE). Авторство и источники данных указаны в [NOTICE](NOTICE).
