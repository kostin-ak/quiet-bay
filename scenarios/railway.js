'use strict';
// A dispatcher assigns departures. Each physical train is its own layer.
World.register({
  id: 'train',
  group: 'ridge',
  when: (s) => s.kind !== 'fog' && Railway.serviceLayers().length>0,
  delay:[3,10],cooldown:[68,138],
  start:()=>Railway.timetable(),
});
