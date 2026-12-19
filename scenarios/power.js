'use strict';
World.register({
  id: 'weather_brownout',
  title: 'Перебои света после молнии',
  sample: [10, 21, 'storm'],
  condition: 'В течение секунды после разряда в грозу, когда в доме горит свет.',
  delay: [0, 0],
  cooldown: [95, 185],
  chance: 18,
  when: (s) => s.kind === 'storm' && s.lightning && s.afterBolt < 1 && s.rooms.some((v) => v > 0.12),
  start() {
    const duration = 3.6;
    return {
      duration,
      lighting(s, t) {
        if (!s.unlitHouse) return;
        const pulse = (a, b, c, d) => Resident.span(t, a, b) * (1 - Resident.span(t, c, d));
        s.houseDim = 0.62 * pulse(0.28, 0.43, 0.52, 0.78) + 0.97 * pulse(0.88, 1.07, 2.25, 3.47);
      },
      draw(c, s, t) {
        return t < duration;
      },
    };
  },
});
