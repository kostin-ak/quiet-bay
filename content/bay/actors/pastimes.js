'use strict';
window.Pastimes = (() => {
  const actions = {
    bottle: 'Выловить бутылку',
    mapRead: 'Развернуть карту',
    dig: 'Раскопать тайник',
    sparkler: 'Зажечь бенгальский огонь',
    stitch: 'Починить варежку',
    whistle: 'Подозвать зверька',
    bubbles: 'Выдувать пузыри',
    paperBoat: 'Пустить кораблик',
    paintCard: 'Рисовать открытку',
    snowToss: 'Бросать снежки',
  };
  function draw(c, s, p, t, person, dt, w) {
    const { oval, line, polygon } = Resident;
    const a = p.age,
      f = a / p.wait,
      k = p.beat,
      h = Math.sin(a * 4),
      act = p.action;
    const low = ['bottle', 'dig', 'paperBoat'].includes(act);
    p.bend = k * (low ? 0.62 + 0.24 * h : act === 'stitch' ? 0.25 : 0);
    p.hand = low ? [18, -16 + h * 4] : [13, -30 + h * 1.4];
    if (['bubbles', 'whistle'].includes(act)) p.hand = [10, -38];
    if (act === 'snowToss') {
      p.bend = 0.6 * Math.max(0, h);
      p.hand = [10 + 9 * Math.cos(a * 4), -29 + h * 19];
    }
    p.prop = (g, pal, x, y) => {
      g.save();
      g.translate(x, y);
      if (act === 'dig') {
        line(g, '#623f2b', 3, -6, -14, 7, 14 - h * 3);
        polygon(g, '#495564', 2, 12, 10, 9, 13, 16, 11, 20, 6, 20);
      } else if (act === 'bottle') {
        line(g, '#846543', 1.3, 0, 0, 17, 10 + 6 * h);
        g.translate(17, 10 + 6 * h);
        g.rotate(0.5);
        line(g, '#276862', 5, 0, 0, 0, 11);
        line(g, '#7bded5', 8, 0, 6, 0, 14);
        line(g, '#f7e7bc', 3, 0, 7, 0, 12);
      } else if (act === 'mapRead' || act === 'paintCard') {
        g.rotate(0.12 * h);
        polygon(g, '#7e6048', -8, 5, -6, -12, 16, -13, 15, 4);
        polygon(g, '#fff1c6', -7, 4, -5, -11, 15, -12, 14, 3);
        if (act === 'mapRead') {
          line(g, '#a9764d', 1, -4, 0, 0, -5, 4, -3, 9, -8);
          line(g, '#bd4635', 1.5, 7, -10, 11, -6);
          line(g, '#bd4635', 1.5, 11, -10, 7, -6);
        } else {
          if (f > 0.18) oval(g, '#e7ab37', 10, -8, 2, 2);
          if (f > 0.34) polygon(g, '#4a787e', -5, 0, 1, -8, 6, -3, 9, -6, 13, 0);
          line(g, '#823724', 1.5, -9, 6, 4 + h * 6, -4);
        }
      } else if (act === 'stitch') {
        oval(g, '#a32136', 3, -1, 5, 6);
        oval(g, '#cf3942', 8, -2, 2.6, 3);
        line(g, '#ffe099', 2, -2, 3, 7, 3);
        line(g, '#c0d9e5', 1, 0, h * 3, 6, -10 + h * 3);
      } else if (act === 'sparkler') {
        line(g, '#54565a', 1.6, 0, 0, 11, -15);
        oval(g, '#ffb84344', 11, -15, 18, 18);
        for (let i = 0; i < 15; i++) {
          const phase = (a * 1.65 + i * 0.246) % 1,
            dx = Math.cos(i * 27),
            dy = Math.sin(i * 27);
          line(
            g,
            i % 2 ? '#fff9c0' : '#ffbc39',
            1.5,
            11 + dx * phase * 13,
            -15 + dy * phase * 13,
            11 + dx * phase * 18,
            -15 + dy * phase * 18 + phase * phase * 4,
          );
        }
      } else if (act === 'bubbles') {
        line(g, '#f9adb3', 1.4, 0, 0, 5, -3);
        g.strokeStyle = '#ffeebe';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(6, -4, 3, 0, 6.29);
        g.stroke();
      } else if (act === 'snowToss') oval(g, '#f1faff', 0, 0, 4, 4);
      g.restore();
    };
    person.draw(c, p, t, dt, w);
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.direction, 1);
    if (act === 'dig')
      for (let i = 0; i < 8; i++) {
        const u = (a * 1.3 + i * 0.135) % 1;
        oval(c, s.ground > 0.3 ? '#e3effc' : '#7b533a', 30 + u * 19, -2 - 13 * Math.sin(u * Math.PI), 2, 1.6);
      }
    if (act === 'bubbles' || act === 'whistle' || act === 'snowToss') {
      const bubbles = act === 'bubbles',
        snow = act === 'snowToss';
      for (let i = 0; i < (bubbles ? 9 : snow ? 1 : 3); i++) {
        const u = (a * (snow ? 0.637 : bubbles ? 0.23 : 0.65) + i * 0.387) % 1;
        c.globalAlpha = k * Math.sin(Math.PI * u);
        const x = 20 + u * (snow ? 154 : 52) + s.crosswind * p.direction * u * 5,
          y = -48 - (snow ? Math.sin(u * Math.PI) * 54 - 20 * u : u * 68) + Math.sin(i * 36 + u * 5) * 6;
        if (snow) {
          oval(c, '#fff', x, y, 4, 4);
          continue;
        }
        const r = bubbles ? 3 + (i % 4) : 2;
        if (bubbles) {
          c.strokeStyle = i % 2 ? '#b1fcff' : '#ffbfed';
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(x, y, r, 0, 6.29);
          c.stroke();
        } else line(c, '#f7d687', 1.5, x, y, x, y - 7, x + 4, y - 5);
        oval(c, '#fffbe0', x - 1, y - 1, 1.6, 1.4);
      }
    }
    if (act === 'paperBoat') {
      const u = Math.max(0, (f - 0.15) / 0.85);
      c.translate(22 + u * 134, -6 - u * 48 + Math.sin(a * 3) * 2);
      c.rotate(0.09 * h);
      line(c, '#dcefff99', 1, -18, 2, 10, 2);
      polygon(c, '#e2b65d', -12, -6, 12, -6, 7, 0, -6, 0);
      polygon(c, '#fff2cc', -5, -6, 1, -16, 6, -6);
    }
    c.restore();
  }
  return { actions, draw };
})();
