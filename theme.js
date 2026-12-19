'use strict';
const Theme = (() => {
  const colors = [
    ['sky', 'Небо'], ['horizon', 'Горизонт'], ['mountains', 'Горы'],
    ['water', 'Вода'], ['foliage', 'Лес и листва'], ['snow', 'Снег и лёд'],
  ];
  const sliders = [
    ['warmth', 'Теплота', -100, 100, 0],
    ['exposure', 'Яркость', -35, 35, 0],
    ['contrast', 'Контраст', -50, 50, 0],
    ['saturation', 'Насыщенность', 0, 170, 100],
    ['haze', 'Дымка', -60, 60, 0],
  ];
  const presets = [
    ['classic', 'Тихая бухта', ['#286ab1', '#ffedbd', '#779ec3', '#4c9dba', '#0c273f', '#e3f6ff'], {}],
    ['glacier', 'Ледниковое озеро', ['#3459a0', '#c7fdf0', '#718aab', '#17a9b3', '#103343', '#defaff'], { warmth: -19, contrast: 14, saturation: 116 }],
    ['pine', 'Хвойная долина', ['#678c84', '#f3ebbc', '#85998c', '#578f75', '#203e31', '#e7f3dc'], { warmth: 8, haze: 12 }],
    ['copper', 'Медный берег', ['#775164', '#ffd29a', '#b89183', '#99716b', '#4d2925', '#fff0dc'], { warmth: 15, contrast: 8 }],
    ['twilight', 'Лиловые сумерки', ['#514784', '#edb4ca', '#817298', '#655d96', '#271d45', '#f3dafa'], { exposure: -6, saturation: 111, haze: 5 }],
    ['ink', 'Графит и серебро', ['#586677', '#e1e0dc', '#92989e', '#687a88', '#242b32', '#f3f7fa'], { saturation: 34, contrast: 22, haze: -8 }],
    ['rose', 'Персиковый рассвет', ['#727aad', '#ffcaaa', '#b697a4', '#ce9ca6', '#41364f', '#fff0e9'], { warmth: 9, exposure: 4, contrast: -12, haze: 17 }],
    ['polar', 'Полярная синева', ['#184364', '#a9decf', '#52788f', '#1d788c', '#103240', '#defaf3'], { warmth: -21, exposure: -11, contrast: 15, haze: -4 }],
  ].map(([id, label, swatches, adjustments]) => ({
    id, label,
    settings: {
      preset: id,
      ...Object.fromEntries(colors.map(([key], i) => [key, swatches[i]])),
      ...Object.fromEntries(sliders.map(([key, , , , value]) => [key, adjustments[key] ?? value])),
    },
  }));
  const classic = presets[0].settings;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = (text) => typeof text === 'string' && /^#?[\da-f]{6}$/i.test(text.trim())
    ? '#' + text.trim().replace(/^#/, '').toLowerCase() : '';
  const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const color = (channels) => '#' + channels.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const luminance = ([r, g, b]) => r * 0.213 + g * 0.715 + b * 0.072;
  function normalize(input) {
    const source = input && typeof input === 'object' ? input : {};
    const initial = (presets.find(({ id }) => id === source.preset) || presets[0]).settings;
    const result = { ...initial };
    for (const [key] of colors) result[key] = hex(source[key]) || initial[key];
    for (const [key, , min, max] of sliders) {
      if (typeof source[key] === 'number' && Number.isFinite(source[key])) result[key] = Math.round(clamp(source[key], min, max));
    }
    return result;
  }

  function stops(theme) {
    const sky = rgb(theme.sky), horizon = rgb(theme.horizon), hills = rgb(theme.mountains),
      water = rgb(theme.water), woods = rgb(theme.foliage), snow = rgb(theme.snow);
    const shadow = blend(hills, woods, 0.71);
    return [sky, blend(sky, horizon, 0.59), horizon, hills, blend(hills, woods, 0.26),
      blend(hills, woods, 0.53), shadow, woods, snow, water];
  }
  const classicStops = stops(classic);

  function apply(palette, s, input) {
    const theme = normalize(input);
    if (colors.every(([key]) => theme[key] === classic[key]) && sliders.every(([key]) => theme[key] === classic[key]))
      return palette;
    const target = stops(theme);
    const daylight = 1 - s.night;
    const coverage = (0.37 + daylight * 0.59) * (1 - s.cloud * 0.28);
    const warmth = theme.warmth * (0.28 + daylight * 0.62);
    const brightness = theme.exposure * (0.26 + daylight * 0.49);
    const contrast = 1 + theme.contrast * 0.0068;
    const saturation = theme.saturation / 100;
    const pivot = 53 + 59 * daylight;
    const offsets = [0.33, 0.045, -0.34];
    const graded = palette.map((base, index) => {
      const channels = rgb(base).map((v, ch) => v + (target[index][ch] - classicStops[index][ch]) * coverage);
      const light = luminance(channels);
      const temperature = Math.min(1, Math.max(0, light / 85));
      return channels.map((v, ch) => (lerp(light, v, saturation) - pivot) * contrast + pivot + brightness +
        warmth * temperature * offsets[ch]);
    });
    const air = theme.haze / 100;
    const mist = blend(graded[1], graded[2], 0.36);
    const mistDepth = [0, 0, 0, 0.75, 0.56, 0.37, 0.15, 0, 0, 0.16];
    return graded.map((channels, i) => color(blend(channels, mist, air * mistDepth[i])));
  }
  return { colors, sliders, presets, normalize, hex, apply };
})();
