const test = require('node:test');
const assert = require('node:assert/strict');
require('../content/environment/calendar.js');
const { sun, moon, holiday, newYear } = globalThis.Almanac;
test('Omsk solar position and UTC equivalence', () => {
  const s = sun(new Date('2025-06-21T07:00:00Z'), 55.0084, 73.3686);
  assert.ok(s.altitude > 57 && s.altitude < 60, JSON.stringify(s));
  assert.ok(s.azimuth > 170 && s.azimuth < 185, JSON.stringify(s));
  assert.deepEqual(s, sun(new Date('2025-06-21T13:00:00+06:00'), 55.0084, 73.3686));
  const night = sun(new Date('2025-12-21T19:00:00Z'), 55.0084, 73.3686);
  assert.ok(night.altitude < 0);
});
test('moon phase wraps', () => {
  assert.equal(moon(new Date('2000-01-06T18:14:00Z')), 0);
  assert.ok(
    Math.abs(moon(new Date(Date.UTC(2000, 0, 6, 18, 14) + (29.530588853 * 86400000) / 2)) - 0.5) < 0.001,
  );
});
test('local holiday boundaries and Orthodox Easter', () => {
  const day = (y, m, d) => new Date(y, m - 1, d, 12);
  assert.equal(holiday(day(2026, 12, 15)), 'winter');
  assert.equal(holiday(day(2027, 1, 14)), 'winter');
  assert.equal(holiday(day(2027, 1, 15)), 'none');
  for (let d = 10; d <= 14; d++) assert.equal(holiday(day(2026, 4, d)), 'easter');
  assert.equal(holiday(day(2026, 4, 9)), 'none');
  assert.equal(holiday(day(2026, 5, 9)), 'fireworks');
  assert.equal(holiday(day(2026, 6, 12)), 'fireworks');
  assert.ok(newYear(day(2026, 12, 31)));
  assert.ok(newYear(day(2027, 1, 1)));
  assert.equal(newYear(day(2027, 1, 2)), false);
});

test('Omsk daylight crossings and polar conditions', () => {
  const date = new Date(2025, 5, 21, 12);
  const { rise, set } = globalThis.Almanac.daylight(date, 55.0084, 73.3686);
  assert.ok(rise instanceof Date && set instanceof Date && rise < set);
  for (const event of [rise, set]) {
    assert.equal(event.getDate(), date.getDate());
    assert.ok(Math.abs(sun(event, 55.0084, 73.3686).altitude + 0.833) < 0.001);
  }
  assert.deepEqual(globalThis.Almanac.daylight(date, 89, 0), { rise: null, set: null });
});

test('fixed holidays and feast dates', () => {
  const day = (m, d) => new Date(2025, m - 1, d, 12);
  const { feast } = globalThis.Almanac;
  for (const [m, d, key] of [
    [2, 14, 'hearts'],
    [10, 31, 'pumpkins'],
    [6, 1, 'kites'],
    [3, 8, 'flowers'],
    [4, 12, 'space'],
    [5, 1, 'labour'],
    [9, 1, 'knowledge'],
    [10, 1, 'music'],
    [7, 8, 'family'],
  ])
    assert.equal(holiday(day(m, d)), key);
  for (const [m, d] of [
    [12, 31],
    [1, 1],
  ])
    assert.equal(feast(day(m, d)), 'newyear');
  for (const [m, d] of [
    [12, 24],
    [12, 25],
    [1, 6],
    [1, 7],
  ])
    assert.equal(feast(day(m, d)), 'christmas');
  assert.equal(feast(day(1, 8)), null);
  assert.equal(holiday(new Date(2026, 3, 12, 12)), 'easter');
});
