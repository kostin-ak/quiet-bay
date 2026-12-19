'use strict';
const Haunted = (() => {
  const { sin, cos, PI } = Math;
  const clamp = (x) => Math.max(0, Math.min(1, x));

  // The wing tips lead the scalloped membrane by a fraction of a beat.
  function bat(c, x, y, scale, bank, beat) {
    const tip = 10 * sin(beat);
    const elbow = 6 * sin(beat + 0.6) - 2;
    const spread = 14 - Math.abs(tip) * 0.44;
    c.save();
    c.translate(x, y);
    c.rotate(bank);
    c.scale(scale, scale);
    c.beginPath();
    c.moveTo(-2, -4);
    c.lineTo(0, -2);
    c.lineTo(2, -4);
    c.lineTo(1.6, 1);
    c.lineTo(0, 4);
    c.lineTo(-1.6, 1);
    c.closePath();
    for (let side = -1; side <= 1; side += 2) {
      c.moveTo(side, -1);
      c.quadraticCurveTo(5 * side, elbow - 3, 7 * side, elbow);
      c.lineTo(spread * side, tip);
      c.quadraticCurveTo(9 * side, tip * 0.7, 8 * side, elbow * 0.6 + 3);
      c.quadraticCurveTo(6 * side, elbow * 0.4, 4 * side, 4 + tip * 0.22);
      c.lineTo(side, 2);
      c.closePath();
    }
    c.fill();
    c.restore();
  }

  function flight(c, t) {
    const pass = Math.floor(t / 34);
    const dir = pass % 2 ? 1 : -1;
    const elapsed = t % 34;
    if (elapsed > 20) return;
    c.fillStyle = '#130f24';
    for (let i = 0; i < 5 + (pass % 3); i++) {
      const age = elapsed - i * 0.38;
      const phase = i * 13.7 + pass * 4.3;
      const u = age / (15 + sin(phase));
      if (u < 0 || u > 1) continue;
      const x = 960 + dir * (2020 * u - 1010 + 14 * sin(phase + age * 2));
      const y =
        508 + 36 * cos(phase) + 20 * sin(age * 2.6 + phase) + 62 * cos(u * 4 * PI) + (dir > 0 ? 79 : 0);
      bat(
        c,
        x,
        y,
        0.84 + 0.21 * sin(phase),
        0.34 * dir * cos(age * 2.6 + phase),
        age * (23 + 3 * cos(phase)) + phase,
      );
    }
  }

  let shroud;
  function apparition() {
    const image = document.createElement('canvas');
    image.width = image.height = 128;
    const c = image.getContext('2d');
    c.translate(64, 64);
    const aura = c.createRadialGradient(0, -6, 4, 0, -6, 54);
    aura.addColorStop(0, '#c3ffeeb0');
    aura.addColorStop(1, '#67ebff00');
    c.fillStyle = aura;
    c.fillRect(-64, -64, 128, 128);
    const mist = c.createLinearGradient(0, -32, 0, 35);
    mist.addColorStop(0, '#dffff8');
    mist.addColorStop(0.45, '#b3f7ff99');
    mist.addColorStop(1, '#b3f7ff00');
    c.fillStyle = mist;
    c.fill(
      new Path2D(
        'M-9 -23 Q0 -41 8 -25 C11 -6 19 -12 21 17 L11 4 Q13 24 24 34 L5 21 L8 37 Q-3 17 -13 41 L-10 6 L-26 21 Q-19 -8 -12 -11 Z',
      ),
    );
    c.fill(new Path2D('M-9 -21 Q-3 -8 -15 32 Q-8 24 -2 -11 L5 29 Q7 10 3 -13 Z'));
    c.fillStyle = '#19334cde';
    c.fill(new Path2D('M-7 -18 Q-5 -30 1 -26 Q6 -25 5 -18 L0 -10 Z'));
    return image;
  }

  function animate(c, s, t) {
    const light = clamp(s.night + 0.42 * s.dusk);
    if (light <= 0) return;
    c.save();
    const alpha = c.globalAlpha;
    if (s.kind !== 'storm' && s.wind < 12) {
      c.globalAlpha = alpha * 0.94 * light;
      flight(c, t);
    }
    const age = (t + 76) % 93;
    if (age < 18 && s.night > 0.4) {
      shroud ??= apparition();
      const x = 948 - 24 * age + 10 * sin(age);
      const y = 744 + 5 * sin(t * 1.62);
      c.translate(x, y);
      c.globalAlpha = alpha * 0.7 * clamp((s.night - 0.4) * 2) * sin((PI * age) / 18) ** 2;
      c.drawImage(shroud, -58, -58, 116, 116);
      if (!s.frozen) {
        c.globalAlpha *= 0.36;
        c.translate(0, 2 * (783 - y));
        c.scale(1, -0.52);
        c.drawImage(shroud, -58, -58, 116, 116);
      }
    }
    c.restore();
  }
  return { animate };
})();
