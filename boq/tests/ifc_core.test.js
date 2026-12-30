// v3.2 Task 8: the IFC reader (Revit → Export → IFC): levels, rooms with names and numbers, walls with thickness and height,
// doors and windows on their walls; units converted, the site's turn dropped, the model moved to start at 0,0
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const I = require('../ifc_core.js'), W = require('../walls_core.js');
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6), (m || '') + ' expected ' + b + ' got ' + a);
const SAMPLE = path.join(__dirname, '../../ifc_sample_in/Pacific Continental Residence Sample.ifc');
// a point well inside an outline (the centroid when it is inside, else a grid point away from the edges)
function inside(o) { let c = [0, 0]; o.forEach(p => { c[0] += p[0] / o.length; c[1] += p[1] / o.length; });
  const d = p => Math.min(...o.map((a, i) => { const b = o[(i + 1) % o.length], v = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(v[0], v[1]) || 1,
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / L / L)); return Math.hypot(p[0] - a[0] - v[0] * t, p[1] - a[1] - v[1] * t); }));
  if (W.wcPointIn(c, o) && d(c) > 0.15) return c; const xs = o.map(p => p[0]), ys = o.map(p => p[1]); let best = null;
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.05) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 0.05) { const p = [x, y]; if (W.wcPointIn(p, o)) { const dd = d(p); if (!best || dd > best.d) best = { p, d: dd }; } }
  return best && best.p; }

test('mini.ifc (IFC4, millimetres): one level, four walls of 0.2 m, one room, one door', () => {
  const r = I.ifcParse(fs.readFileSync(path.join(__dirname, 'fixtures/mini.ifc'), 'latin1'));
  assert.equal(r.schema, 'IFC4'); near(r.unit, 0.001, 1e-12, 'millimetres'); assert.equal(r.storeys.length, 1);
  const s = r.storeys[0]; assert.equal(s.name, 'Ground'); assert.equal(s.walls.length, 4);
  s.walls.forEach(w => near(w.t, 0.2, 1e-9, 'thickness of ' + w.name)); s.walls.forEach(w => near(w.h, 2.8, 1e-9, 'height of ' + w.name));
  const S = s.walls.find(w => w.name === 'South'), E = s.walls.find(w => w.name === 'East');
  near(S.a[1], 0, 1e-9, 'the site turn is dropped: south wall level'); near(S.b[1], 0, 1e-9); near(Math.abs(S.b[0] - S.a[0]), 6, 1e-9, '6 m long'); near(Math.min(S.a[0], S.b[0]), 0, 1e-9, 'moved to start at 0,0');
  near(E.a[0], 6, 1e-9, 'east wall centre line (drawn on its outside face, layers inwards)'); near(E.b[0], 6, 1e-9); near(E.a[1], 0, 1e-9); near(E.b[1], 4, 1e-9);
  assert.equal(s.spaces.length, 1); const sp = s.spaces[0]; assert.equal(sp.name, 'Living'); assert.equal(sp.number, '01'); near(sp.area, 22.04, 1e-9, 'room 5.8 × 3.8'); near(sp.h, 2.8, 1e-9);
  near(W.wcRoomAt(W.wcHeal(s.walls), inside(sp.outline)).area, 22.04, 1e-6, 'the walls close the same room');
  assert.equal(s.openings.length, 1); const d = s.openings[0];
  assert.equal(d.kind, 'door'); near(d.w, 0.9, 1e-9); near(d.h, 2.1, 1e-9); near(d.sill, 0, 1e-9); assert.equal(d.wall, E.id, 'in the east wall'); near(d.s, 2, 1e-9, '2 m along it');
  assert.deepEqual(s.skipped, []);
  assert.deepEqual(s.zones.map(z => [z.name, z.spaces]), [['Apartment A', [sp.id]]], 'the zone (an apartment) with its room');
});
test('reading reports its progress', () => {
  const seen = []; I.ifcParse(fs.readFileSync(path.join(__dirname, 'fixtures/mini.ifc'), 'latin1'), f => seen.push(f));
  assert.ok(seen.length >= 2, 'progress reported'); assert.ok(seen.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= seen[i - 1])), 'from 0 to 1, rising'); assert.equal(seen[seen.length - 1], 1);
});
test('not an IFC file: a clear error', () => {
  assert.throws(() => I.ifcParse('hello'), /IFC/);
});
test('the Revit sample (Revit 2027, IFC 2x3, feet)', { skip: !fs.existsSync(SAMPLE) && 'sample not present' }, () => {
  const r = I.ifcParse(fs.readFileSync(SAMPLE, 'latin1'));
  assert.equal(r.schema, 'IFC2X3'); near(r.unit, 0.3048, 1e-12, 'feet'); assert.deepEqual(r.storeys.map(s => s.name), ['Grade', 'L1', 'Roof']);
  const L1 = r.storeys[1];
  assert.equal(L1.spaces.length, 26, 'rooms'); assert.ok(L1.spaces.every(s => s.name && s.number), 'every room has a name and a number');
  assert.ok(L1.spaces.some(s => s.name === 'Kitchen' && s.number === '04'), 'Kitchen 04');
  assert.equal(L1.walls.length, 68, 'walls standing on L1 (84 in the file: 13 foundations below the floor and 3 headers above doors are not)');
  assert.equal(L1.skipped.filter(s => /foundation/.test(s.reason || '')).length, 13, 'foundations listed'); assert.equal(L1.skipped.filter(s => /header/.test(s.reason || '')).length, 3, 'headers listed'); assert.equal(L1.openings.filter(o => o.kind === 'door').length, 24, 'doors'); assert.equal(L1.openings.filter(o => o.kind === 'window').length, 23, 'windows');
  assert.equal(L1.skipped.filter(s => s.kind === 'curtain wall').length, 2, 'two curtain walls listed as skipped');
  assert.ok(L1.walls.every(w => w.t > 0.01 && w.t < 0.8 && w.h > 0.3), 'walls have thickness and height');
  const xs = [].concat(...L1.walls.map(w => [w.a[0], w.b[0]])), ys = [].concat(...L1.walls.map(w => [w.a[1], w.b[1]]));
  const size = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)].sort((a, b) => a - b);
  near(size[0], 12.2, 0.05, 'footprint short side (square to the axes once the site turn is dropped)'); near(size[1], 28.1, 0.05, 'footprint long side');
  L1.openings.forEach(o => { const w = L1.walls.find(x => x.id === o.wall); assert.ok(w, 'opening ' + o.name + ' sits on a wall'); const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); assert.ok(o.s >= -0.01 && o.s <= L + 0.01, 'within its wall'); });
  // the walls, fitted to Revit's rooms (separation lines, not room-bounding walls), close every room to within 1 % of its area
  const fit = W.wcFitRooms(L1.walls, L1.spaces), faces = W.wcFaces(fit.walls);
  assert.ok(fit.walls.some(w => w.sep), 'open-plan rooms get separation lines'); assert.ok(fit.walls.some(w => w.nb), 'walls the corridor runs across are not room-bounding');
  L1.spaces.forEach(sp => { assert.ok(sp.outline.length >= 3 && sp.area > 0.2, sp.name + ' outline'); const f = W.wcRoomAt(fit.walls, inside(sp.outline), faces);
    assert.ok(f, sp.number + ' ' + sp.name + ' is closed by the walls'); assert.ok(Math.abs(f.area - sp.area) / sp.area <= 0.01, sp.number + ' ' + sp.name + ': ' + f.area.toFixed(3) + ' vs ' + sp.area.toFixed(3)); });
});
test('units: the same file declared in metres reads as metres (a 6000 m wall)', () => {
  const txt = fs.readFileSync(path.join(__dirname, 'fixtures/mini.ifc'), 'latin1').replace('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)', 'IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)');
  const r = I.ifcParse(txt); near(r.unit, 1, 1e-12, 'metres'); assert.equal(r.unitName, 'm');
  const S = r.storeys[0].walls.find(w => w.name === 'South'); near(Math.abs(S.b[0] - S.a[0]), 6000, 1e-6); near(S.t, 200, 1e-9);
});
test('things on no level are listed, not dropped silently', () => {
  const txt = fs.readFileSync(path.join(__dirname, 'fixtures/mini.ifc'), 'latin1').replace('(#100,#110,#120,#130,#400),#50)', '(#100,#110,#120,#400),#50)');   // the west wall left out of the level
  const r = I.ifcParse(txt); assert.equal(r.storeys[0].walls.length, 3);
  assert.deepEqual(r.unplaced, [{ kind: 'wall', name: 'West' }], 'the west wall is listed as on no level');
  assert.deepEqual(I.ifcParse(fs.readFileSync(path.join(__dirname, 'fixtures/mini.ifc'), 'latin1')).unplaced, []);
});
