'use strict';
// Clothing is selected once per outing, so a change in forecast never swaps a coat mid-step.
window.Wardrobe = (() => {
  const sets = [
    ['Бухта', '#e47839', '#276259', '#e8b449', '#477692', '#ffd387'],
    ['Брусника', '#c64b52', '#542f52', '#ffd39b', '#d94358', '#f59782'],
    ['Шалфей', '#549e87', '#385569', '#f8b855', '#358a92', '#b6e6cb'],
    ['Черника', '#6264a7', '#312f59', '#ee9485', '#9272c2', '#bfb7eb'],
    ['Подсолнух', '#efad26', '#315877', '#bf5243', '#efa921', '#fff3aa'],
    ['Фьорд', '#3b86b3', '#26364d', '#e7b975', '#2a608e', '#92d5ee'],
    ['Вереск', '#af699f', '#524261', '#f2d9bb', '#dd99aa', '#ebbbda'],
    ['Мох', '#86994f', '#453c37', '#b34739', '#82a44f', '#d8de9c'],
  ];
  const keys = ['coat', 'hat', 'scarf', 'canopy', 'trim'];
  const masquerade = {
    witch: ['#653697', '#2a1c42', '#eca92c', '#522869', '#efa0f5'],
    vampire: ['#681d3a', '#21172d', '#db3754', '#301827', '#ffe6bf'],
    cat: ['#322f4c', '#26223f', '#f28c3b', '#40325c', '#fab66a'],
    pumpkin: ['#ca541e', '#65302a', '#609043', '#963328', '#ffe586'],
  };
  const costumes = Object.keys(masquerade);
  const styles = { winter: 'Пуховик', jacket: 'Куртка', summer: 'Летний костюм', raincoat: 'Дождевик' };
  function resolve(s, spec = {}) {
    const o = spec.outfit || {},
      rain = s.kind === 'rain' || s.kind === 'storm';
    const cold = s.climate <= (o.cold ?? 3) || s.kind === 'snow';
    const safe = s.kind !== 'storm' && s.wind < (o.wind ?? 8) && s.gust < (o.wind ?? 8) * 1.6;
    const umbrella = o.umbrella === 'always' || (o.umbrella !== 'never' && rain && safe);
    const style = Object.hasOwn(styles, o.style)
      ? o.style
      : rain && (!umbrella || o.rain === 'both' || (o.rain !== 'light' && (s.climate < 15 || s.wind >= 5)))
        ? 'raincoat'
        : cold
          ? 'winter'
          : s.climate >= (o.warm ?? 18)
            ? 'summer'
            : 'jacket';
    const palette = o[style] || {};
    const set =
      sets[palette.set] ||
      sets[((spec.variant || 0) + (style === 'summer' ? 2 : style === 'raincoat' ? 4 : 0)) % sets.length];
    const persona = window.People.identify(spec);
    const signature = persona === 'witchkid' ? 'witch' : persona === 'batkid' ? 'vampire' : null;
    const choice = o.costume ?? signature ?? s.costume ?? 'auto';
    const costume =
      s.holiday !== 'pumpkins' && !signature
        ? 'off'
        : choice === 'auto'
          ? costumes[Math.abs(Math.trunc(spec.variant || 0)) % costumes.length]
          : costumes.includes(choice)
            ? choice
            : 'off';
    const festive = costume !== 'off' && !sets[palette.set] ? masquerade[costume] : null;
    const signatureColors = window.People.faces[persona];
    const result = { style, umbrella, costume, persona };
    keys.forEach(
      (key, i) =>
        (result[key] = /^#[0-9a-f]{6}$/i.test(palette[key])
          ? palette[key]
          : (festive?.[i] ?? (!sets[palette.set] && i < 3 ? signatureColors[i + 3] : null) ?? set[i + 1])),
    );
    return result;
  }
  function sample(canvas, s, spec) {
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, canvas.width, canvas.height);
    Resident.performer({ ...s, night: 0, outfitSpec: spec }).draw(
      c,
      {
        x: canvas.width / 2,
        y: canvas.height - 21,
        direction: 1,
        scale: 3.65,
        walking: 0.24,
        distance: 5,
        onDeck: true,
      },
      1,
      0.04,
      {},
    );
  }
  return { resolve, sample, sets, styles, keys };
})();

// Role and appearance are independent. Older routes with actor=resident keep their actions.
window.People = (() => {
  const faces = {
    resident: ['#eab58d', '#604332', 1],
    mira: ['#f2b289', '#71382e', 0.97, '#367e89', '#ecad49', '#f9d586'],
    lev: ['#d59a74', '#d4d0c7', 1.04, '#784938', '#394861', '#e8b657'],
    vera: ['#ecb991', '#e8e5dc', 0.93, '#835486', '#783e69', '#edb59f'],
    timur: ['#b87b54', '#292331', 1.03, '#2c594d', '#db7940', '#96ccb4'],
    anya: ['#ffd3a4', '#b6572c', 0.72, '#bd4767', '#ffbd50', '#ffd8a0'],
    max: ['#efb88a', '#4c342c', 0.67, '#42669f', '#dc6135', '#89d2c5'],
    witchkid: ['#f1b991', '#672e4d', 0.72, '#673f88', '#312640', '#eea249'],
    batkid: ['#edc5ad', '#211f30', 0.64, '#352d4b', '#25233e', '#e0494c'],
    artist: ['#de9c73', '#513128', 1, '#34627a', '#ce3f3d', '#f4b344'],
  };
  const adults = ['resident', 'mira', 'lev', 'vera', 'timur', 'artist'];
  const kids = ['anya', 'max', 'witchkid', 'batkid'];
  const known = (id) => Object.hasOwn(faces, id);
  const is = (id) => known(id) || window.BayRigs?.models.get(id)?.profile.kind === 'person';
  function home() {
    const choice = Display.prefs.residentLook;
    return adults.includes(choice) ? choice : adults[Display.variant % adults.length];
  }
  function guest(seed, i = 1) {
    const list = adults.filter((id) => id !== home());
    let h = 0;
    for (const letter of seed) h = (h * 31 + letter.charCodeAt(0)) >>> 0;
    return list[(h + i - 1) % list.length];
  }
  function identify(spec = {}) {
    if (known(spec.persona)) return spec.persona;
    if (known(spec.actor) && spec.actor !== 'resident') return spec.actor;
    const style = window.BayRigs?.models.get(spec.actor)?.profile.persona;
    if (known(style)) return style;
    return typeof Display === 'undefined' ? 'resident' : home();
  }
  return { faces, adults, kids, known, is, home, guest, identify };
})();
