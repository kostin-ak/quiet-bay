"""Rebuild Quiet Bay's stock scene and block archives, without reading local profiles."""
from pathlib import Path
from studio.blockpack import pack_block, pack_scene
from .modules import programs_for
from . import events

ROOT = Path(__file__).resolve().parents[2] / "blocks"
LIB = ROOT / "library"
SCENES = ROOT / "templates"
FULL = [0, 0, 1920, 1080]
layers = []
blocks = {}


def archive(path, entry, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    if entry == "block.json":
        if Path(__file__).with_name('sky.py').is_file():
            from . import sky
            if obj['renderer'] in {'sky','stars','aurora','haze','celestial','clouds'}:
                sky.configure(obj)
        if obj['renderer']=='tracks' and (ROOT.parent / 'studio' / 'imprints.py').is_file():
            from studio import imprints
            imprints.configure(obj)
        if obj["renderer"] != "vector":
            obj["programs"] = programs_for(obj)
        data = pack_block(obj)
    else:
        data = pack_scene(obj, blocks)
    if not path.exists() or path.read_bytes() != data:
        path.write_bytes(data)


def slider(key, title, low, high, step, value):
    return value, dict(key=key, type="range", label=title, min=low, max=high, step=step)


def toggle(key, title, value):
    return value, dict(key=key, type="toggle", label=title)


def choice(key, title, options):
    return options[0][0], dict(key=key, type="select", label=title, options=options)


def color(key, title, value):
    return value, dict(key=key, type="color", label=title)


def variant(axis, values, **params):
    return dict(when={axis: values}, set=params)


def add(key, title, group, bounds=FULL, *, phase="land", renderer=None, parent=None,
        params=None, controls=(), rules=(), stock=True, description=None, **placement):
    config = dict(params or {})
    controls = list(controls)
    # Local lighting is applied to the scene palette before painting native shapes.
    # Updating one object's colours never mutates the neighbours' palette.
    if group not in ("widgets", "stories", "actors", "weather", "effects"):
        controls += [slider("exposure", "Освещённость", -1, 1, .01, 0),
                     color("tint", "Оттенок", "#ffc083"), slider("tintMix", "Тонировка", 0, 1, .01, 0)]
    config.update({control["key"]: val for val, control in controls})
    variants = list(rules)
    # An editable response for each axis, even on components with intrinsic weather effects.
    for axis, values, gain, strength in [
        ("time", ["night"], -.022, .96), ("weather", ["storm"], -.038, .95),
        ("season", ["winter"], .018, .99),
    ]:
        if not any(axis in v["when"] for v in variants):
            if "exposure" in config:
                variants.append(variant(axis, values, exposure=gain))
            elif "speed" in config:
                variants.append(variant(axis, values, speed=strength))
            else:
                variants.append(variant(axis, values, opacity=strength))
    obj = dict(version=1, id=key, title=title, group=group, renderer=renderer or key, bounds=bounds,
               phase=phase, order=len(blocks), defaults=config,
               controls=[v[1] for v in controls], variants=variants)
    if description:
        obj["description"] = description
    blocks[key] = obj
    if stock:
        layer = dict(id=key, block=key, **placement)
        if parent:
            layer["parent"] = parent
        layers.append(layer)
    archive(LIB / (key + ".bayblock"), "block.json", obj)


def scene():
    layers.clear()
    blocks.clear()
    speed = slider("speed", "Скорость", 0, 4, .05, 1)
    strength = slider("strength", "Сила", 0, 2, .05, 1)
    hue = lambda key, label, value: color(key, label, value)
    add("sky", "Небосвод", "sky", controls=[
        toggle("customSky", "Собственный градиент", False), hue("high", "Зенит", "#2668af"),
        hue("mid", "Середина", "#71c1dc"), hue("low", "Горизонт", "#ffedbd")],
        rules=[variant("time", ["night"], high="#070f32", mid="#222e68", low="#756cb5"),
               variant("time", ["dusk", "dawn"], high="#382e79", mid="#bd6188", low="#ffb15f"),
               variant("weather", ["storm"], high="#152242", mid="#344272", low="#a9adc3")])
    add("stars", "Созвездия", "sky", [0, 0, 1920, 600], controls=[
        slider("count", "Число звёзд", 0, 900, 1, 370), strength],
        rules=[variant("weather", ["storm", "rain", "snow"], strength=.35),
               variant("season", ["winter"], count=410), variant("time", ["dusk", "dawn"], strength=.7)])
    add("aurora", "Северное сияние", "sky", [0, 0, 1920, 460], controls=[strength, toggle("always", "Каждую ночь", False)])
    add("celestial", "Солнце и луна", "sky", [400, 40, 1120, 500], controls=[strength,
        choice("body", "Светило", [["auto", "По времени"], ["sun", "Солнце"], ["moon", "Луна"]])])
    add("peaks", "Снежные вершины", "hills", [0, 274, 1920, 457])
    add("ridge", "Скалистый хребет", "hills", [0, 350, 1920, 382])
    add("slopes", "Сосновые склоны", "hills", [0, 428, 1920, 304])
    add("valley", "Лощина", "hills", [655, 665, 318, 68])
    add("switchback", "Горный серпантин", "town", [408, 608, 172, 115])
    add("bridge", "Железнодорожный виадук", "town", [592, 600, 433, 126])
    add("foothills", "Предгорья", "hills", [0, 459, 1920, 273])
    add("village", "Деревня у пристани", "town", [1010, 675, 180, 56])
    add("belfry", "Старая колокольня", "town", [1106, 655, 20, 61], parent="village")
    add("lodge", "Дома лесников", "town", [484, 689, 108, 42])
    add("haze", "Дымка в долине", "sky", [0, 450, 1920, 295],
        controls=[strength, toggle("always", "Дымка в ясную погоду", False)])
    add("lake", "Озеро и лёд", "lake", [0, 730, 1920, 350], controls=[
        slider("reflection", "Отражение", 0, 1.8, .05, 1),
        choice("surface", "Поверхность", [["auto", "По погоде"], ["water", "Вода"], ["ice", "Лёд"]])],
        rules=[variant("season", ["winter"], reflection=.9), variant("weather", ["rain", "storm"], reflection=.75)])
    add("west-forest", "Западный ельник", "plants", [-20, 540, 332, 230])
    add("east-forest", "Восточный ельник", "plants", [1374, 506, 581, 259])
    add("inlet", "Скалистая коса", "lake", [0, 606, 510, 180])
    add("cape", "Мыс с валунами", "ground", [970, 710, 950, 370])
    for key, title, x, y, height in [
        ("porch-fir", "Ель у крыльца", 1293, 793, 193), ("path-fir", "Ель у дорожки", 1332, 784, 239),
        ("roof-fir", "Ель за крышей", 1639, 790, 281), ("yard-fir", "Ель у сада", 1706, 801, 219)]:
        add(key, title, "plants", [x-90, y-height, 180, height], renderer="fir",
            params=dict(height=height), controls=[slider("seed", "Форма веток", 0, 99, 1, x % 99)])
    add("cabin", "Дом на берегу", "home", [1320, 582, 325, 227], controls=[
        toggle("customWood", "Свой цвет дерева", False), hue("wood", "Фасад", "#874538"),
        slider("windows", "Свет в окнах", 0, 1.5, .05, 1)], rules=[
            variant("time", ["dawn", "dusk"], windows=.92), variant("weather", ["storm"], windows=1.08)])
    add("footpath", "Тропа от дома", "ground", [1134, 800, 304, 126], parent="cabin")
    add("porch-light", "Свет на снегу", "home", [1310, 756, 310, 93], parent="cabin")
    add("festive-fir", "Праздничная ель", "plants", [1087, 510, 260, 350],
        controls=[choice("festive", "Убранство", [["auto", "По календарю"], ["always", "Нарядная"], ["off", "Обычная"]])])
    add("pier", "Деревянный причал", "lake", [670, 838, 210, 170],
        controls=[hue("wood", "Доски", "#ae714f")])
    add("pier-lamp", "Фонарь на причале", "lake", [811, 810, 36, 44], parent="pier")
    add("bank", "Ближний берег", "ground", [0, 760, 1920, 320])
    add("grasses", "Луговая трава", "plants", [0, 815, 1920, 265], parent="bank")
    add("eggs", "Пасхальные яйца", "holiday", [382, 896, 1206, 162],
        controls=[toggle("always", "Вне праздников", False)])
    add("pumpkins", "Тыквы и декор дома", "holiday", [1120, 581, 535, 351], parent="cabin",
        controls=[toggle("always", "Вне праздников", False)])
    for key, title, bounds in [
        ("observatory", "Обсерватория", [224, 399, 85, 46]),
        ("cablecar", "Канатная дорога", [288, 434, 316, 185]),
        ("lighthouse", "Маяк на мысу", [916, 633, 188, 268]),
        ("firewatch", "Дозорная вышка", [976, 524, 30, 39]),
        ("field", "Дальнее поле", [1037, 830, 102, 32])]:
        add(key, title, "town", bounds)
    add("decorations", "Предметы из профиля", "home", description="Предметы, расставленные во вкладке «Экраны».")
    add("grain", "Фактура бумаги", "effects", controls=[strength])
    # Each tree has its own layer. Native breeze surfaces are retained for the stock desktop.
    for i, (x, y, h, wind_group) in enumerate([
        (385, 906, 232, 0), (293, 903, 382, 0), (158, 888, 530, 0), (51, 924, 742, 1),
        (-45, 973, 592, 1), (1736, 894, 425, 2), (1852, 907, 652, 3), (1945, 967, 780, 3)]):
        w = round(h * .66)
        add("pine-" + str(i+1), "Ель на переднем плане " + str(i+1), "plants", [x - w, y-h, w*2, h],
            renderer="pine", params=dict(height=h, grove=wind_group),
            controls=[slider("seed", "Форма веток", 0, 99, 1, (i*29+42) % 100), strength])
    def motion(key, title, group, bounds=FULL, **opts):
        add(key, title, group, bounds, phase="motion", **opts)
    from .transport.catalog import routes
    routes(add,slider,toggle,choice,color,layers)
    glow = events.clock_lantern()
    glow["order"] = len(blocks)
    blocks[glow["id"]] = glow
    archive(LIB / (glow["id"]+".bayblock"), "block.json", glow)
    layers.append(dict(block=glow["id"], id=glow["id"], parent="belfry", opacity=0))
    motion("brownout", "Перебои света", "effects", [1300, 615, 356, 246], parent="cabin")
    motion("candlelight", "Свет в тыквах", "holiday", [1120, 581, 535, 351], parent="pumpkins")
    motion("trick-or-treat", "За конфетами", "holiday", [1150, 740, 714, 194], parent="pumpkins")
    motion("ghosts", "Летучие мыши и тени", "holiday")
    motion("clouds", "Плывущие облака", "sky", [0, 42, 1920, 415], controls=[strength, speed])
    motion("waves", "Рябь на воде", "lake", [476, 728, 625, 161], parent="lake", controls=[strength,speed])
    motion("house-lights", "Свет окон и гирлянд", "home", [1290, 589, 368, 262], parent="cabin", controls=[strength, speed])
    motion("pier-glow", "Свет фонаря и блики", "lake", [756, 762, 157, 216], parent="pier-lamp", controls=[strength])
    motion("smoke", "Дым из трубы", "home", [1350, 380, 425, 220], parent="cabin",
           controls=[strength, speed, toggle("always", "Топить в тёплую погоду", False)],
           rules=[variant("season", ["winter"], strength=1.15), variant("time", ["night"], strength=.88),
                  variant("weather", ["storm"], strength=.8)])
    motion("ornaments", "Игрушки и подарки", "holiday", [1087, 510, 260, 350], parent="festive-fir", controls=[speed])
    motion("birds", "Стая над долиной", "sky", [0, 105, 1920, 502], controls=[speed])
    motion("perch", "Птица на причале", "lake", [676, 785, 100, 76], parent="pier", controls=[speed])
    motion("shooting-star", "Падающая звезда", "sky", [1040, 0, 460, 264], controls=[speed])
    motion("fireflies", "Светлячки", "effects", [0, 713, 1920, 345], controls=[speed])
    motion("petals", "Весенние лепестки", "effects", [0, 405, 1920, 675], controls=[speed])
    motion("fireworks", "Фейерверки", "holiday", [120, 10, 1780, 512], controls=[speed,toggle("always","Каждый вечер",False)])
    motion("path-snow", "Сугробы у тропы", "ground", [1200, 774, 288, 140], parent="footpath")
    motion("tracks", "Следы и тропинки", "ground", [0, 694, 1920, 386])
    motion("glitter", "Искры на снегу", "effects", [0, 980, 1920, 100], controls=[speed])
    motion("icicles", "Сосульки", "home", [1482, 690, 157, 100], parent="cabin", controls=[speed])
    motion("pollen", "Летняя пыльца", "effects", [1033, 878, 313, 96], controls=[speed])
    motion("orchard", "Сад и листопад", "plants", [1466, 562, 339, 356])
    motion("garden", "Грядки и посадки", "ground", [1388, 765, 236, 190])
    motion("objects", "Предметы историй", "stories", [0, 650, 1920, 430])
    motion("visits", "Визиты между экранами", "stories")
    motion("stories", "Жизнь бухты", "stories", params={
        "bind_train": "bridge", "bind_village": "village", "bind_sunflash": "village",
        "bind_lighthouse": "lighthouse", "bind_observatory": "observatory", "bind_cablecar": "cablecar",
        "bind_firewatch": "firewatch", "bind_searchlight": "firewatch", "bind_harvest": "field",
        "bind_shovel": "footpath", "bind_harvest_plot": "garden", "bind_watering": "garden",
        "bind_weeding": "garden", "bind_sowing": "garden", "bind_feeding": "garden",
        "group_lake": "lake", "group_resident": "cabin",
    }, description="Встроенные и пользовательские маршруты из вкладки «Сценарии».")
    motion("lightning", "Грозовые разряды", "weather")
    motion("rain", "Ливень", "weather", controls=[strength])
    motion("snow", "Снегопад", "weather", controls=[strength])
    motion("flash", "Вспышка над пейзажем", "weather", parent="lightning")
    motion("drifts", "Снежная кромка", "ground", [0, 950, 1920, 130])
    motion("ripples", "Круги от курсора", "lake", [490, 730, 500, 177], parent="lake")
    for right in (False, True):
        add("bush-east" if right else "bush-west", "Кусты справа" if right else "Кусты слева",
            "plants", [1330 if right else -66, 746, 656, 360], phase="front", controls=[strength])
    for key, title, x, y, w, h in [
        ("time", "Часы с секундами", 50, 25, 490, 110), ("date", "Дата", 50, 35, 361, 58),
        ("weather", "Погода", 50, 39, 200, 46), ("spectrum", "Аудиоспектр", 50, 89, 460, 84),
        ("track", "Музыка", 50, 94, 420, 42), ("sun", "Восход и закат", 81, 16, 280, 56),
        ("moon", "Луна", 81, 23, 372, 52), ("wind", "Ветер", 81, 30, 352, 60),
        ("year", "Ход года", 21, 17, 290, 64), ("note", "Надпись", 50, 12, 340, 50),
        ("worldclock", "Вторые часы", 20, 25, 332, 81), ("countdown", "До события", 20, 33, 438, 85),
        ("quotes", "Курсы валют", 20, 41, 410, 88)]:
        add("hud-"+key, title, "widgets", [x*19.2-w/2, y*10.8-h/2, w, h], phase="hud",
            renderer="widget", params=dict(item=key), controls=[toggle("inherit","Из вкладки «Виджеты»",True)])
    for key, title in [
        ("chest","Сундучок"),("mitten","Варежка"),("basket","Корзина"),("lantern","Фонарь"),
        ("snowman","Снеговик"),("flowers","Цветы"),("fire","Костёр"),("box","Ящик"),
        ("birdhouse","Скворечник"),("flag","Флажок"),("carrot","Морковь"),("sled","Санки"),
        ("grill","Мангал"),("table","Столик с самоваром")]:
        animated = key in ("lantern","fire","grill","table","snowman")
        add("prop-"+key, title, "props", [922, 824, 76, 80], renderer="prop", params=dict(item=key),
            phase="motion" if animated else "land", controls=[toggle("on","Включён",True)], stock=False)
    people = {"resident":"Хозяин", "anya":"Аня", "artist":"Художник", "lev":"Лев", "mira":"Мира",
              "max":"Макс", "timur":"Тимур", "vera":"Вера", "batkid":"Вампир", "witchkid":"Ведьмочка"}
    animals = {"badger":"Барсук", "bear":"Медведь", "boar":"Кабан", "cat":"Кот", "deer":"Олень",
               "fox":"Лиса", "hare":"Заяц", "hedgehog":"Ёж", "lynx":"Рысь", "owl":"Сова",
               "raccoon":"Енот", "squirrel":"Белка", "stag":"Олень с рогами", "wolf":"Волк", "woodpecker":"Дятел"}
    for key,title in {**people,**animals}.items():
        add("actor-"+key, title, "actors", [901, 805, 118, 100], renderer="actor",
            phase="motion", params=dict(item=key),
            controls=[speed, toggle("reverse","Смотреть влево",False),
                      choice("action","Действие",[[v,t] for v,t in [
                          ("habit","Повадка"), ("idle","Покой"), ("walk","Шаг"), ("run","Бег"),
                          ("sit","Сидеть"), ("wave","Приветствие"), ("pounce","Прыжок")]])], stock=False)
    archive(SCENES / "bay.bayscene", "scene.json", dict(
        version=1, id="bay", title="Тихая бухта", background="#141d3c", layers=layers, events=events.cues()))
