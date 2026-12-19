'use strict';
(() => {
  const hour = (s) => s.date.getHours();
  const time = (s, from, to) => hour(s) >= from && hour(s) < to;
  const dry = (s) => ['clear', 'clouds', 'fog'].includes(s.kind);
  const light = (s) => s.night < 0.42 && time(s, 6, 22);
  const day = (s) => dry(s) && light(s) && s.wind < 10;
  const season = (s, from, to) => s.month >= from && s.month <= to;
  const tidy = (s) => day(s) && s.ground < 0.3;
  const door = [1417, 804];
  const bend = [1230, 909];
  const visits = [
    {
      id: 'visit_fisher',
      title: 'Рыбак на причале',
      label: 'Михаил · рыбак',
      condition: 'С апреля по октябрь, утром или днём, открытая вода и ветер слабее 6 м/с.',
      sample: [7, 10],
      when: (s) => day(s) && time(s, 6, 17) && season(s, 4, 10) && !s.frozen && s.wind < 6,
      at: [
        [747, 956],
        [785, 923],
      ],
      lane: 'dock',
      stay: 24,
      speed: 43,
      coat: '#526a5b',
      hat: '#35454a',
      trim: '#d8bf87',
    },
    {
      id: 'visit_painter',
      title: 'Акварель у воды',
      label: 'Вера · художник',
      condition: 'С весны до осени, светло, без осадков и шквалов.',
      sample: [6, 15],
      when: (s) => tidy(s) && season(s, 4, 10) && s.wind < 7,
      at: [
        [1154, 940],
        [1220, 932],
      ],
      lane: 'bank',
      stay: 23,
      speed: 37,
      coat: '#a4739e',
      hat: '#49416d',
      trim: '#f4cfb4',
    },
    {
      id: 'visit_photo',
      title: 'Портрет на берегу',
      label: 'Антон · фотограф',
      condition: 'Светлый ясный или облачный день, ветер ниже 9 м/с.',
      sample: [9, 15],
      when: (s) => light(s) && ['clear', 'clouds'].includes(s.kind) && s.wind < 9,
      at: [
        [1174, 949],
        [1224, 944],
      ],
      lane: 'bank',
      stay: 18,
      speed: 50,
      coat: '#414c69',
      hat: '#293844',
      trim: '#e2bd93',
    },
    {
      id: 'visit_accordion',
      title: 'Гармонь во дворе',
      label: 'Павел · музыкант',
      condition: 'С апреля по октябрь, после полудня, от +9 °C и без осадков.',
      sample: [8, 17],
      when: (s) => day(s) && season(s, 4, 10) && time(s, 12, 20) && s.climate >= 9,
      at: [
        [1445, 874],
        [1494, 863],
      ],
      lane: 'yard',
      stay: 27,
      speed: 33,
      coat: '#a8464b',
      hat: '#402c42',
      trim: '#f5c78e',
    },
    {
      id: 'visit_post',
      title: 'Письмо к завтраку',
      label: 'Роман · почтальон',
      condition: 'Утром с 7 до 12 часов, без грозы и шквалов.',
      sample: [12, 10, 'clouds'],
      when: (s) => time(s, 7, 12) && s.kind !== 'storm' && s.wind < 12,
      at: [
        [1435, 828],
        [1474, 822],
      ],
      lane: 'yard',
      stay: 14,
      speed: 57,
      coat: '#315f97',
      hat: '#273962',
      trim: '#f1be62',
    },
    {
      id: 'visit_baker',
      title: 'Хлеб из пекарни',
      label: 'Мария · пекарь',
      condition: 'Утром с 6 до 11 часов, сухо и теплее −12 °C.',
      sample: [5, 9],
      when: (s) => dry(s) && time(s, 6, 11) && s.climate > -12 && s.wind < 10,
      at: [
        [1502, 884],
        [1546, 877],
      ],
      lane: 'yard',
      stay: 20,
      speed: 44,
      coat: '#ad7750',
      hat: '#693f3e',
      trim: '#f4d4a5',
    },
    {
      id: 'visit_beekeeper',
      title: 'Мёд с пасеки',
      label: 'Семён · пчеловод',
      condition: 'С мая по сентябрь, тепло, сухо, ветер ниже 6 м/с.',
      sample: [7, 13],
      when: (s) => tidy(s) && season(s, 5, 9) && s.climate >= 15 && s.wind < 6,
      at: [
        [1530, 947],
        [1577, 943],
      ],
      lane: 'yard',
      stay: 22,
      speed: 38,
      coat: '#d4a457',
      hat: '#68533e',
      trim: '#fff0ba',
    },
    {
      id: 'visit_cycle',
      title: 'Велосипед у тропы',
      label: 'Глеб · веломеханик',
      condition: 'С мая по сентябрь, без осадков и снежного покрова.',
      sample: [8, 15, 'clouds'],
      when: (s) => tidy(s) && season(s, 5, 9) && s.ground < 0.12,
      at: [
        [1243, 948],
        [1297, 946],
      ],
      lane: 'bank',
      stay: 19,
      speed: 53,
      coat: '#416e73',
      hat: '#36465a',
      trim: '#dcaf65',
    },
    {
      id: 'visit_survey',
      title: 'Замеры береговой тропы',
      label: 'Яков · геодезист',
      condition: 'Весной, летом или осенью, днём, без тумана и осадков.',
      sample: [6, 12, 'clouds'],
      when: (s) => day(s) && season(s, 4, 10) && time(s, 9, 18) && s.kind !== 'fog',
      at: [
        [986, 1008],
        [1047, 998],
      ],
      lane: 'meadow',
      stay: 23,
      speed: 46,
      coat: '#b87938',
      hat: '#4d5354',
      trim: '#ffe187',
    },
    {
      id: 'visit_botany',
      title: 'Гербарий с берега',
      label: 'Лида · ботаник',
      condition: 'В мае, июне или июле, днём, сухо и без сильного ветра.',
      sample: [6, 13],
      when: (s) => tidy(s) && season(s, 5, 7) && s.climate >= 10 && s.wind < 8,
      at: [
        [1351, 953],
        [1403, 946],
      ],
      lane: 'yard',
      stay: 20,
      speed: 40,
      coat: '#6a8056',
      hat: '#655843',
      trim: '#ddc7ac',
    },
    {
      id: 'visit_joiner',
      title: 'Новая доска для крыльца',
      label: 'Аркадий · столяр',
      condition: 'Светло, сухо, от −5 до +26 °C, ветер слабее 10 м/с.',
      sample: [9, 12],
      when: (s) => day(s) && s.climate >= -5 && s.climate <= 26,
      at: [
        [1490, 852],
        [1540, 845],
      ],
      lane: 'yard',
      stay: 21,
      speed: 39,
      coat: '#89715e',
      hat: '#333d4b',
      trim: '#dcb795',
    },
    {
      id: 'visit_stars',
      title: 'Телескоп над бухтой',
      label: 'Нина · астроном',
      condition: 'С 19 до 23 часов, ясно, темно и почти без ветра.',
      sample: [10, 21],
      when: (s) => time(s, 19, 23) && s.night >= 0.55 && s.kind === 'clear' && s.cloud < 0.28 && s.wind < 5,
      at: [
        [1076, 986],
        [1131, 967],
      ],
      lane: 'meadow',
      stay: 27,
      speed: 39,
      coat: '#51568e',
      hat: '#302949',
      trim: '#bfc7eb',
    },
    {
      id: 'visit_potter',
      title: 'Чаша от гончара',
      label: 'Кира · гончар',
      condition: 'Сухой день без заморозков, с 10 до 18 часов.',
      sample: [8, 14],
      when: (s) => day(s) && time(s, 10, 18) && s.climate >= 7,
      at: [
        [1319, 896],
        [1371, 881],
      ],
      lane: 'bank',
      stay: 23,
      speed: 36,
      coat: '#b66f67',
      hat: '#63414b',
      trim: '#edc3ac',
    },
    {
      id: 'visit_ranger',
      title: 'Лесничий меряет снег',
      label: 'Денис · лесничий',
      condition: 'Светло, заметный снежный покров, ветер ниже 12 м/с, без грозы.',
      sample: [1, 13, 'clouds'],
      when: (s) => light(s) && s.ground > 0.3 && s.wind < 12 && s.kind !== 'storm',
      at: [
        [1128, 978],
        [1178, 969],
      ],
      lane: 'meadow',
      stay: 19,
      speed: 48,
      coat: '#59735b',
      hat: '#604942',
      trim: '#d6cb97',
    },
    {
      id: 'visit_clock',
      title: 'Часы снова идут',
      label: 'Фёдор · часовщик',
      condition: 'До вечера, сухо, от −8 °C и без сильного ветра.',
      sample: [3, 14, 'clouds'],
      when: (s) => dry(s) && time(s, 9, 18) && s.climate >= -8 && s.wind < 8,
      at: [
        [1476, 837],
        [1526, 831],
      ],
      lane: 'yard',
      stay: 21,
      speed: 34,
      coat: '#77677f',
      hat: '#473c53',
      trim: '#e3bda0',
    },
    {
      id: 'visit_weaver',
      title: 'Шарф перед похолоданием',
      label: 'Ольга · вязальщица',
      condition: 'В прохладный день от −18 до +13 °C, без осадков и сильного ветра.',
      sample: [10, 15],
      when: (s) => day(s) && s.climate >= -18 && s.climate <= 13 && s.wind < 8,
      at: [
        [1454, 863],
        [1503, 855],
      ],
      lane: 'yard',
      stay: 23,
      speed: 36,
      coat: '#8a5e86',
      hat: '#42364f',
      trim: '#f2b1b0',
    },
  ];

  function approach(lane, guest, to) {
    if (guest) {
      const entry = [
        [1826, 1015],
        [1728, 967],
        [1607, 922],
      ];
      if (lane === 'dock')
        return [...entry, [1420, 972], [1208, 991], [1008, 1007], [795, 999], [780, 968], to];
      if (lane === 'meadow') return [...entry, [1435, 962], [1260, 982], to];
      if (lane === 'bank') return [...entry, [1435, 932], to];
      return [...entry, [1557, 875], to];
    }
    if (lane === 'dock')
      return [door, [1382, 845], bend, [1070, 959], [900, 991], [782, 995], [772, 971], to];
    if (lane === 'meadow') return [door, [1390, 840], bend, [1150, 952], to];
    if (lane === 'bank') return [door, [1386, 850], [1333, 883], to];
    return to[0] < 1495 ? [door, [1421, 824], to] : [door, [1448, 833], [1480, 877], to];
  }

  function outfit({ coat, hat, trim }) {
    const shade = { coat, hat, trim, scarf: trim, canopy: coat };
    return {
      umbrella: 'never',
      winter: { ...shade },
      jacket: { ...shade },
      summer: { ...shade },
      raincoat: { ...shade },
    };
  }
  function actor(visit, guest) {
    const path = approach(visit.lane, guest, visit.at[Number(guest)]);
    const speed = guest ? visit.speed : visit.lane === 'dock' ? 47 : 40;
    const uniform = guest ? outfit(visit) : outfit({ coat: '#536c75', hat: '#4b6471', trim: '#debc85' });
    return {
      actor: 'resident',
      label: guest ? visit.label : 'Хозяин дома',
      speed,
      loop: true,
      delaySec: 0,
      outfit: uniform,
      points: path.map(([x, y], i) =>
        i === path.length - 1
          ? { x, y, action: visit.id, wait: visit.stay, facing: guest ? -1 : 1 }
          : { x, y, action: 'walk', wait: 0 },
      ),
    };
  }
  function arrival(track) {
    return track.points.slice(1).reduce((elapsed, p, i) => {
      const before = track.points[i];
      return elapsed + Math.hypot(p.x - before.x, p.y - before.y) / track.speed + before.wait;
    }, 0);
  }

  for (const [index, visit] of visits.entries()) {
    const cast = [actor(visit, false), actor(visit, true)];
    const arrivals = cast.map(arrival),
      meeting = Math.max(...arrivals);
    cast.forEach((track, i) => {
      track.delaySec = meeting - arrivals[i];
    });
    Director.register(
      {
        id: visit.id,
        title: visit.title,
        condition: visit.condition,
        sample: visit.sample,
        when: visit.when,
        delay: [18 + 2 * index, 65 + 3 * index],
        cooldown: [194 + 8 * index, 365 + 11 * index],
      },
      cast,
    );
  }
})();
