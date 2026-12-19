'use strict';
(() => {
  const left = 615;
  const right = 1000;
  const bridgeLength = right - left;
  const baseScale = 3;
  const padding = 2;
  const height = 15;
  const coach = { express: 33, local: 28, freight: 31, night: 34, steam: 29 };
  const types = Object.keys(coach);
  const sprites = new Map();
  const pick = (values) => values[Math.floor(Math.random() * values.length)];
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function box(c, fill, x, y, w, h) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function shape(c, fill, ...points) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  function oval(c, fill, x, y, rx, ry) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fillStyle = fill;
    c.fill();
  }

  function finish(c, color, width) {
    box(c, color.frame, 0, -2.9, width, 1.8);
    box(c, color.frame, -2.1, -2, 3, 0.8);
    for (const x of [4.3, width - 4.8]) {
      box(c, color.shadow, x - 2, -2.45, 4, 1.65);
      oval(c, color.shadow, x, -1.35, 1.3, 1.35);
      box(c, color.metal, x - 0.6, -1.85, 1.2, 0.55);
    }
  }
  function windows(c, color, width, index, type) {
    const night = type === 'night';
    const express = type === 'express';
    const count = express ? 6 : night ? 5 : 4;
    const first = type === 'local' ? 6.1 : 3.15;
    const gap = (width - first - (night ? 3.4 : 4.5)) / count;
    if (express) box(c, color.shadow, 1.5, -8.5, width - 3, 2.94);
    for (let i = 0; i < count; i++) {
      const x = first + i * gap;
      const lit = (i + index * 3) % (night ? 4 : 6) !== 2;
      box(c, color.shadow, x, -8.6, express ? 3.8 : 3.45, 3.15);
      box(
        c,
        lit ? (night && i % 2 ? color.amber : color.glass) : color.dull,
        x + 0.38,
        -8.22,
        express ? 3 : 2.68,
        2.35,
      );
      if (lit) box(c, color.glint, x + 0.49, -8.21, 0.85, 0.64);
    }
  }
  function passenger(c, color, width, index, type) {
    const lead = index === 0;
    const express = type === 'express';
    const local = type === 'local';
    if (lead && express) {
      shape(
        c,
        color.body,
        0.5,
        -10,
        3,
        -11.45,
        width - 9,
        -11.45,
        width - 4,
        -8.8,
        width,
        -5.8,
        width,
        -3,
        0.5,
        -3,
      );
      shape(c, color.roof, 0.5, -10.1, 3, -11.6, width - 9, -11.6, width - 4.7, -9.15, 1.3, -9.15);
      shape(c, color.shadow, width - 10.8, -9.7, width - 6.5, -9.25, width - 3.4, -6.9, width - 10.8, -6.9);
      box(c, color.dull, width - 9.8, -9.05, 2.7, 1.3);
      box(c, color.trim, 2, -5.3, width - 5.25, 1.13);
      box(c, color.glass, width - 2.1, -5.35, 1.8, 1.02);
    } else {
      shape(
        c,
        color.body,
        0.4,
        -9.35,
        2,
        -11,
        width - 2.7,
        -11,
        width - 0.35,
        -9.2,
        width - 0.35,
        -3.05,
        0.4,
        -3.05,
      );
      box(c, color.roof, 1.65, -11.15, width - 3.45, 1.55);
      box(c, color.trim, 0.7, -5.2, width - 1.4, express ? 1.07 : 0.85);
      if (local) {
        box(c, color.detail, 1.6, -9.35, 3.9, 5.85);
        box(c, color.dull, 2.02, -8.75, 2.88, 2.27);
        box(c, color.shadow, 3.35, -8.81, 0.44, 4.6);
      }
      windows(c, color, width, index, type);
      if (lead) box(c, color.glass, width - 2.5, -5.8, 1.65, 1.14);
    }
  }
  function freight(c, color, width, index) {
    if (!index) {
      box(c, color.body, 0.5, -8.5, width - 2, 5.55);
      box(c, color.detail, width * 0.47, -11.25, width * 0.34, 8.3);
      box(c, color.roof, width * 0.43, -11.65, width * 0.42, 1.17);
      box(c, color.dull, width * 0.56, -9.9, 4.5, 2.5);
      box(c, color.trim, 0.65, -4.8, width - 2.35, 0.92);
      box(c, color.glass, width - 2.5, -7.05, 1.75, 1.1);
    } else if (index % 3 === 1) {
      box(c, color.box, 0.8, -10.6, width - 1.65, 7.7);
      for (let x = 2; x < width - 1; x += 2.8) box(c, color.detail, x, -10.25, 0.64, 6.75);
      box(c, color.trim, 0.8, -10.64, width - 1.65, 0.63);
      box(c, color.metal, width * 0.28, -7.25, 5.2, 1);
    } else if (index % 3 === 2) {
      oval(c, color.shadow, width / 2, -6.63, width * 0.48, 4.01);
      oval(c, color.metal, width / 2, -7.04, width * 0.46, 3.4);
      box(c, color.roof, width * 0.46, -11.25, width * 0.12, 1.15);
      for (const x of [6, width - 7]) box(c, color.detail, x, -9.3, 0.87, 5.1);
    } else {
      shape(
        c,
        color.roof,
        1,
        -8.43,
        5,
        -10.1,
        width * 0.36,
        -9.4,
        width * 0.52,
        -10.2,
        width * 0.73,
        -9.1,
        width - 1,
        -8.4,
      );
      shape(c, color.body, 0.5, -8.4, width - 0.6, -8.4, width - 5, -3, 4.8, -3);
      box(c, color.trim, 0.5, -8.6, width - 1.05, 0.8);
      for (let x = 5; x < width - 4; x += 4.4) box(c, color.detail, x, -7.6, 0.66, 3.6);
    }
  }
  function steam(c, color, width, index) {
    if (!index) {
      box(c, color.frame, 0, -4.15, width - 1, 2.65);
      box(c, color.trim, 1, -4.12, width - 2, 0.96);
      box(c, color.shadow, 0.5, -10.82, 9.25, 7.15);
      box(c, color.roof, 0, -11.7, 10.3, 1.34);
      box(c, color.glass, 3.15, -9.76, 3.35, 2.56);
      box(c, color.detail, 9.5, -8.95, width - 11, 4.9);
      box(c, color.metal, 10.1, -9.08, width - 12.85, 0.82);
      box(c, color.shadow, width - 5.95, -11.7, 2.35, 4.03);
      box(c, color.roof, width - 6.45, -12.35, 3.35, 0.81);
      oval(c, color.glass, width - 1.32, -6.58, 1.07, 0.92);
      for (const x of [7.4, 13, 18.65, 24]) {
        oval(c, color.shadow, x, -2.14, 2.1, 2.14);
        oval(c, color.trim, x, -2.14, 1.24, 1.25);
      }
      box(c, color.metal, 7.25, -2.44, 17.1, 0.52);
    } else if (index === 1) {
      shape(c, color.shadow, 4.5, -8.3, 8, -10.25, 13, -10.25, 19, -8.4, width - 5, -8.4);
      box(c, color.detail, 1.2, -8.35, width - 2.35, 5.39);
      box(c, color.trim, 1.2, -4.25, width - 2.35, 0.7);
    } else {
      passenger(c, color, width, index, 'steam');
    }
  }

  const finishes = {
    express: ['#c14f47', '#e7d9b1', '#762e40', '#df8f82'],
    local: ['#4a8a7b', '#dfc365', '#315c62', '#8dbeb0'],
    freight: ['#9d6c43', '#d8ac67', '#513a3a', '#98594a'],
    night: ['#414e76', '#bf9860', '#25334c', '#627392'],
    steam: ['#7e6041', '#a0523b', '#273539', '#647272'],
  };
  function colors(s, type, paint = finishes[type]) {
    const { mix } = Art;
    const [body, trim, detail, roof] = paint;
    const [ambient, dark, shade, snow] = [s.palette[4], s.palette[5], s.palette[6], s.palette[8]];
    return {
      body: mix(body, dark, 0.21),
      trim: mix(trim, ambient, 0.23),
      detail: mix(detail, dark, 0.28),
      roof: mix(roof, ambient, 0.34),
      shadow: mix('#172031', shade, 0.56),
      frame: mix('#34374b', shade, 0.48),
      box: mix('#a77351', dark, 0.25),
      metal: mix('#a9a49a', ambient, 0.42),
      glass: s.lit > 0.4 ? '#ffdc97' : mix(snow, ambient, 0.34),
      amber: s.lit > 0.4 ? '#ffc06d' : mix('#d6aa76', ambient, 0.42),
      dull: mix('#546270', ambient, 0.45),
      glint: s.lit > 0.4 ? '#fff1b6' : mix(snow, ambient, 0.19),
    };
  }

  function sprite(s, trip, paletteKey, scale = baseScale) {
    const { type, cars, length } = trip;
    const key = `${type}/${cars}/${paletteKey}/${trip.paint}/${scale}`;
    if (key === trip.key) return trip.sprite;
    trip.key = key;
    if (sprites.has(key)) {
      trip.sprite = sprites.get(key);
      return trip.sprite;
    }
    const image = document.createElement('canvas');
    image.width = (length + 2 * padding) * scale;
    image.height = height * scale;
    const c = image.getContext('2d');
    const col = colors(s, type, trip.paint);
    const pitch = coach[type];
    c.setTransform(scale, 0, 0, scale, (length + padding) * scale, 14 * scale);
    for (let i = cars; i >= 0; i--) {
      c.save();
      c.translate(-pitch * (i + 1), 0);
      const width = pitch - 2.1;
      finish(c, col, width);
      if (type === 'freight') freight(c, col, width, i);
      else if (type === 'steam') steam(c, col, width, i);
      else passenger(c, col, width, i, type);
      if (i === cars) box(c, '#a95954', 0.18, -5.9, 1.24, 0.8);
      c.restore();
    }
    if (sprites.size >= 12) sprites.delete(sprites.keys().next().value);
    sprites.set(key, image);
    trip.sprite = image;
    return image;
  }

  function trip(type, cars, direction, speed, delay) {
    return {
      type,
      cars,
      direction,
      speed,
      delay,
      length: (cars + 1) * coach[type],
      level: direction > 0 ? 640 : 635,
    };
  }
  function place(c, train, age) {
    c.translate((train.direction > 0 ? left : right) + train.direction * age * train.speed, train.level);
    c.scale(train.direction, 1);
  }

  function smoke(c, s, train, age) {
    c.save();
    place(c, train, age);
    const tint = Art.mix(s.palette[5], s.palette[8], 0.34);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.22 + (age % 0.22);
      if (a > age) break;
      const dx = -6 - a * (train.speed + 4 - train.direction * (s.crosswind || 0) * 0.35);
      const dy = -12 - 8 * a + Math.cos(a * 6 + age * 2) * a;
      c.globalAlpha = 0.22 * (1 - a / 2);
      oval(c, tint, dx, dy, 1.65 + a * 2.2, 1.35 + a * 1.15);
    }
    c.restore();
  }

  window.Railway = {
    finishes,
    sample(canvas, s, type, paint) {
      const t = trip(type, 3, 1, 1, 0);
      t.paint = paint;
      const image = sprite(s, t, s.palette.slice(4, 9).join('') + (s.lit > 0.4));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(
        image,
        (canvas.width - image.width * 1.25) / 2,
        10,
        image.width * 1.25,
        image.height * 1.25,
      );
    },
  };
  World.register({
    id: 'train',
    group: 'ridge',
    when: (s) => s.kind !== 'fog',
    delay: [3, 10],
    cooldown: [68, 138],
    start() {
      const {
        amount,
        fleet,
        traffic = 'mixed',
        pace,
        trains: models = {},
        pairs = 44,
      } = World.rules('train');
      const selection = Array.isArray(fleet) ? types.filter((type) => fleet.includes(type)) : [];
      const available = selection.length ? selection : types;
      const direction = traffic === 'right' ? 1 : traffic === 'left' ? -1 : Math.random() < 0.5 ? -1 : 1;
      const twin = traffic === 'pair' || (traffic === 'mixed' && Math.random() * 100 < pairs);
      const speed = Number.isFinite(pace) ? clamp(pace, 10, 60) : 23 + Math.random() * 6;

      const count = () =>
        Number.isFinite(amount) ? clamp(Math.round(amount), 1, 9) : 3 + Math.floor(Math.random() * 3);
      const first = pick(available);
      function service(type, dir, delay) {
        const opt = models[type] || {};
        const t = trip(
          type,
          Number.isInteger(opt.cars) ? clamp(opt.cars, 1, 9) : count(),
          dir,
          Number.isFinite(opt.pace) ? clamp(opt.pace, 10, 60) : speed,
          delay,
        );
        if (
          Array.isArray(opt.paint) &&
          opt.paint.length === 4 &&
          opt.paint.every((v) => /^#[a-f0-9]{6}$/i.test(v))
        )
          t.paint = opt.paint;
        return t;
      }
      const trains = [service(first, direction, 0)];
      if (twin) {
        const alternatives = available.filter((type) => type !== first);
        const delay = 0.85 + Math.random() * 0.68;
        trains.push(service(alternatives.length ? pick(alternatives) : first, -direction, delay));
      }
      const duration = Math.max(
        ...trains.map((train) => train.delay + (bridgeLength + train.length + 10) / train.speed),
      );
      trains.sort((a, b) => a.level - b.level);

      return {
        draw(c, s, t) {
          if (t >= duration) return false;
          const v = c.bayView;
          if (v && (v.left > 988 || v.right < 628 || v.top > 642 || v.bottom < 591)) return true;
          const key = s.palette.slice(4, 9).join('') + (s.lit > 0.4);
          c.save();
          c.beginPath();
          c.rect(628, 591, 360, 51);
          c.clip();
          for (const train of trains) {
            const age = t - train.delay;
            if (train.type === 'steam' && age >= 0 && age * train.speed < bridgeLength + 75)
              smoke(c, s, train, age);
          }
          for (const train of trains) {
            const age = t - train.delay;
            if (age < 0 || age * train.speed >= bridgeLength + train.length) continue;
            c.save();
            place(c, train, age);
            c.drawImage(
              sprite(s, train, key, Math.max(baseScale, v?.detail || 0)),
              -train.length - padding,
              -14,
              train.length + 2 * padding,
              height,
            );
            if (s.lit > 0.22) {
              c.globalAlpha *= s.lit * 0.21;
              shape(c, '#ffe0a1', -2, -6.15, 20, -7.1, 30, -2.7, -2, -4.85);
            }
            c.restore();
          }
          c.restore();
          return true;
        },
      };
    },
  });
})();
