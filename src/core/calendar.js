(function (root) {
  'use strict';
  const rad = Math.PI / 180;
  const wrap = (x) => ((x % 360) + 360) % 360;
  function sun(date, lat, lon) {
    const jd = date.getTime() / 86400000 + 2440587.5;
    const t = (jd - 2451545) / 36525;
    const l = wrap(280.46646 + t * (36000.76983 + 0.0003032 * t));
    const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * rad;
    const c =
      Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
      Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
      Math.sin(3 * m) * 0.000289;
    const omega = (125.04 - 1934.136 * t) * rad;
    const lambda = (l + c - 0.00569 - 0.00478 * Math.sin(omega)) * rad;
    const eps = (23.439291 - 0.0130042 * t + 0.00256 * Math.cos(omega)) * rad;
    const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
    const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * t * t;
    const h = (wrap(gmst + lon - ra / rad + 180) - 180) * rad;
    const phi = lat * rad;
    const alt = Math.asin(
      Math.max(-1, Math.min(1, Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(h))),
    );
    const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
    return { altitude: alt / rad, azimuth: wrap(az / rad + 180) };
  }
  function daylight(date, lat, lon) {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const height = (ms) => sun(new Date(ms), lat, lon).altitude + 0.833;
    let rise = null,
      set = null,
      left = start,
      a = height(left);
    while (left < end) {
      const right = Math.min(left + 900000, end),
        b = height(right);
      if ((a <= 0 && b > 0) || (a >= 0 && b < 0)) {
        let lo = left,
          hi = right;
        const rising = b > a;
        for (let i = 0; i < 24; i++) {
          const mid = (lo + hi) / 2;
          if (height(mid) > 0 === rising) hi = mid;
          else lo = mid;
        }
        const event = new Date(Math.round((lo + hi) / 2));
        if (event.getTime() < end) {
          if (rising && !rise) rise = event;
          if (!rising && !set) set = event;
        }
      }
      left = right;
      a = b;
    }
    return { rise, set };
  }
  function moon(date) {
    const cycles = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / (29.530588853 * 86400000);
    return ((cycles % 1) + 1) % 1;
  }
  function easter(year) {
    const a = year % 4,
      b = year % 7,
      c = year % 19;
    const d = (19 * c + 15) % 30,
      e = (2 * a + 4 * b - d + 34) % 7;
    const n = d + e + 114;
    const julianOffset = Math.floor(year / 100) - Math.floor(year / 400) - 2;
    return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1 + julianOffset);
  }
  function newYear(date) {
    const m = date.getMonth(),
      d = date.getDate();
    return (m === 11 && d === 31) || (m === 0 && d === 1);
  }
  function feast(date) {
    const m = date.getMonth(),
      d = date.getDate();
    if (newYear(date)) return 'newyear';
    if ((m === 11 && (d === 24 || d === 25)) || (m === 0 && (d === 6 || d === 7))) return 'christmas';
    return null;
  }
  function holiday(date) {
    const m = date.getMonth(),
      d = date.getDate(),
      y = date.getFullYear();
    if (Math.abs(Date.UTC(y, m, d) - easter(y)) <= 2 * 86400000) return 'easter';
    if ((m === 11 && d >= 15) || (m === 0 && d <= 14)) return 'winter';
    if ((m === 4 && d === 9) || (m === 5 && d === 12)) return 'fireworks';
    if (m === 1 && d === 14) return 'hearts';
    if (m === 9 && d === 31) return 'pumpkins';
    if (m === 5 && d === 1) return 'kites';
    if (m === 2 && d === 8) return 'flowers';
    if (m === 3 && d === 12) return 'space';
    if (m === 4 && d === 1) return 'labour';
    if (m === 8 && d === 1) return 'knowledge';
    if (m === 9 && d === 1) return 'music';
    if (m === 6 && d === 8) return 'family';
    return 'none';
  }
  root.Almanac = { sun, moon, holiday, feast, newYear, daylight };
})(typeof window !== 'undefined' ? window : globalThis);
