'use strict';
window.Visitors = (() => {
  let line, oval, polygon;
  const { PI, sin, cos } = Math;
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => {
    const f = clamp(value);
    return f * f * (3 - 2 * f);
  };
  const span = (value, a, b) => ease((value - a) / (b - a));
  const pulse = (value, a, b, c, d) => span(value, a, b) * (1 - span(value, c, d));
  const lerp = (a, b, f) => a + (b - a) * f;
  const actions = {
    visit_fisher: 'Удить и подсачивать рыбу',
    visit_painter: 'Писать бухту акварелью',
    visit_photo: 'Снимать портрет у озера',
    visit_accordion: 'Играть на гармони и хлопать',
    visit_post: 'Передавать и читать письмо',
    visit_baker: 'Разделить свежий хлеб',
    visit_beekeeper: 'Рассматривать соты и пробовать мёд',
    visit_cycle: 'Подкачать велосипедное колесо',
    visit_survey: 'Проверять отметки нивелиром',
    visit_botany: 'Зарисовывать луговой цветок',
    visit_joiner: 'Пригонять доску на козлах',
    visit_stars: 'Наводить телескоп и читать карту',
    visit_potter: 'Осматривать и передавать чашу',
    visit_ranger: 'Измерять снег и записывать глубину',
    visit_clock: 'Настраивать часы и проверять ход',
    visit_weaver: 'Вязать и примерять шарф',
  };

  function quad(c, color, width, x, y, cx, cy, endX, endY) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(cx, cy, endX, endY);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function at(c, x, y, angle, paint) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    paint(c);
    c.restore();
  }
  function handheld(pose, paint) {
    pose.prop = (c, p, x, y) => at(c, x, y - 1, 0, (canvas) => paint(canvas, p));
  }
  function paper(c, p, tilt = 0, map = false) {
    at(c, 0, 0, tilt, (canvas) => {
      polygon(canvas, p.dark, -7, -1, 0, -9, 7, -6, 8, 2, 0, 6, -7, 3);
      polygon(canvas, '#efe5c9', -6, -1, 0, -8, 7, -5.6, 6.8, 1.6, 0, 5, -6, 2.6);
      line(canvas, '#b9a98f', 0.7, 0, -7, 0, 4.0);
      if (map) {
        line(canvas, '#598a91', 0.95, -5, 1, -2.5, -1.5, 1, -0.8, 3, -4.4, 5.5, -4.8);
        line(canvas, '#947c58', 0.68, 2, 1.8, 3, -0.65, 5.25, -0.2);
      } else
        for (let i = 0; i < 3; i++) line(canvas, '#a99780', 0.57, 1.5, -4 + i * 1.75, 5, -3.0 + i * 1.55);
    });
  }
  function envelope(c, p, open = 0) {
    polygon(c, p.dark, -6, -4, 7, -4, 7, 4, -6, 4);
    polygon(c, '#e9dbc1', -5.4, -3.4, 6.4, -3.4, 6.4, 3.4, -5.4, 3.4);
    line(c, '#9d8466', 0.75, -5, -3, 0.5, open ? -8 : 0.6, 6, -3);
    oval(c, '#a55e54', 0.7, 1.2, 1.4, 1.1);
  }
  function tripod(c, p, x, y, height) {
    line(c, p.dark, 2.9, x, y - height + 2, x - 11, y - 0.3);
    line(c, p.dark, 2.6, x, y - height + 2, x + 1.8, y + 0.6);
    line(c, p.wood, 2.65, x, y - height + 2, x + 11, y - 1.8);
    line(c, p.shine, 0.72, x - 6.4, y - height * 0.37, x + 6.05, y - height * 0.42);
    oval(c, p.steel, x, y - height, 3.4, 2.3);
  }
  function board(c, p, x, y, w, h) {
    polygon(
      c,
      p.dark,
      x - w / 2 - 1.5,
      y - h / 2,
      x + w / 2,
      y - h / 2 - 0.8,
      x + w / 2 + 1.5,
      y + h / 2,
      x - w / 2,
      y + h / 2 + 0.8,
    );
    polygon(
      c,
      p.cut,
      x - w / 2,
      y - h / 2 + 1,
      x + w / 2 - 0.8,
      y - h / 2 + 0.35,
      x + w / 2,
      y + h / 2 - 0.3,
      x - w / 2 + 0.5,
      y + h / 2,
    );
  }

  function fishing(c, p, pose, f, age, guest) {
    const cast = pulse(f, 0.035, 0.16, 0.22, 0.36);
    const pull = pulse(f, 0.58, 0.66, 0.74, 0.88);
    const reach = span(f, 0.12, 0.28);
    if (!guest) {
      pose.bend = pull * 0.24;
      pose.hand = [10 + 13 * pull, -20 + 6 * pull];
      if (f > 0.26)
        handheld(pose, (cx, colors) => {
          line(cx, colors.wood, 1.8, -6, -6, 14, 9.5);
          oval(cx, colors.dark, 19.1, 12.4, 7.0, 4.4, 0.25);
          oval(cx, colors.shine + '52', 19.4, 12.2, 6.0, 3.4, 0.25);
          line(cx, colors.shine, 0.62, 15.4, 10, 21.2, 14.1, 22.1, 11.5);
        });
      return;
    }
    const gripX = 11.8 + 1.2 * sin(age * 2.3),
      gripY = -24.2 - pull * 8;
    const tipX = 37 + reach * 15 - cast * 22 - pull * 8;
    const tipY = -48 + cast * -12 - pull * 8;
    const bobX = 45 + reach * 38 - pull * 19;
    const bobY = -7 + (sin(age * 4) + sin(age * 6.1) * pull) * 0.9;
    pose.hand = [gripX, gripY];
    pose.bend = -0.1 * pull + 0.16 * cast;
    quad(c, p.wood, 2.05, gripX - 7.5, gripY + 6, tipX - 11, tipY + 3.5, tipX, tipY);
    quad(c, p.shine, 0.85, tipX, tipY, bobX - 0.6, tipY * 0.44, bobX, bobY);
    oval(c, p.steel, gripX + 5.6, gripY + 2.0, 3.3, 2.8);
    oval(c, '#f3a966', bobX, bobY, 2.35, 2.5);
    if (f > 0.15) {
      const ripple = (age * 1.9) % 1;
      c.save();
      c.globalAlpha *= (1 - ripple) * (0.5 + pull * 0.5);
      line(
        c,
        p.shine,
        1,
        bobX - ripple * 12 - 1,
        bobY + 3,
        bobX,
        bobY + 3.6 + ripple * 2,
        bobX + ripple * 12 + 1,
        bobY + 2.9,
      );
      if (pull > 0.42)
        for (let i = 0; i < 6; i++)
          oval(
            c,
            p.snow,
            bobX + (i - 2.5) * (1 + ripple * 3.0),
            bobY - 10 * ripple * (1 - ripple) * (1 + i * 0.35),
            0.85,
            0.66,
          );
      c.restore();
    }
  }

  function painting(c, p, pose, f, age, guest) {
    if (!guest) {
      const gesture = pulse(f, 0.57, 0.65, 0.79, 0.91);
      pose.bend = 0.11 + 0.1 * gesture;
      pose.hand = [6 + 13 * gesture, -17.5 - 12 * gesture];
      return;
    }
    const reach = pulse(f, 0.07, 0.28, 0.86, 0.96);
    const wet = sin(age * 5.7);
    pose.bend = reach * 0.2;
    pose.hand = [10 + reach * (12 + wet * 2.7), -19 - reach * (12 + wet * 4.5)];
    tripod(c, p, 32, -3.5, 35);
    board(c, p, 31.9, -32.5, 24, 19);
    polygon(c, '#e9e3d3', 21, -41, 42, -40.3, 43, -24.6, 21.2, -23.5);
    if (f > 0.14)
      polygon(c, '#a7b1bf', 22, -32, 28, -37, 31, -34.2, 35.5, -38.3, 41.5, -33.1, 41.5, -29.1, 22, -29.7);
    if (f > 0.31)
      polygon(c, '#83a8a0', 22, -31.0, 29, -34.3, 32, -31.7, 37.5, -33.3, 41.5, -32, 41.5, -24.7, 22, -24.7);
    if (f > 0.54) line(c, '#fdf4cf', 1.04, 24, -28.1, 29, -27.6, 35.2, -28.4, 40.3, -28.2);
    handheld(pose, (cx, colors) => {
      line(cx, colors.bark, 1.55, -2.6, 3, 6.2, -5.4);
      line(cx, '#84a496', 1.65, 6.2, -5.4, 8.0, -7.3);
    });
  }

  function photo(c, p, pose, f, age, guest) {
    const exposure = Math.max(pulse(f, 0.4, 0.405, 0.412, 0.46), pulse(f, 0.72, 0.725, 0.732, 0.79));
    if (!guest) {
      pose.hand = [
        7.5 + sin(age * 2.65) * pulse(f, 0.23, 0.34, 0.84, 0.94) * 7,
        -19 - 13 * pulse(f, 0.23, 0.34, 0.84, 0.94),
      ];
      pose.bend = -0.11 * sin(age * 1.1);
      return;
    }
    const lean = pulse(f, 0.16, 0.33, 0.76, 0.95);
    pose.bend = lean * 0.32;
    pose.hand = [13 + lean * 9, -23 - lean * 10];
    tripod(c, p, 22, -0.1, 37);
    polygon(c, p.dark, 16, -44, 28, -43, 29, -34.1, 16.5, -34.2);
    polygon(c, p.steel, 17.3, -42, 24.3, -41.8, 24.6, -36.3, 17.5, -36.3);
    oval(c, p.dark, 29, -39.05, 4.3, 4.2);
    oval(c, p.shine, 30.5, -39.5, 2.0, 2.15);
    if (exposure > 0) {
      c.save();
      c.globalAlpha *= exposure * 0.8;
      oval(c, '#fff4c5', 32, -39.4, 7.1, 5.6);
      line(c, '#fff9df', 1.35, 22, -39.4, 43, -39.4);
      line(c, '#fff9df', 1.35, 32, -49, 32, -30);
      c.restore();
    }
  }

  function accordion(c, p, pose, f, age, guest) {
    const tune = pulse(f, 0.07, 0.2, 0.83, 0.94);
    if (!guest) {
      const clap = (0.5 + sin(age * 9.9) * 0.5) * tune;
      pose.hand = [10.5 + 7.5 * clap, -22.8 - 4.4 * tune];
      pose.bend = tune * sin(age * 4.9) * 0.105;
      if (clap > 0.85) line(c, p.skin, 2.2, 14, -24, 19, -27, 19.5, -25);
      return;
    }
    const width = 9 + tune * (5 + sin(age * 6.3) * 4.7);
    pose.hand = [11.3 + width * 0.32, -25 + sin(age * 4.6) * tune * 1.4];
    pose.bend = sin(age * 3.15) * 0.1 * tune;
    handheld(pose, (cx, colors) => {
      polygon(cx, colors.dark, -width, -6, width, -5.7, width, 5.9, -width, 6);
      for (let i = 1; i <= 5; i++)
        line(
          cx,
          i % 2 ? '#87514d' : '#d38a71',
          1.2,
          -width + (2 * width * i) / 6,
          -4.8,
          -width + (2 * width * i) / 6 + 0.9,
          4.6,
        );
      polygon(cx, colors.bark, -width - 3.5, -6.2, -width + 2.5, -5.3, -width + 2.7, 5.9, -width - 4, 6.4);
      polygon(cx, colors.dark, width - 3.7, -6.8, width + 3.0, -6.8, width + 4.0, 5.4, width - 3.5, 6.0);
      for (let i = -2; i <= 2; i++) line(cx, colors.snow, 1.1, width - 2.1, i * 1.9, width + 1.1, i * 1.9);
    });
    for (let i = 0; i < 3; i++) {
      const n = (age * 0.76 + i / 3) % 1;
      const x = 15 + i * 11 + 6 * n,
        y = -41 - n * 24;
      c.save();
      c.globalAlpha *= (1 - n) * tune * 0.64;
      oval(c, p.snow, x, y, 1.7, 1.2, -0.42);
      line(c, p.snow, 0.9, x + 1.45, y, x + 1.45, y - 6.8, x + 4.5, y - 5.1);
      c.restore();
    }
  }

  function post(c, p, pose, f, age, guest) {
    const reach = pulse(f, 0.21, 0.43, 0.51, 0.67);
    pose.hand = [9.2 + 15 * reach, -24 + 6 * reach];
    if (guest) {
      line(c, p.leather, 2.25, -3.5, -35, 6.8, -17.8);
      oval(c, p.dark, 5.4, -16.8, 7.8, 6.0);
      polygon(c, p.wood, -1.2, -20.1, 11.5, -19.6, 11.4, -13.4, 6.5, -11.4, -0.65, -13.3);
      oval(c, p.trim, 5.8, -16.6, 1.05, 0.96);
      if (f < 0.47) handheld(pose, (cx) => envelope(cx, p));
    } else if (f >= 0.47) {
      pose.hand[1] -= 4.1 * pulse(f, 0.52, 0.62, 0.87, 0.95);
      handheld(pose, (cx) => (f < 0.59 ? envelope(cx, p, f > 0.54) : paper(cx, p, -0.18)));
      pose.bend = 0.1 * span(f, 0.58, 0.76);
    }
  }

  function bread(c, p, scale = 1, cut = false) {
    c.save();
    c.scale(scale, scale);
    oval(c, '#744631', 0, 0, 10.3, 5.9, -0.06);
    oval(c, '#c4834c', 0, -1.1, 9.5, 4.65, -0.06);
    if (cut) oval(c, '#f1d4a1', 6.7, 0.1, 2.5, 3.5, -0.25);
    for (let i = -1; i <= 1; i++)
      quad(c, p.cut, 1.0, i * 4.0 - 1.1, -5.1, i * 4.0 + 1, -3.25, i * 4.0 - 0.6, -1.9);
    c.restore();
  }
  function bakery(c, p, pose, f, age, guest) {
    const offer = pulse(f, 0.28, 0.45, 0.54, 0.67);
    pose.hand = [9 + offer * 14, -23.6 + offer * 3];
    if (!guest) {
      if (f > 0.49) {
        pose.hand[1] -= 12 * pulse(f, 0.61, 0.69, 0.79, 0.9);
        handheld(pose, (cx) => bread(cx, p, 0.42, true));
      }
      return;
    }
    oval(c, p.dark + '45', 14.7, -0.8, 13.7, 2.8);
    polygon(c, p.bark, 3, -10.9, 26.4, -10.3, 22.7, -1.2, 9.3, 0.3);
    quad(c, p.wood, 2.05, 8, -9.9, 13.4, -27, 22.2, -9.5);
    line(c, p.cut, 1.1, 8.7, -5.3, 14.4, -4.5, 22.3, -5.0);
    handheld(pose, (cx) => bread(cx, p, 0.82, f >= 0.49));
    const steam = (age * 0.9) % 1;
    c.save();
    c.globalAlpha *= (1 - steam) * 0.5;
    quad(
      c,
      p.snow,
      0.9,
      13 + offer * 11,
      -30 - steam * 10,
      8 + offer * 11,
      -37 - steam * 10,
      14 + offer * 11,
      -41 - steam * 10,
    );
    c.restore();
  }

  function beekeeper(c, p, pose, f, age, guest) {
    const inspect = pulse(f, 0.14, 0.31, 0.73, 0.94);
    pose.hand = [11 + 11.0 * inspect, -23.0 - 9.8 * inspect];
    if (!guest) {
      if (f > 0.34)
        handheld(pose, (cx) => {
          polygon(cx, p.dark, -3.4, -4.0, 3.2, -4.0, 4.0, 3.0, -4.0, 3.0);
          polygon(cx, '#d4ac59', -2.6, -2.7, 2.6, -2.7, 2.9, 2.2, -2.9, 2.2);
          line(cx, p.shine, 0.74, -2.4, -4, 2.4, -4.0);
        });
      return;
    }
    board(c, p, 21, -7, 20, 11);
    line(c, p.bark, 1.08, 12, -6.7, 30, -6.7);
    handheld(pose, (cx) => {
      polygon(cx, p.dark, -5.4, -8.2, 7.6, -8.6, 7.8, 5.8, -5.2, 5.8);
      polygon(cx, '#d69b52', -4.2, -6.75, 6.4, -7.2, 6.4, 4.8, -4.1, 4.85);
      for (let i = 0; i < 13; i++)
        oval(
          cx,
          i % 2 ? '#ad703b' : '#f6cd7a',
          -3 + (i % 4) * 2.55,
          -5.1 + Math.floor(i / 4) * 2.95,
          0.95,
          0.78,
        );
    });
    for (let i = 0; i < 4; i++) {
      const x = 28 + sin(age * 6.3 + i * 1.67) * (9 + i * 2);
      const y = -26 - i * 4.4 + cos(age * 5 + i * 2) * 6.1;
      oval(c, p.snow, x, y - 1.5, 1.45, 0.7, -0.25);
      oval(c, p.dark, x, y, 1.8, 0.85);
      line(c, '#e8ba65', 0.95, x, y - 0.65, x, y + 0.6);
    }
  }

  function bicycle(c, p, pose, f, age, guest) {
    const work = pulse(f, 0.1, 0.24, 0.76, 0.88);
    const pump = 0.5 + sin(age * 8.1) * 0.5;
    if (!guest) {
      pose.bend = 0.23 * work;
      pose.hand = [12.5, -24.5 + pump * 8 * work];
      line(c, p.dark, 3.2, 18.3, -0.53, 18.3, -13);
      line(c, p.shine, 1.1, 18.3, -13, 18.3, pose.hand[1] + 0.5);
      line(c, p.dark, 2.3, 13.5, pose.hand[1], 22.3, pose.hand[1]);
      quad(c, p.dark, 1.8, 18.3, -1.2, 33, 3.2, 36, -7.6);
      return;
    }
    pose.bend = 0.32 * work;
    pose.hand = [9.8 + work * 10, -24 + work * 8];
    const spin = span(f, 0.76, 0.94) * 13;
    for (const x of [11.3, 39.2]) {
      oval(c, p.dark, x, -8.1, 8.1, 8.1);
      oval(c, p.shine, x, -8.1, 6.4, 6.4);
      oval(c, p.steel, x, -8.1, 5.72, 5.72);
      for (let i = 0; i < 3; i++) {
        const a = (i * PI) / 3 + spin;
        line(
          c,
          p.dark,
          0.67,
          x + cos(a) * 5.65,
          -8.1 + sin(a) * 5.65,
          x - cos(a) * 5.65,
          -8.1 - sin(a) * 5.65,
        );
      }
    }
    line(c, p.trim, 2.0, 11.2, -8.3, 18.3, -23, 30.0, -20.5, 25.8, -7.6, 11.2, -8.3);
    line(c, p.trim, 2.0, 18.3, -23, 25.8, -7.6, 32.3, -24.2, 39.2, -8.3);
    line(c, p.dark, 1.7, 14, -24, 20.8, -24);
    line(c, p.steel, 1.55, 31.8, -24, 31, -27.9, 36.1, -27.9);
  }

  function survey(c, p, pose, f, age, guest) {
    const sight = pulse(f, 0.21, 0.4, 0.67, 0.86);
    if (!guest) {
      pose.hand = [12, -23.5 - 8 * sight];
      handheld(pose, (cx, colors) => {
        line(cx, colors.steel, 1.9, 1, -21 - 2 * sight, 1, 30 - 8 * sight);
        for (let i = 0; i < 7; i++)
          line(cx, i % 2 ? '#e5ddc6' : '#b26753', 2.7, 1, -19 + i * 5, 1, -16.8 + i * 5);
        polygon(cx, '#e6b07d', 2, -20.2, 12 + sin(age * 4) * 2.7, -18.8, 2, -14.5);
      });
      return;
    }
    pose.bend = sight * 0.34;
    pose.hand = [12 + 9.8 * sight, -21.3 - 14 * sight];
    tripod(c, p, 26.5, -0.4, 39);
    at(c, 26.5, -42, sin(f * PI * 2) * 0.11, (cx) => {
      polygon(cx, p.hat, -9, -3.5, 9.2, -3.5, 11, 2.8, -9.1, 3.4);
      oval(cx, p.dark, 9.2, -0.3, 3.4, 3.55);
      oval(cx, p.shine, 10.2, -0.35, 1.6, 2.2);
      line(cx, p.trim, 1.1, -4.4, -1.8, 3.6, -1.8);
    });
  }

  function botany(c, p, pose, f, age, guest) {
    const explore = pulse(f, 0.14, 0.33, 0.53, 0.69);
    if (!guest) {
      pose.bend = 0.28 * explore;
      pose.hand = [8.9 + 14 * explore, -21.8 + 6.4 * explore];
      if (f > 0.32)
        handheld(pose, (cx, colors) => {
          line(cx, colors.hat, 1.2, -1.6, 3.8, 2.0, -10.0);
          oval(cx, '#779c70', 0.4, -3.3, 2.2, 0.9, 0.58);
          for (let i = 0; i < 4; i++)
            oval(cx, '#e4b982', 2.7 + sin((i * PI) / 2) * 1.45, -10 + cos((i * PI) / 2) * 1.3, 1.25, 1.0);
        });
      return;
    }
    pose.bend = explore * 0.45;
    pose.hand = [12.5 + 9.7 * explore, -23.8 + 13 * explore + sin(age * 8) * (1 - explore)];
    for (let i = 0; i < 4; i++) {
      const x = 21.2 + i * 3.7,
        y = -(i % 3) * 1.9;
      quad(c, '#507153', 1.24, x, y, x - 1.75, y - 7, x + 2.4, y - 10.2);
      oval(c, '#d2aab1', x + 2.25, y - 10.55, 2.2, 1.6, -0.35);
    }
    handheld(pose, (cx, colors) => {
      if (f < 0.52) {
        oval(cx, colors.dark, 3.7, -4.5, 4.55, 4.55);
        oval(cx, colors.shine + '85', 3.7, -4.5, 3.45, 3.45);
        line(cx, colors.trim, 1.15, 0.3, -1.1, -2.7, 2.0);
      } else paper(cx, colors, -0.39, true);
    });
  }

  function joiner(c, p, pose, f, age, guest) {
    const work = pulse(f, 0.08, 0.25, 0.71, 0.88);
    const pull = sin(age * 9.4) * 4.8 * work;
    if (!guest) {
      pose.bend = 0.29 * work;
      pose.hand = [18 + work * 4, -23 + work * 5];
      if (f > 0.75) handheld(pose, (cx, colors) => board(cx, colors, 3.1, -1.6, 14, 3.5));
      return;
    }
    pose.bend = 0.2 + 0.22 * work;
    pose.hand = [16 + pull, -21 + work * 3.8];
    line(c, p.dark, 2.9, 15.2, 0, 18.3, -13, 27.2, -13, 30.7, 0);
    board(c, p, 22.8, -14, 35.5, 4.7);
    line(c, p.bark, 1.02, 8.5, -14.7, 16.8, -13.8, 38.1, -14.4);
    handheld(pose, (cx, colors) => {
      polygon(cx, colors.leather, -4, -2.8, 3.2, -3.6, 4.1, 2.6, -4.6, 2.9);
      polygon(cx, colors.shine, 3.8, -2.3, 16.6, 7, 13.9, 8.0, 3.8, 0.45);
      line(cx, colors.steel, 0.95, 4, 1.2, 6.6, 3.9, 11.2, 5.8, 14.4, 8.2);
    });
    for (let i = 0; i < 8; i++) {
      const dust = (age * 3.7 + i * 0.12) % 1;
      if (work * (1 - dust) > 0.19)
        oval(
          c,
          p.cut,
          22 + dust * (i - 2) * 3.2,
          -13 - sin(PI * dust) * (5 + i) + 11 * dust,
          1.07,
          0.64,
          i * 0.48,
        );
    }
  }

  function astronomy(c, p, pose, f, age, guest) {
    const align = pulse(f, 0.1, 0.29, 0.69, 0.87);
    if (!guest) {
      const point = pulse(f, 0.52, 0.63, 0.73, 0.81);
      pose.hand = [9 + 10 * point, -22 - 16.6 * point];
      pose.bend = -0.09 * point;
      if (point < 0.22)
        handheld(pose, (cx, colors) => {
          paper(cx, colors, -0.31, true);
          for (const [x, y] of [
            [-3, -4],
            [1.9, -5.4],
            [4.1, -2.1],
          ])
            oval(cx, '#776b99', x, y, 0.75, 0.78);
        });
      return;
    }
    pose.bend = 0.32 * align;
    pose.hand = [9 + 10.3 * align, -25 - 7.4 * align];
    tripod(c, p, 23, -1.6, 35);
    at(c, 22.7, -36.3, -0.38 - 0.26 * span(f, 0.15, 0.54) + 0.067 * sin(age * 1.1), (cx) => {
      polygon(cx, p.dark, -14.1, -4, 15, -5, 16.4, 4.3, -14.5, 4.1);
      polygon(cx, p.coatLit, -10.7, -2.45, 12.6, -3.1, 13.4, 2.6, -11.2, 2.9);
      line(cx, p.wood, 2.24, -6.9, -3.6, -6.9, 4.3);
      oval(cx, p.hat, 15.9, -0.1, 2.7, 4.8);
      oval(cx, p.shine, 16.42, -0.31, 1.15, 3.0);
    });
  }

  function bowl(c, p, full = 1) {
    const width = 5.8 + 3.8 * full,
      height = 3.2 + 3.45 * full;
    polygon(
      c,
      '#774c48',
      -width,
      0,
      -width + 2.0,
      height * 0.67,
      -3.7,
      height,
      3.9,
      height,
      width - 1.8,
      height * 0.67,
      width,
      0,
    );
    oval(c, '#bd8f71', 0, 0, width, 2.9);
    oval(c, '#8d5b52', -0.1, -0.03, width - 1.45, 1.8);
    line(c, p.trim, 0.9, -width + 2.5, 2.95, 0, 4.05, width - 2.6, 2.95);
  }
  function pottery(c, p, pose, f, age, guest) {
    const shape = pulse(f, 0.12, 0.27, 0.63, 0.74);
    if (!guest) {
      pose.bend = 0.24 * pulse(f, 0.12, 0.28, 0.67, 0.79);
      pose.hand = [10.3 + 13 * pulse(f, 0.59, 0.71, 0.82, 0.96), -23.3 + 3.2 * shape];
      if (f > 0.73) handheld(pose, (cx, colors) => bowl(cx, colors));
      return;
    }
    pose.bend = 0.29 * shape;
    pose.hand = [12.1 + 10.1 * shape, -22.9 + 5.3 * shape + sin(age * 8) * shape];
    line(c, p.dark, 2.8, 11.4, -1.1, 14.9, -12.2, 23.8, -12.2, 26.9, -1.0);
    oval(c, p.bark, 19.6, -12.6, 10.1, 3.1);
    if (f < 0.68) at(c, 19.3, -18.3, 0, (cx) => bowl(cx, p, 0.12 + span(f, 0.23, 0.62) * 0.88));
    else if (f < 0.74) handheld(pose, (cx, colors) => bowl(cx, colors));
    if (shape > 0.2)
      line(
        c,
        p.trim,
        0.85,
        13.3 + sin(age * 10) * 2,
        -12.3,
        19.6 + sin(age * 10) * 2,
        -11.4,
        23.9 + sin(age * 10) * 2,
        -12.2,
      );
  }

  function ranger(c, p, pose, f, age, guest) {
    const measure = pulse(f, 0.06, 0.29, 0.76, 0.9);
    if (!guest) {
      pose.hand = [12 + sin(age * 10) * pulse(f, 0.55, 0.65, 0.82, 0.92) * 2, -25.5];
      pose.bend = 0.19 * measure;
      handheld(pose, (cx, colors) => paper(cx, colors, -0.27));
      return;
    }
    pose.hand = [12 + 9.6 * measure, -25.7 + 14.5 * measure];
    pose.bend = 0.39 * measure;
    const stakeY = -9.2 + 6.3 * span(f, 0.14, 0.39);
    line(c, p.dark, 3.55, 26.5, stakeY + 3, 26.5, stakeY - 33);
    line(c, p.cut, 2.4, 26.5, stakeY + 2.5, 26.5, stakeY - 32.7);
    for (let i = 0; i < 8; i++)
      line(
        c,
        i % 2 ? p.dark : '#9f6065',
        0.93,
        26,
        stakeY - i * 4,
        28.3 + (i % 3 === 0 ? 2.2 : 0),
        stakeY - i * 4,
      );
    oval(c, p.snow, 27, 0, 8.9, 2.35);
    if (f > 0.43) line(c, p.hat, 1.45, 22.5, stakeY - 8.9, 30.3, stakeY - 8.9);
  }

  function clockmaker(c, p, pose, f, age, guest) {
    const screw = pulse(f, 0.11, 0.24, 0.72, 0.87);
    if (!guest) {
      pose.hand = [9.1 + 11 * screw, -23.5 + 3 * screw];
      pose.bend = 0.14 * screw;
      if (f > 0.36 && f < 0.72)
        handheld(pose, (cx, colors) => {
          line(cx, colors.wood, 1.65, -3.2, 1.1, 4.65, -4.6);
          oval(cx, colors.trim, 5.7, -5.5, 1.85, 1.5);
        });
      return;
    }
    pose.bend = 0.28 * screw;
    pose.hand = [12.4 + 9.1 * screw + sin(age * 9.5) * screw, -23.1 + 4.2 * screw];
    board(c, p, 21, -11.75, 22, 4.5);
    line(c, p.dark, 2.8, 11.8, -0.9, 14.4, -11, 26.6, -11, 29.5, -0.5);
    polygon(c, p.bark, 14.8, -13.85, 15.3, -29.9, 25.6, -32.5, 29.5, -28.6, 29.8, -13.8);
    oval(c, '#f0dfbf', 22.7, -24.75, 5.4, 5.35);
    for (let i = 0; i < 4; i++)
      oval(c, p.wood, 22.7 + sin((i * PI) / 2) * 4.1, -24.75 + cos((i * PI) / 2) * 4.1, 0.5, 0.48);
    const second = f < 0.48 ? -1.4 : age * 6;
    line(c, p.dark, 0.76, 22.7, -24.75, 22.7 + cos(second) * 3.65, -24.75 + sin(second) * 3.65);
    line(c, p.dark, 0.93, 22.7, -24.75, 21.2, -22.8);
    handheld(pose, (cx, colors) => line(cx, colors.steel, 1.32, -2.9, 3.2, 4.2, -2.72));
  }

  function weaver(c, p, pose, f, age, guest) {
    const stitch = pulse(f, 0.12, 0.25, 0.68, 0.83);
    const knot = sin(age * 11.3) * 3.25 * stitch;
    if (!guest) {
      pose.hand = [8.3 + 12 * pulse(f, 0.65, 0.74, 0.9, 0.97), -23.6 - 9.4 * span(f, 0.73, 0.93)];
      if (f > 0.74)
        handheld(pose, (cx, colors) => {
          quad(cx, colors.scarf, 4.8, -6.5, -2.5, 0.7, 5.8, 7.3, 0.24);
          line(cx, colors.trim, 0.72, -2.6, 0.5, -0.65, 2.0, 2, 2.5);
        });
      return;
    }
    const length = 6 + 17 * span(f, 0.16, 0.72);
    pose.hand = [10.8 + 4.2 * stitch, -23.7 + knot];
    oval(c, p.scarf, 18.5, -3.7, 4.15, 3.9, 0.22);
    quad(c, p.trim, 0.75, 17.2, -4.2, 24.2, -7.0, 15.8, -18.3);
    if (f > 0.74) return;
    handheld(pose, (cx, colors) => {
      polygon(cx, colors.scarf, -4.2, 0.5, 5.5, 0.6, 8, length, 0.9, length + 2.4, -1, length * 0.57);
      for (let i = 0; i < 4; i++)
        line(
          cx,
          colors.trim,
          0.7,
          -2 + i * 0.59,
          (i * length) / 4 + 2,
          5.5 + i * 0.82,
          (i * length) / 4 + 3.2,
        );
      line(cx, colors.shine, 1.1, -5, 4.0, 9.7, -5.3 + knot);
      line(cx, colors.wood, 1.0, 7.3, 3.9, -4.5, -4.9 - knot);
    });
  }

  const scenes = {
    visit_fisher: fishing,
    visit_painter: painting,
    visit_photo: photo,
    visit_accordion: accordion,
    visit_post: post,
    visit_baker: bakery,
    visit_beekeeper: beekeeper,
    visit_cycle: bicycle,
    visit_survey: survey,
    visit_botany: botany,
    visit_joiner: joiner,
    visit_stars: astronomy,
    visit_potter: pottery,
    visit_ranger: ranger,
    visit_clock: clockmaker,
    visit_weaver: weaver,
  };

  function draw(c, s, pose, t, person, dt, w) {
    const action = scenes[pose.action];
    if (!Object.hasOwn(scenes, pose.action)) return person.draw(c, pose, t, dt, w);
    if (!line) ({ line, oval, polygon } = Resident);
    const age = Number.isFinite(pose.age) ? Math.max(0, pose.age) : 0;
    const seconds = Number.isFinite(pose.wait) && pose.wait > 0 ? pose.wait : 16;
    const f = clamp(age / seconds),
      direction = pose.direction > 0 ? 1 : -1;
    const local = { ...pose, walking: 0, canNotice: false };
    const scale = pose.scale || 1.09;
    c.save();
    c.globalAlpha *= pose.alpha ?? 1;
    c.translate(pose.x, pose.y);
    c.scale(direction * scale, scale);
    c.lineCap = c.lineJoin = 'round';
    action(c, person.colors, local, f, age, direction < 0);
    c.restore();
    return person.draw(c, local, t, dt, w);
  }

  return { actions, draw };
})();
