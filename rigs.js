'use strict';
// SVG is never attached to the document. Only numeric geometry and solid paint reach Canvas.
window.BayRigs = (() => {
  const models = new Map(),
    errors = [],
    rad = Math.PI / 180;
  const limit = (v, d, min, max) => (Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : d);
  const ok = (test, message) => {
    if (!test) throw Error(message);
  };
  const key = /^[a-z][a-z0-9_-]{0,47}$/;
  const color = (v) => {
    if (v === 'none' || !v) return null;
    ok(/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(v), 'Нужен цвет #RGB или #RRGGBB');
    return v.length === 4 ? v.replace(/[^#]/g, '$&$&') : v;
  };
  function numbers(str, n) {
    const a = (str || '')
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    ok(
      a.length === n && a.every((v) => Number.isFinite(v) && Math.abs(v) <= 4096),
      'Проверьте viewBox и data-pivot',
    );
    return a;
  }
  function parse(svg) {
    ok(
      svg.length <= 131072 && !/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(svg),
      'Недопустимый XML или размер файла',
    );
    const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
    ok(root.localName === 'svg' && !root.querySelector('parsererror'), 'Некорректный SVG');
    const id = root.getAttribute('data-id'),
      name = root.getAttribute('data-name')?.trim();
    ok(
      id && key.test(id) && !(id in Object.prototype),
      'Нужен data-id из строчных латинских букв, цифр, - или _',
    );
    ok(name && name.length <= 48 && !/[<>&"']/u.test(name), 'Укажите простое имя в data-name');
    const [x, y, width, height] = numbers(root.getAttribute('viewBox'), 4);
    ok(width > 0 && height > 0, 'Нужен положительный размер viewBox');
    const profile = JSON.parse(root.querySelector('metadata')?.textContent || '{}');
    ok(profile && typeof profile === 'object' && !Array.isArray(profile), 'В metadata нужен JSON-объект');
    if (profile.habits !== undefined)
      ok(
        Array.isArray(profile.habits) && profile.habits.every((v) => typeof v === 'string' && key.test(v)),
        'Проверьте список habits',
      );
    for (const k of ['speed', 'scale', 'stride', 'period', 'lift', 'swing', 'print', 'alertness'])
      if (profile[k] !== undefined) ok(Number.isFinite(profile[k]), 'В поле ' + k + ' нужно число');
    const bones = new Set();
    let count = 0,
      shapes = 0;
    function read(el, depth, inherited) {
      ok(++count <= 512 && depth < 20, 'Слишком сложная модель');
      const attr = (k) => el.getAttribute(k);
      const tag = el.localName;
      ok(['svg', 'g', 'path', 'ellipse', 'circle', 'rect'].includes(tag), 'Неподдерживаемый элемент ' + tag);
      for (const a of el.attributes)
        ok(
          !/^(on|style$|transform$|href$|xlink:|filter$|mask$|clip-path$)/i.test(a.name),
          'Недопустимый атрибут ' + a.name,
        );
      const bone = attr('data-bone');
      if (bone) {
        ok(
          /^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(bone) && !(bone in Object.prototype),
          'Некорректное имя кости',
        );
        bones.add(bone);
      }
      const pivot = bone ? numbers(attr('data-pivot'), 2) : null;
      const paint = {
        fill: attr('fill') === null ? inherited.fill : color(attr('fill')),
        winter: attr('data-winter') ? color(attr('data-winter')) : attr('fill') ? null : inherited.winter,
        slot: attr('data-slot') || (attr('fill') ? null : inherited.slot),
        stroke: attr('stroke') === null ? inherited.stroke : color(attr('stroke')),
        width: limit(+(attr('stroke-width') ?? inherited.width), 1, 0.01, 32),
      };
      const node = {
        bone,
        pivot,
        rack: attr('data-antlers'),
        style: attr('data-style'),
        weather: attr('data-weather'),
        action: attr('data-action'),
        exclude: attr('data-exclude'),
        breed: attr('data-breed'),
        season: attr('data-season'),
        alpha: limit(+(attr('opacity') ?? 1), 1, 0, 1),
        ...paint,
      };
      if (tag === 'svg' || tag === 'g') {
        node.children = Array.from(el.children)
          .filter((e) => !['metadata', 'title', 'desc'].includes(e.localName))
          .map((e) => read(e, depth + 1, paint));
      } else {
        node.part = shapes++;
        node.offset = attr('data-offset') ? numbers(attr('data-offset'), 2) : null;
        const num = (k) => limit(Number(attr(k)), 0, -4096, 4096);
        if (tag === 'path') {
          ok(/^\s*[Mm]/.test(attr('d')), 'Не задан контур path');
          node.path = new Path2D(attr('d'));
        } else {
          node.path = new Path2D();
          if (tag === 'rect') node.path.rect(num('x'), num('y'), num('width'), num('height'));
          else
            node.path.ellipse(
              num('cx'),
              num('cy'),
              num(tag === 'circle' ? 'r' : 'rx'),
              num(tag === 'circle' ? 'r' : 'ry'),
              0,
              0,
              2 * Math.PI,
            );
        }
      }
      return node;
    }
    const tree = read(root, 0, { fill: '#000000', width: 1 });
    ok(bones.size && shapes, 'Нужны контуры и хотя бы одна кость data-bone');
    const clips = new Map();
    ok(Object.keys(profile.clips || {}).length <= 48, 'Максимум 48 клипов');
    for (const [keyName, clip] of Object.entries(profile.clips || {})) {
      ok(
        key.test(keyName) &&
          typeof clip?.title === 'string' &&
          clip.title.length <= 60 &&
          Number.isFinite(clip.seconds) &&
          clip.seconds >= 0.15 &&
          clip.seconds <= 120,
        'Проверьте длительность и название клипа',
      );
      const channels = new Map();
      for (const [bone, frames] of Object.entries(clip.bones || {})) {
        ok(
          Array.isArray(frames) &&
            frames.length >= 2 &&
            frames.length <= 128 &&
            frames[0][0] === 0 &&
            frames.at(-1)[0] === 1 &&
            frames.every(
              (f, i) =>
                Array.isArray(f) &&
                f.length === 4 &&
                f.every((v) => Number.isFinite(v) && Math.abs(v) <= 4096) &&
                (!i || f[0] > frames[i - 1][0]),
            ),
          'Проверьте ключевые кадры ' + keyName,
        );
        if (bone === 'body' || bones.has(bone)) channels.set(bone, frames);
      }
      if (channels.size) clips.set('clip_' + keyName, { title: clip.title, seconds: clip.seconds, channels });
    }
    return {
      svg,
      clips,
      id,
      name,
      tree,
      bones,
      profile,
      width,
      height,
      x,
      y,
      speed: limit(profile.speed, 85, 10, 450),
    };
  }
  function add(model) {
    ok(!models.has(model.id), 'Такой data-id уже есть в галерее');
    models.set(model.id, model);
  }
  function load(files, revision) {
    models.clear();
    errors.length = 0;
    for (const [file, svg] of Object.entries(files)) {
      try {
        add(parse(svg));
      } catch (e) {
        errors.push(file + ': ' + e.message);
      }
    }
    window.BayRigs.revision = revision;
  }
  const fits = (list, value) => !list || list.split(/[\s,]+/).includes(value);
  function create(model, spec, s) {
    const { profile: p, id, width, height } = model;
    const season = ['winter', 'spring', 'summer', 'autumn'][Math.floor((s.month % 12) / 3)];
    const pet = { ...p.pet, ...(spec.pet || (id === 'cat' && Display.prefs.cat) || {}) };
    const breed = Object.hasOwn(p.breeds || {}, pet.breed) ? pet.breed : 'tabby';
    const colors = { ...p.breeds?.[breed]?.colors, ...pet.colors };
    const activity = limit(pet.activity, 1, 0.5, 1.5);
    const person = p.kind === 'person' || id === 'resident';
    const bird = p.kind === 'bird';
    const outfit = person ? Wardrobe.resolve(s, { ...spec, outfit: { ...p.outfit, ...spec.outfit } }) : {};
    const temper =
      spec.temper && spec.temper !== 'auto'
        ? spec.temper
        : pet.temper && pet.temper !== 'auto'
          ? pet.temper
          : (p.temperament?.[season] ?? p.temper);
    const traits = AnimalYear.traits(p.species || id, s, { ...spec, temper });
    const radius = traits.radius * limit(p.alertness, 1, 0.1, 3);
    const size = limit(spec.size, 1, 0.35, 2) * limit(pet.size, 1, 0.7, 1.35) * limit(p.scale, 1, 0.2, 3);
    const stride = limit(p.stride, 46, 8, 160) * size;
    const gait = limit(p.swing, 24, 0, 70) * rad,
      lift = limit(p.lift, 2, 0, 20);
    const track = limit(p.print, 2.4, 0, 7) * size;
    const period = limit(p.period, 3, 0.4, 30) / activity;
    const tint = (v) => Art.mix(v, s.palette?.[7] || '#263652', 0.04 + (s.night || 0) * 0.54);
    const angles = Object.create(null),
      dots = [],
      links = [];
    const clipPose = Object.create(null);
    for (const clip of model.clips.values())
      for (const bone of clip.channels.keys()) clipPose[bone] = [0, 0, 0];
    function sample(clip, time) {
      const t = spec.inspect ? Math.min(1, time / clip.seconds) : (time / clip.seconds) % 1;
      for (const name in clipPose) {
        const value = clipPose[name],
          frames = clip.channels.get(name);
        if (!frames) {
          value.fill(0);
          continue;
        }
        let i = 1;
        while (i < frames.length - 1 && frames[i][0] < t) i++;
        const a = frames[i - 1],
          b = frames[i];
        const u = (t - a[0]) / (b[0] - a[0]),
          f = u * u * (3 - 2 * u);
        for (let j = 0; j < 3; j++) value[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * f;
      }
      return clipPose;
    }
    let currentAction,
      offsets,
      weight = 0,
      oscillation = 0;
    function compile(n) {
      if (
        !fits(n.breed, breed) ||
        !fits(n.weather, s.kind) ||
        !fits(n.season, season) ||
        !fits(n.style, outfit.style) ||
        (n.rack && (!traits.rack.size || n.rack !== (traits.rack.velvet ? 'velvet' : 'mature')))
      )
        return null;
      const children = n.children?.map(compile).filter(Boolean);
      const override =
        n.slot &&
        (colors[n.slot] || outfit[n.slot] || p.palette?.[season]?.[n.slot] || p.palette?.base?.[n.slot]);
      const fill =
        typeof override === 'string' && /^#[\da-f]{6}$/i.test(override)
          ? tint(override)
          : n.fill && tint(n.winter ? Art.mix(n.fill, n.winter, traits.cold) : n.fill);
      const stroke = n.stroke && tint(n.stroke);
      const [px, py] = n.pivot || [0, 0];
      const wrap = n.bone || n.alpha !== 1 || n.offset;
      return (c, parent) => {
        if (!fits(n.action, currentAction) || (n.exclude && fits(n.exclude, currentAction))) return;
        if (wrap) c.save();
        if (n.offset) c.translate(...n.offset);
        if (n.alpha !== 1) c.globalAlpha *= n.alpha;
        if (n.bone) {
          const offset = offsets?.[n.bone];
          if (offset)
            c.translate(limit(offset[0], 0, -150, 150) * weight, limit(offset[1], 0, -150, 150) * weight);
          const parentMatrix = spec.inspect ? c.getTransform() : null;
          c.translate(px, py);
          c.rotate(
            (angles[n.bone] || 0) +
              (offset
                ? weight * rad * (limit(offset[2], 0, -360, 360) + limit(offset[3], 0, -90, 90) * oscillation)
                : 0),
          );
          spec.inspect?.joint(n.bone, c.getTransform(), parentMatrix);
          if (spec.showBones) {
            const { e, f } = c.getTransform();
            if (parent) links.push([parent.x, parent.y, e, f]);
            parent = { x: e, y: f };
            dots.push(parent);
          }
          c.translate(-px, -py);
        }
        if (children) {
          for (const draw of children) draw(c, parent);
        } else {
          spec.inspect?.shape(n.part, n.path, c.getTransform(), fill, stroke, n.width);
          if (fill) {
            c.fillStyle = fill;
            c.fill(n.path);
          }
          if (stroke) {
            c.strokeStyle = stroke;
            c.lineWidth = n.width;
            c.stroke(n.path);
          }
        }
        if (wrap) c.restore();
      };
    }
    const render = compile(model.tree);
    const motions = Object.entries(p.motion || {}).filter(([name]) => model.bones.has(name));
    let foot = -1;
    return {
      draw(c, state, pose, t, dt = 1 / 60, w) {
        const { x, y, walking = 0, distance = 0, direction = 1, beat = 1, jump = 0 } = pose;
        const habits = p.habits;
        const action =
          pose.action === 'habit' && Array.isArray(habits) && habits.length
            ? habits[(Math.floor(distance / stride) + (s.date?.getHours() || 0)) % habits.length]
            : pose.action;
        currentAction = action;
        const near = !spec.showBones && Interaction.near(x, y - height * size * 0.4, radius);
        const alert = traits.watch(t, dt, near, action === 'look');
        const phase = (distance * 2 * Math.PI) / stride,
          swing = Math.sin(phase) * walking * gait;
        const cycle = (t * 2 * Math.PI) / period;
        const dip =
          (action === 'drink' && !state.frozen ? 1 : action === 'sniff' ? 0.62 : 0) * beat * (1 - alert);
        angles.frontLeg = angles.farBackLeg = angles.farArm = swing;
        angles.backLeg = angles.farFrontLeg = -swing;
        if (person) angles.farArm = -swing;
        angles.arm = action === 'wave' ? (-2.1 + 0.25 * Math.sin(7 * t)) * beat : person ? swing : -swing;
        angles.tail = 0.14 * Math.sin(cycle) + 0.12 * alert;
        angles.ear = 0.24 * alert + 0.23 * Math.max(0, Math.cos(2 * cycle)) ** 12;
        angles.neck = dip * 1.57 - 0.08 * alert;
        angles.head = dip * (model.bones.has('neck') ? -0.83 : 0.74) - 0.19 * alert + 0.049 * Math.sin(cycle);
        angles.wing = walking * 0.95 * Math.sin(t * 16);
        for (const [bone, cfg] of motions) {
          const a = cfg?.[action] ?? cfg?.[walking ? 'walk' : 'idle'] ?? cfg?.all;
          angles[bone] ??= 0;
          if (!Array.isArray(a)) {
            if (
              ![
                'frontLeg',
                'farFrontLeg',
                'backLeg',
                'farBackLeg',
                'head',
                'arm',
                'farArm',
                'wing',
                'tail',
                'neck',
                'ear',
              ].includes(bone)
            )
              angles[bone] = 0;
            continue;
          }
          angles[bone] =
            rad *
            (limit(a[0], 0, -360, 360) +
              limit(a[1], 0, -360, 360) *
                Math.sin(
                  (walking ? phase : cycle) * limit(a[2], 1, 0, 12) + limit(a[3], 0, -360, 360) * rad,
                ) +
              limit(a[4], 0, -180, 180) * alert);
        }
        if (spec.inspect?.neutral) for (const name in angles) angles[name] = 0;
        const clip = model.clips.get(action);
        offsets = clip ? sample(clip, pose.age ?? t) : p.poses?.[action];
        weight = beat;
        oscillation = Math.sin(cycle * 2);
        const step = Math.floor((2 * distance) / stride);
        const ground =
          y > 974 && state.pack > 0.22 && Interaction.surface
            ? Math.max(y - 26, Math.min(y, Interaction.surface(x) - 5))
            : y;
        if (
          track &&
          !bird &&
          spec.canTrack !== false &&
          !pose.onDeck &&
          !jump &&
          walking > 0.25 &&
          foot >= 0 &&
          step !== foot
        )
          w?.track?.(x, ground + (step % 2 ? 2 : -2) * size, pose.angle || 0, track, person);
        foot = step;
        const v = c.bayView;
        if (v && !spec.inspect) {
          const extent = 2 * Math.max(width, height) * size + Math.abs(jump);
          if (
            x < v.left - extent ||
            x > v.right + extent ||
            ground < v.top - extent ||
            ground > v.bottom + extent
          )
            return;
        }
        c.save();
        c.globalAlpha *= pose.alpha ?? 1;
        c.translate(x, ground);
        c.scale(direction * size, size);
        c.lineJoin = c.lineCap = 'round';
        if (!bird) {
          c.fillStyle = '#14223c38';
          c.beginPath();
          c.ellipse(0, 0, width * 0.26, 2.2, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.translate(
          0,
          -jump / size - walking * lift * (bird ? 2 + Math.sin(t * 6) : Math.abs(Math.sin(phase))),
        );
        c.scale(1, 1 + 0.009 * Math.sin(cycle));
        const body = offsets?.body;
        if (body) {
          c.translate(limit(body[0], 0, -150, 150) * weight, limit(body[1], 0, -150, 150) * weight);
          c.rotate(limit(body[2], 0, -90, 90) * weight * rad);
        }
        if (action === 'pounce') {
          const hop = Math.max(0, Math.sin(cycle * 1.7)) * beat;
          c.translate(7 * hop, -12 * hop);
          c.rotate(-0.14 * hop);
          angles.frontLeg = -hop;
          angles.backLeg = hop;
        }
        let origin;
        if (spec.showBones) {
          const m = c.getTransform();
          origin = { x: m.e - m.c * height * 0.36, y: m.f - m.d * height * 0.36 };
        }
        render?.(c, origin);
        if (spec.showBones) {
          c.resetTransform();
          c.lineWidth = 2;
          c.strokeStyle = '#4cffe0';
          c.fillStyle = '#fff2a5';
          for (const [a, b, x, y] of links) {
            c.beginPath();
            c.moveTo(a, b);
            c.lineTo(x, y);
            c.stroke();
          }
          c.strokeStyle = '#172234';
          for (const { x, y } of dots) {
            c.beginPath();
            c.arc(x, y, 4, 0, 7);
            c.fill();
            c.stroke();
          }
          dots.length = links.length = 0;
        }
        c.restore();
      },
    };
  }
  return { models, errors, load, parse, add, create };
})();
