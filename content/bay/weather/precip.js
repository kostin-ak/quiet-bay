(function () {
  'use strict';

  const width = 1920;
  const height = 1080;
  const tau = Math.PI * 2;

  function createLayer(size, minSpeed, maxSpeed, minRadius, maxRadius) {
    return Array.from({ length: size }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      speed: minSpeed + Math.random() * (maxSpeed - minSpeed),
      radius: minRadius + Math.random() * (maxRadius - minRadius),
      phase: Math.random() * tau,
    }));
  }

  function create() {
    const flakes = [
      createLayer(225, 22, 67, 0.6, 1.25),
      createLayer(145, 55, 116, 1.05, 2.6),
      createLayer(66, 104, 183, 2.35, 4.5),
    ];
    const drops = [
      createLayer(310, 510, 790, 8, 20),
      createLayer(230, 830, 1240, 16, 36),
      createLayer(90, 1130, 1630, 26, 54),
    ];
    const splashes = Array.from({ length: 88 }, () => {
      const angle = Math.random() * tau;
      const distance = Math.sqrt(Math.random());
      return {
        x: 795 + Math.cos(angle) * distance * 325,
        y: 805 + Math.sin(angle) * distance * 57,
        offset: Math.random(),
        period: 0.75 + Math.random() * 1.6,
        radius: 4 + Math.random() * 10,
      };
    });
    const snowOpacity = [0.32, 0.59, 0.77];
    const rainOpacity = [0.2, 0.3, 0.39];
    const rainWidth = [0.85, 1.1, 1.5];
    let rain = 0;
    let snow = 0;

    function move(particle, vx, dt, margin) {
      particle.x += vx * dt;
      particle.y += particle.speed * dt;
      if (particle.y > height + margin) {
        particle.y -= height + margin * 2;
        particle.x = Math.random() * width;
      } else if (particle.x < -margin) {
        particle.x += width + margin * 2;
      } else if (particle.x > width + margin) {
        particle.x -= width + margin * 2;
      }
    }

    function drawSnow(ctx, t, dt, wind, night, quality) {
      const view = ctx.bayView;
      ctx.fillStyle = night > 0.5 ? '#dfebff' : '#f7fbff';
      for (let layer = 0; layer < flakes.length; layer += 1) {
        const list = flakes[layer];
        const count = Math.min(list.length, Math.ceil(list.length * quality * snow * 0.66));
        ctx.globalAlpha = snowOpacity[layer] * Math.min(1, snow * 2.5) * (1 - night * 0.24);
        ctx.beginPath();
        for (let n = 0; n < count; n += 1) {
          const flake = list[n];
          const sway = Math.sin(t * (0.85 + layer * 0.24) + flake.phase);
          move(
            flake,
            wind * (5 + 2.5 * layer) +
              sway * (11 + layer * 12) +
              Interaction.push(flake.x, flake.y, 130) * 205,
            dt,
            12,
          );
          const radius = flake.radius * (0.82 + 0.18 * sway);
          if (flake.y + radius >= Interaction.surface(flake.x)) {
            Interaction.deposit(flake.x, radius);
            flake.y = -radius;
            flake.x = Math.random() * width;
            continue;
          }
          // Keep motion and snow deposits active even outside the camera.
          if (view && outside(view, flake, radius + 1, radius + 1)) continue;
          ctx.moveTo(flake.x + radius, flake.y);
          ctx.arc(flake.x, flake.y, radius, 0, tau);
        }
        ctx.fill();
      }
    }

    function outside(view, p, rx, ry) {
      return p.x + rx < view.left || p.x - rx > view.right || p.y + ry < view.top || p.y - ry > view.bottom;
    }

    function drawRain(ctx, t, dt, wind, night, quality, frozen) {
      const view = ctx.bayView;
      ctx.strokeStyle = night > 0.5 ? '#a5c6f5' : '#c2d9e7';
      ctx.lineCap = 'round';
      const gust = Math.sin(t * 0.61) * 25;
      for (let layer = 0; layer < drops.length; layer += 1) {
        const list = drops[layer];
        const count = Math.min(list.length, Math.ceil(list.length * quality * rain * 0.66));
        ctx.globalAlpha = rainOpacity[layer] * Math.min(1, rain * 2.2) * (1 - night * 0.24);
        ctx.lineWidth = rainWidth[layer];
        ctx.beginPath();
        for (let n = 0; n < count; n += 1) {
          const drop = list[n];
          const vx = wind * (19 + layer * 4) + gust + (drop.phase - Math.PI) * 7;
          move(drop, vx, dt, 65);
          const dx = (vx * drop.radius) / drop.speed;
          if (view && outside(view, drop, Math.abs(dx) + 2, drop.radius + 2)) continue;
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x - dx, drop.y - drop.radius);
        }
        ctx.stroke();
      }

      if (frozen) return;
      const count = Math.min(splashes.length, Math.ceil(splashes.length * quality * rain * 0.66));
      ctx.globalAlpha = 0.29 * rain * (1 - night * 0.3);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let n = 0; n < count; n += 1) {
        const splash = splashes[n];
        if (view && outside(view, splash, 20, 8)) continue;
        const cycle = (t / splash.period + splash.offset) % 1;
        if (cycle > 0.36) continue;
        const radius = splash.radius * (0.1 + cycle * 2.5) * (0.67 + (splash.y - 748) / 190);
        ctx.moveTo(splash.x + radius, splash.y);
        ctx.ellipse(splash.x, splash.y, radius, radius * 0.26, 0, 0, tau);
        if (cycle < 0.09) {
          const lift = (0.09 - cycle) * 55;
          ctx.moveTo(splash.x - 2, splash.y - lift * 0.62);
          ctx.lineTo(splash.x - 3, splash.y - lift);
          ctx.moveTo(splash.x + 2, splash.y - lift * 0.55);
          ctx.lineTo(splash.x + 3.4, splash.y - lift * 0.85);
        }
      }
      ctx.stroke();
    }

    function draw(ctx, s, t, dt, key) {
      dt = Math.max(0, Math.min(dt, 0.064));
      const wind = Math.max(-25, Math.min(25, s.crosswind ?? s.wind));
      const storm = s.kind === 'storm';
      const wet = storm || s.kind === 'rain';
      const mix = 1 - Math.exp(-dt * 2.8);
      rain += ((wet ? s.intensity : 0) - rain) * mix;
      snow += ((s.kind === 'snow' ? s.intensity : 0) - snow) * mix;
      if (!storm && rain < 0.004 && snow < 0.004) {
        if (!key && typeof Lightning !== 'undefined') Lightning.draw(ctx, s, t, dt);
        return;
      }

      ctx.save();
      if (!key && typeof Lightning !== 'undefined') Lightning.draw(ctx, s, t, dt);
      if (key !== 'snow' && rain >= 0.004) drawRain(ctx, t, dt, wind, s.night, s.quality, s.frozen);
      if (key !== 'rain' && snow >= 0.004) drawSnow(ctx, t, dt, wind, s.night, s.quality);
      ctx.restore();
    }

    return { draw };
  }

  window.Precip = { create };
})();
