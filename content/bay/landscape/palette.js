'use strict';
// A block can use the bay's pigments without loading a landscape or a director.
const BayPalette = (() => {
  const { clamp } = Bay;
  const N = BayBlocks.number;
  const color = value => /^#[0-9a-f]{6}$/i.test(value);
  const mix = (a, b, t) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - clamp(t)) + parseInt(b.slice(i, i + 2), 16) * clamp(t),
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  const schemes = [
    [
      '#286ab1',
      '#71c1dc',
      '#ffedbd',
      '#779ec3',
      '#467baa',
      '#235884',
      '#153c59',
      '#0c273f',
      '#e3f6ff',
      '#4c9dba',
    ],
    [
      '#382e79',
      '#bd6188',
      '#ffb15f',
      '#b25c71',
      '#824669',
      '#4d3660',
      '#2e254c',
      '#181a38',
      '#ffd1af',
      '#9e5878',
    ],
    [
      '#080f32',
      '#222e68',
      '#756cb5',
      '#414883',
      '#28366a',
      '#192751',
      '#101b3e',
      '#090f29',
      '#8aabe0',
      '#304581',
    ],
    [
      '#263f77',
      '#768fc0',
      '#ffe2c5',
      '#737eaa',
      '#4c6091',
      '#303f75',
      '#212e56',
      '#111c3c',
      '#e1ebff',
      '#627caf',
    ],
  ];
  function palette(s) {
    const hues = [
      '#5b86d4',
      '#699ae0',
      '#599bce',
      '#4092b8',
      '#3385ad',
      '#286aac',
      '#2063a2',
      '#316ab4',
      '#547cc0',
      '#666bac',
      '#616eaa',
      '#5a80cc',
    ];
    const day = schemes[0].slice();
    day[0] = hues[s.month - 1];
    day[1] = mix(
      day[1],
      s.month >= 9 && s.month <= 10 ? '#ffb974' : '#bad6fe',
      s.month >= 5 && s.month <= 8 ? 0.04 : 0.44,
    );
    return day.map((v, i) => {
      const base = mix(mix(v, schemes[2][i], s.night), schemes[1][i], s.dusk);
      const over = mix(mix(schemes[3][i], schemes[2][i], s.night * 0.94), schemes[1][i], s.dusk * 0.36);
      return mix(
        base,
        mix(over, '#131735', s.kind === 'storm' ? 0.46 : 0),
        s.cloud * (s.kind === 'clouds' ? 0.62 : 0.96),
      );
    });
  }
  function adjust(entry,root) {
    const {state:s,values:v,lastBrush:prev}=entry;
    const gain=N(v.exposure,0,-1,1), tint=color(v.tint)?N(v.tintMix,0,0,1):0;
    let changed=false;
    if(gain!==prev.gain||tint!==prev.tint||(tint&&v.tint!==prev.hue)){
      Object.assign(prev,{gain,tint,hue:v.tint});
      if(tint||gain) s.palette=root.palette.map(p=>{
        const base=tint?mix(p,v.tint,tint):p;
        return gain?mix(base,gain>0?'#ffffff':'#020416',Math.abs(gain)):base;
      });
      else delete s.palette;
      changed=true;
    }
    return changed;
  }
  return {mix,palette,adjust};
})();
