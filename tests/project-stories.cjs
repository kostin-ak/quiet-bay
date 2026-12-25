'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const studio = require('./isolated-studio.cjs');

studio(async ({ page: p, temp, errors }) => {
  const edit = async (field, value) => {
    await p.fill(field, value);
    await p.locator(field).blur();
  };
  const download = async (selector, suffix) => {
    const [file] = await Promise.all([p.waitForEvent('download'), p.click(selector)]);
    assert.equal(path.extname(file.suggestedFilename()), suffix);
    const archive = path.join(temp, 'sample' + suffix);
    await file.saveAs(archive);
    return archive;
  };
  const member = (file, name) => execFileSync('python', ['-B', '-c',
    'import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))', file, name],
    { cwd: temp, windowsHide: true, encoding: 'utf8' });

  await p.click('[data-tab=blocks]');
  await p.evaluate(() => BlockStudio.replace({ version: 1, title: 'Routes', id: 'walks',
    layers: ['stories', 'tracks', 'objects', 'birds'].map(block => ({ id: block, block })) }));
  await p.click('[data-tab=scene]');
  await p.click('#new');
  await edit('#title', 'Departure');
  // Make the dependency sort before the exported route in canonical JSON.
  const start = 'user_0';
  await p.evaluate(id => BlockStudio.change(q => {
    q.rules[id] = q.rules[selected];
    delete q.rules[selected];
  }, false), start);
  await p.click('#new');
  await edit('#title', 'Arrival');
  const end = await p.evaluate(() => selected);
  await p.click('#routeTab');
  await edit('#px', '1248');
  await p.click('#conditionsTab');
  await p.selectOption('#afterScene', start);
  await p.click('#save');
  await p.waitForFunction(() => !busy && !dirty());
  const profile = await p.evaluate(async () => (await request()).settings['*']);
  assert.ok(!profile.rules);
  assert.equal(profile.project.rules[start].title, 'Departure');
  assert.equal(profile.project.rules[end].route.points[0].x, 1248);
  assert.equal(profile.project.rules[end].afterScene, start);

  const route = await download('#storyFile', '.bayevent');
  const part = JSON.parse(member(route, 'scene.json'));
  assert.deepEqual(Object.keys(part.rules).sort(), [start, end].sort());
  assert.equal(part.focusRule, end);
  assert.equal(part.rules[end].afterScene, start);
  assert.ok(part.layers.some(l => l.block === 'stories'));
  assert.ok(part.layers.length < profile.project.layers.length);

  // Only the predecessor conflicts. The local follower must keep its original link.
  const links = await p.evaluate(({ start, end }) => {
    const base = BlockStudio.project();
    const event = { id: 'relay', trigger: 'scenario', source: start,
      actions: [{ target: 'stories', command: 'story', args: { id: end } }] };
    const subset = BlockFiles.eventSubset(base, event);
    const receiver = structuredClone(base);
    receiver.rules[start].title = 'First local';
    const merged = BlockFiles.merge(receiver, subset, true);
    return { rules: merged.rules, event: merged.events.at(-1), layers: merged.layers.length };
  }, { start, end });
  const a = links.event.source, b = links.event.actions[0].args.id;
  assert.notEqual(a, start);
  assert.notEqual(b, end);
  assert.equal(links.rules[start].title, 'First local');
  assert.equal(links.rules[end].afterScene, start);
  assert.equal(links.rules[a].title, 'Departure');
  assert.equal(links.rules[b].afterScene, a);
  assert.equal(links.layers, profile.project.layers.length);

  await p.click('[data-tab=blocks]');
  await p.click('#blockPacks');
  await p.click('#packNew');
  await p.uncheck('#packBuilder [data-id=walks] input');
  await p.click('#packBuilder [data-group=events]');
  const story = 'story-' + end;
  await p.check('#packBuilder [data-id="' + story + '"] input');
  const pack = await download('#packDownload', '.baypack');
  const manifest = JSON.parse(member(pack, 'pack.json'));
  assert.deepEqual(manifest.scenes, []);
  assert.deepEqual(manifest.events, [story]);
  await p.click('#blockPacks');
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.click('#packOpen')]);
  const [review] = await Promise.all([p.waitForResponse('**/api/packs/unpack'), chooser.setFiles(pack)]);
  const [entry] = (await review.json()).events;
  assert.equal(entry.focusRule, end);
  assert.deepEqual(entry.rules[end].route, part.rules[end].route);
  assert.equal(entry.rules[end].afterScene, start);
  await p.click('#packInstall');
  await p.locator('#packLibrary [data-pack="' + manifest.id + '"]').getByRole('button', { name: /Arrival/ }).click();
  assert.equal(await p.inputValue('#title'), 'Arrival');
  assert.equal(await p.evaluate(() => Object.keys(rules()).length), 2);

  await edit('#title', 'Local edit');
  await p.setInputFiles('#file', route);
  await p.waitForFunction(() => Object.values(rules()).some(r => r.title === 'Arrival'));
  const imported = await p.evaluate(() => ({ rules: rules(), selected }));
  assert.equal(imported.rules[end].title, 'Local edit');
  const added = Object.keys(imported.rules).find(id => imported.rules[id].title === 'Arrival');
  assert.notEqual(added, end);
  assert.equal(imported.rules[added].route.points[0].x, 1248);
  assert.equal(imported.selected, added);
  assert.equal(imported.rules[added].afterScene, start);
  assert.equal(Object.keys(imported.rules).length, 3);

  const actor = 'own_guest';
  fs.writeFileSync(path.join(temp, 'characters', actor + '.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" data-id="own_guest" data-name="Guest" viewBox="0 0 90 60">' +
    '<g data-bone="body" data-pivot="12 15"><rect width="32" height="44"/></g></svg>');
  await p.click('[data-tab=blocks]');
  await p.evaluate(item => BlockStudio.replace({ version: 1, title: 'Guests',
    layers: [{ id: 'pet', block: 'actor-cat', params: { item } }] }), actor);
  const responses = [];
  p.on('response', r => { if (new URL(r.url()).pathname === '/api/scenes/wallpaper') responses.push(r); });
  for (const cancel of [true, false]) {
    await p.click('#blockFileMenu');
    await p.click('#blockFiles button.primary');
    await p.waitForSelector('#blockPrivateActors');
    assert.equal(errors.shift(), '400 /api/scenes/wallpaper');
    assert.deepEqual((await responses.at(-1).json()).required_characters, [actor]);
    assert.match(await p.innerText('#blockPrivateActors li'), /own_guest/);
    if (cancel) {
      await p.click('#blockPrivateActors button:not(.primary)');
      await p.waitForSelector('#blockPrivateActors', { state: 'detached' });
    }
  }
  const wallpaper = await download('#blockPrivateActors button.primary', '.zip');
  assert.deepEqual(responses.map(r => r.request().postDataJSON().include_characters), [undefined, undefined, [actor]]);
  assert.match(member(wallpaper, 'characters.js'), /own_guest\.baychar/);
  console.log('Project routes, story archives, links, pack selection and private model consent passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
