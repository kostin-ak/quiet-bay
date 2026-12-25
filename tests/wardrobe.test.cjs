const test = require('node:test'),
  assert = require('node:assert/strict');
global.window = {};
require('../content/bay/actors/wardrobe.js');
const { resolve } = window.Wardrobe;
const pick = (climate, kind = 'clear', wind = 3, outfit = {}, variant = 0) =>
  resolve({ climate, kind, wind, gust: wind * 1.5 }, { outfit, variant });
test('Wardrobe follows temperature and snow, colours vary across lanes', () => {
  assert.equal(pick(1).style, 'winter');
  assert.equal(pick(10).style, 'jacket');
  assert.equal(pick(23).style, 'summer');
  assert.equal(pick(6, 'snow').style, 'winter');
  assert.equal(new Set(Array.from({ length: 8 }, (_, i) => pick(18, 'clear', 3, {}, i).coat)).size, 8);
});
test('Rain outfits and wind cutoffs', () => {
  assert.equal(pick(20, 'rain').umbrella, true);
  assert.equal(pick(20, 'rain').style, 'summer');
  assert.equal(pick(20, 'rain', 6).style, 'raincoat');
  assert.equal(pick(20, 'rain', 8).umbrella, false);
  assert.equal(pick(20, 'storm').umbrella, false);
  assert.equal(pick(20, 'rain', 5, { wind: 4 }).umbrella, false);
  assert.equal(pick(20, 'rain', 1, { rain: 'both' }).style, 'raincoat');
  assert.equal(pick(20, 'rain', 1, { umbrella: 'never' }).style, 'raincoat');
});
test('Manual palette and seasonal limits stay local to the character', () => {
  const outfit = { warm: 28, cold: 9, jacket: { set: 4, hat: '#223344' } };
  assert.equal(pick(23, 'clear', 3, outfit).hat, '#223344');
  assert.equal(pick(8, 'clear', 3, outfit).style, 'winter');
  assert.notEqual(pick(12).hat, '#223344');
});
test('Halloween masks follow lane, scene and outfit overrides without changing rain protection', () => {
  const s = { holiday: 'pumpkins', climate: 5, kind: 'rain', wind: 3, gust: 4 };
  const looks = [0, 1, 2, 3, 4].map((variant) => resolve(s, { variant }));
  assert.deepEqual(
    looks.map((l) => l.costume),
    ['witch', 'vampire', 'cat', 'pumpkin', 'witch'],
  );
  assert.ok(looks.every((l) => l.umbrella && l.style === 'raincoat'));
  assert.equal(resolve({ ...s, costume: 'off' }).costume, 'off');
  assert.equal(resolve({ ...s, costume: 'cat' }).costume, 'cat');
  const outfit = { costume: 'pumpkin', raincoat: { coat: '#ef83ac' } };
  const masked = resolve({ ...s, costume: 'witch' }, { outfit });
  assert.equal(masked.costume, 'pumpkin');
  assert.equal(masked.coat, '#ef83ac');
  assert.equal(resolve({ ...s, holiday: 'winter' }, { outfit }).costume, 'off');
});
