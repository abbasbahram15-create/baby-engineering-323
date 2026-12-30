// v3.2 Task 1: walls lead — the wall geometry core (walls, joints, rooms from walls, moves, drawing, kinds, totals)
const test = require('node:test'), assert = require('node:assert');
const W = require('../walls_core.js');
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6), (m || '') + ' expected ' + b + ' got ' + a);
const wall = (id, a, b, t) => ({ id, a, b, t: t == null ? 0.2 : t });
// a 6 × 4 box of 0.2 m walls on centre lines
const box = (x0, y0, x1, y1, t, p) => [wall((p || '') + 's', [x0, y0], [x1, y0], t), wall((p || '') + 'e', [x1, y0], [x1, y1], t), wall((p || '') + 'n', [x1, y1], [x0, y1], t), wall((p || '') + 'w', [x0, y1], [x0, y0], t)];
const areaAt = (ws, pt) => { const f = W.wcRoomAt(ws, pt); return f ? f.area : null; };

test('a box of four walls is one room, inside faces only', () => {
  const ws = box(0, 0, 6, 4);
  const faces = W.wcFaces(ws); assert.equal(faces.length, 1);
  near(faces[0].area, 5.8 * 3.8, 1e-9, 'area');
  near(faces[0].perim, 2 * (5.8 + 3.8), 1e-9, 'perimeter');
  assert.equal(faces[0].edges.length, 4); assert.deepEqual(faces[0].edges.map(e => e.wall).sort(), ['e', 'n', 's', 'w']);
});
test('a dividing wall (T-junctions at both ends) makes two rooms', () => {
  const ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);
  const f = W.wcFaces(ws); assert.equal(f.length, 2);
  near(areaAt(ws, [1, 1]), 2.85 * 3.8, 1e-9, 'left'); near(areaAt(ws, [5, 1]), 2.85 * 3.8, 1e-9, 'right');
});
test('a wall ending inside another wall’s thickness is joined to its centre line (T)', () => {
  const ws = W.wcHeal(box(0, 0, 6, 4).concat([wall('d', [3, 0.1], [3, 3.9], 0.1)]));
  const d = ws.find(w => w.id === 'd'); near(d.a[1], 0, 1e-9, 'start on the south wall'); near(d.b[1], 4, 1e-9, 'end on the north wall');
  assert.equal(W.wcFaces(ws).length, 2);
});
test('an L-shaped house of six walls is one L room', () => {
  const ws = [wall('1', [0, 0], [6, 0]), wall('2', [6, 0], [6, 3]), wall('3', [6, 3], [3, 3]), wall('4', [3, 3], [3, 6]), wall('5', [3, 6], [0, 6]), wall('6', [0, 6], [0, 0])];
  const f = W.wcFaces(ws); assert.equal(f.length, 1);
  near(f[0].area, 5.8 * 2.8 + 2.8 * 3.0, 1e-9, 'L area');   // (0.1..5.9)×(0.1..2.9) + (0.1..2.9)×(2.9..5.9)
});
test('a box turned by 30° keeps its area; an octagon of 8 walls closes', () => {
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6), r = p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  const ws = box(0, 0, 6, 4).map(w => Object.assign({}, w, { a: r(w.a), b: r(w.b) }));
  near(W.wcFaces(ws)[0].area, 5.8 * 3.8, 1e-9, 'turned box');
  const oct = []; for (let i = 0; i < 8; i++) { const a0 = i * Math.PI / 4, a1 = (i + 1) * Math.PI / 4; oct.push(wall('o' + i, [3 * Math.cos(a0), 3 * Math.sin(a0)], [3 * Math.cos(a1), 3 * Math.sin(a1)], 0.2)); }
  const f = W.wcFaces(oct); assert.equal(f.length, 1); assert.ok(f[0].area > 20 && f[0].area < 25.5, 'octagon area ' + f[0].area);
  assert.ok(W.wcRoomAt(oct, [0, 0]), 'the middle is inside');
});
test('moving a wall resizes the rooms on both sides and keeps the corners joined', () => {
  let ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);
  ws = W.wcMoveWall(ws, 'd', 0.5);
  const d = ws.find(w => w.id === 'd'); near(d.a[0], 3.5); near(d.b[0], 3.5);
  near(areaAt(ws, [1, 1]), 3.35 * 3.8, 1e-9, 'left grew'); near(areaAt(ws, [5, 1]), 2.35 * 3.8, 1e-9, 'right shrank');
  // the east wall moved out: north and south walls stretch with it
  ws = W.wcMoveWall(box(0, 0, 6, 4), 'e', 1);
  near(ws.find(w => w.id === 's').b[0], 7); near(ws.find(w => w.id === 'n').a[0], 7); near(areaAt(ws, [1, 1]), 6.8 * 3.8, 1e-9, 'stretched');
});
test('picking up a room: it moves with its own walls; dropped against another room it docks and both keep their size', () => {
  // two separate boxes: living 5.5 × 4.5 inside (walls 0.2 outside the faces), kitchen 4 × 3.2 inside, far to the right
  const L = box(-0.1, -0.1, 5.6, 4.6, 0.2, 'L'), K = box(9.9, -0.1, 14.1, 3.3, 0.2, 'K');
  let ws = L.concat(K); near(areaAt(ws, [1, 1]), 5.5 * 4.5, 1e-9); near(areaAt(ws, [11, 1]), 4 * 3.2, 1e-9);
  // move the kitchen left by 4.2 m: its west face meets the living room's east wall's outer face (5.7) → docks
  const r = W.wcMoveRoom(ws, [11, 1], [-4.3, 0], { snap: 0.3 });
  ws = r.walls; near(areaAt(ws, r.pt), 4 * 3.2, 1e-9, 'kitchen keeps its size'); near(areaAt(ws, [1, 1]), 5.5 * 4.5, 1e-9, 'living keeps its size');
  assert.equal(ws.length, 7, 'the facing walls merged into one shared wall (8 − 1)');
  const kinds = W.wcKinds(ws, [{ id: 'liv', pt: [1, 1] }, { id: 'kit', pt: r.pt }]);
  assert.equal([...kinds.values()].filter(k => k === 'inside').length, 1, 'one wall between the two rooms');
});
test('a connected room picked up leaves the shared wall to its neighbour', () => {
  let ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);
  const r = W.wcMoveRoom(ws, [5, 1], [0, 10], { snap: 0.3 });
  near(areaAt(r.walls, [1, 1]), 2.85 * 3.8, 1e-6, 'the left room is still closed (it keeps the dividing wall)');
  assert.ok(W.wcRoomAt(r.walls, r.pt), 'the moved room is closed on its own');
});
test('split, delete and add walls', () => {
  let ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);
  ws = W.wcDelete(ws, 'd'); assert.equal(W.wcFaces(ws).length, 1, 'one room again');
  ws = W.wcAdd(ws, [2, 0.05], [2, 3.95], 0.1); assert.equal(W.wcFaces(ws).length, 2, 'a drawn wall snapped to both walls makes two rooms');
  ws = W.wcSplit(ws, 's', 1); assert.equal(ws.filter(w => w.id === 's' || w.id.indexOf('s~') === 0).length, 2, 'south wall in two pieces');
  assert.equal(W.wcFaces(ws).length, 2, 'still two rooms');
  assert.equal(W.wcRoomAt(ws, [10, 10]), null, 'outside is no room');
});
test('snapping: wall ends, points on walls, square to the previous point, 5 cm', () => {
  const ws = box(0, 0, 6, 4);
  assert.deepEqual(W.wcSnap(ws, [5.9, 4.15]).p, [6, 4]); assert.equal(W.wcSnap(ws, [5.9, 4.15]).kind, 'end');
  const on = W.wcSnap(ws, [2.43, 0.12]); assert.equal(on.kind, 'on'); near(on.p[1], 0);
  const sq = W.wcSnap(ws, [10.03, 7.1], { from: [10, 2] }); assert.equal(sq.kind, 'square'); near(sq.p[0], 10);
  const g = W.wcSnap(ws, [12.33, 9.87]); assert.equal(g.kind, 'grid'); near(g.p[0], 12.35, 1e-9); near(g.p[1], 9.85, 1e-9);
});
test('kinds and totals: each wall once; a party pair counts both walls, single counts one', () => {
  const ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);
  const kinds = W.wcKinds(ws, [{ id: 'a', pt: [1, 1] }, { id: 'b', pt: [5, 1] }]);
  assert.equal(kinds.get('d'), 'inside'); assert.equal(kinds.get('n'), 'outside');
  const t = W.wcTotals(ws, kinds); near(t.inside, 3.8, 1e-9, 'the divider once, its clear length'); near(t.outside, 4 * 2.85 + 2 * 3.8, 1e-9, 'outside walls, clear lengths on the room faces');
  const k2 = W.wcKinds(ws, [{ id: 'a', pt: [1, 1], group: 'A' }, { id: 'b', pt: [5, 1], group: 'B' }]); assert.equal(k2.get('d'), 'party');
  near(W.wcTotals(ws, k2, new Set(['d'])).party, 0, 1e-9, 'a wall left out of the count');
});
test('temporary dimensions: the clear distance to the next parallel walls', () => {
  const ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);
  const dims = W.wcTempDims(ws, 'd').sort((a, b) => a.side - b.side);
  assert.equal(dims.length, 2); near(dims[0].dist, 2.85, 1e-9); near(dims[1].dist, 2.85, 1e-9);
});

// ---------- v3.2 Task 2: a 3.1 room layout becomes walls, no room changes size ----------
const rect = (id, x, y, L, Wd, extra) => Object.assign({ id, outline: [[x, y], [x + L, y], [x + L, y + Wd], [x, y + Wd]] }, extra || {});
const area = o => Math.abs(W.wcPolyArea(o));
function sameAreas(items, res, msg) {
  items.forEach(it => { const f = W.wcRoomAt(res.walls, res.pts[it.id]); assert.ok(f, msg + ': ' + it.id + ' is enclosed'); near(f.area, area(it.outline), 1e-6, msg + ': ' + it.id + ' area'); });
}
test('3.1 → walls: living room and kitchen (0.10 m apart) keep their areas exactly', () => {
  const items = [rect('liv', 0, 0, 5.5, 4.5), rect('kit', 5.6, 0, 4, 3.2)];
  const res = W.wcFromRooms(items, { thk: { outside: 0.2 } }); sameAreas(items, res, 'p4'); assert.deepEqual(res.bad, []);
  const k = W.wcKinds(res.walls, [{ id: 'liv', pt: res.pts.liv }, { id: 'kit', pt: res.pts.kit }]);
  near(W.wcTotals(res.walls, k).inside, 3.2, 1e-6, 'one shared wall, as long as the kitchen');
});
test('3.1 → walls: the guide house (8 rooms around a hall space) keeps every area', () => {
  const P = { liv: [0.5, 0, 5.5, 4.5], cor: [0, 4.6, 6, 1.4], kit: [6.1, 0.1, 4, 3.2], bath: [10.2, 3.4, 2, 2.6], wc: [10.2, 1.8, 1.8, 1.5], mas: [0, 6.1, 4.5, 4], b2: [4.6, 6.1, 4, 3.5], b3: [8.7, 6.1, 3.6, 3.2] };
  const items = Object.keys(P).map(k => rect(k, ...P[k]));
  const res = W.wcFromRooms(items, { thk: { outside: 0.2 } }); sameAreas(items, res, 'guide'); assert.deepEqual(res.bad, []);
  const hall = W.wcRoomAt(res.walls, [8.1, 4.7]); assert.ok(hall, 'the hall space between the rooms is closed'); near(hall.area, 3.8 * 2.4, 1e-6, 'hall space between the 0.2 m walls of the rooms around it');
});
test('3.1 → walls: rooms 0.30 m apart share a 0.30 m wall; 1.5 m apart get their own walls', () => {
  let items = [rect('a', 0, 0, 3, 3), rect('b', 3.3, 0, 3, 3)];
  let res = W.wcFromRooms(items, { thk: { outside: 0.2 } }); sameAreas(items, res, '0.30');
  assert.ok(res.walls.some(w => Math.abs(w.t - 0.3) < 1e-9), 'a 0.30 m wall between them');
  items = [rect('a', 0, 0, 3, 3), rect('b', 4.5, 0, 3, 3)];
  res = W.wcFromRooms(items, { thk: { outside: 0.2 } }); sameAreas(items, res, '1.5');
  const k = W.wcKinds(res.walls, [{ id: 'a', pt: res.pts.a }, { id: 'b', pt: res.pts.b }]); assert.equal([...k.values()].filter(x => x === 'inside').length, 0, 'no shared wall');
});
test('3.1 → walls: a door on the living room’s right edge lands on the wall it shares with the kitchen', () => {
  const items = [rect('liv', 0, 0, 5.5, 4.5, { openings: [{ kind: 'door', widthM: 0.9, heightM: 2.1, edge: 1, pos: 1.6 }] }), rect('kit', 5.6, 0, 4, 3.2)];
  const res = W.wcFromRooms(items, { thk: { outside: 0.2 } }); assert.equal(res.openings.length, 1);
  const op = res.openings[0], w = res.walls.find(x => x.id === op.wall); near(w.t, 0.1, 1e-9, 'on the 0.10 m shared wall');
  const d = [w.b[0] - w.a[0], w.b[1] - w.a[1]], L = Math.hypot(d[0], d[1]), at = [w.a[0] + d[0] / L * op.s, w.a[1] + d[1] / L * op.s];
  near(at[1], 1.6, 1e-6, 'at 1.6 m up the edge'); assert.equal(op.owner, 'liv'); near(op.w, 0.9); near(op.h, 2.1); assert.equal(op.kind, 'door');
});

// ---------- v3.2 Task 5: doors of two rooms landing on the same shared wall do not overlap ----------
test('3.1 → walls: the living room’s and the kitchen’s doors on their shared wall are placed side by side, not on top of each other', () => {
  const items = [rect('liv', 0, 0, 5.5, 4.5, { openings: [{ kind: 'door', widthM: 0.9, heightM: 2.1, count: 1 }] }), rect('kit', 5.6, 0, 4, 3.2, { openings: [{ kind: 'door', widthM: 0.9, heightM: 2.1, count: 1 }] })];
  const res = W.wcFromRooms(items, { thk: { outside: 0.2 } }); assert.equal(res.openings.length, 2);
  const [a, b] = res.openings; assert.equal(a.wall, b.wall, 'both on the shared wall');
  assert.ok(Math.abs(a.s - b.s) >= 0.9 - 1e-9, 'not overlapping (' + a.s + ', ' + b.s + ')');
  const w = res.walls.find(x => x.id === a.wall), L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  [a, b].forEach(o => assert.ok(o.s - o.w / 2 >= -1e-9 && o.s + o.w / 2 <= L + 1e-9, 'inside the wall'));
});

// ---------- v3.2 Task 6: drawing square to the previous point stays square, stopping on the wall it meets ----------
test('snapping while drawing: a nearly upright line stays upright and stops on the wall it meets (not on a corner 5 cm aside)', () => {
  const ws = box(0, 0, 6, 4);
  const q = W.wcSnap(ws, [5.93, 4.03], { from: [5.9, -3] }); assert.equal(q.kind, 'on'); near(q.p[0], 5.9, 1e-9, 'x kept from the previous point'); near(q.p[1], 4, 1e-9, 'on the north wall');
});

// ---------- 3.2.2 line 35: a 3.1 plan becomes walls without merging rooms (walls on one line never lie on top of each other) ----------
const perimAt = (ws, pt) => { const f = W.wcRoomAt(ws, pt); return f ? f.perim : null; };
const on1 = (w, x) => !w.c && Math.abs(w.a[0] - x) < 1e-9 && Math.abs(w.b[0] - x) < 1e-9;
// two walls on one line that share more than 0.1 mm of it (upright and level walls)
const overlaps = ws => { const out = [], L = ws.filter(w => !w.c); L.forEach((a, i) => L.slice(i + 1).forEach(b => [0, 1].forEach(k => { const q = 1 - k;
  if ([a.b, b.a, b.b].some(p => Math.abs(p[k] - a.a[k]) > 1e-6)) return;
  const lo = Math.max(Math.min(a.a[q], a.b[q]), Math.min(b.a[q], b.b[q])), hi = Math.min(Math.max(a.a[q], a.b[q]), Math.max(b.a[q], b.b[q])); if (hi - lo > 1e-4) out.push(a.id + '/' + b.id); }))); return out; };
const slanted = ws => ws.filter(w => !w.c && Math.abs(w.a[0] - w.b[0]) > 1e-7 && Math.abs(w.a[1] - w.b[1]) > 1e-7).map(w => w.id);
test('3.1 → walls: two rooms of different depth, 20 cm apart with 20 cm outside walls, stay two rooms', () => {
  const items = [rect('A', 0, 0, 3, 4), rect('B', 3.2, 0, 3, 3)], res = W.wcFromRooms(items, { thk: { outside: 0.2 }, maxGap: 0.4 });
  assert.deepEqual(res.bad, []); sameAreas(items, res, '20 cm'); near(perimAt(res.walls, res.pts.A), 14, 1e-9, 'A'); near(perimAt(res.walls, res.pts.B), 12, 1e-9, 'B');
  assert.deepEqual(overlaps(res.walls), []);
  const t = W.wcTotals(res.walls, W.wcKinds(res.walls, items.map(i => ({ id: i.id, pt: res.pts[i.id] })))); near(t.all, 23, 1e-6, 'each wall counted once'); near(t.inside, 3.1, 1e-6, 'inside');
});
test('3.1 → walls: one long room beside two (a T): 18.6, 9 and 9, at 20 cm and at 10 cm with 10 cm outside walls', () => {
  for (const [g, out] of [[0.2, 0.2], [0.1, 0.1]]) { const items = [rect('A', 0, 0, 3, 6 + g), rect('B', 3 + g, 0, 3, 3), rect('C', 3 + g, 3 + g, 3, 3)];
    const res = W.wcFromRooms(items, { thk: { outside: out }, maxGap: 0.4 }); assert.deepEqual(res.bad, []); sameAreas(items, res, 'T ' + g); assert.deepEqual(overlaps(res.walls), [], 'gap ' + g); }
});
test('3.1 → walls: living room, kitchen 20 cm beside it and bedroom 20 cm above the kitchen; their doors stand on the wall under them', () => {
  const door = pos => ({ openings: [{ kind: 'door', widthM: 0.9, heightM: 2.1, edge: 3, pos }] });
  const items = [rect('liv', 0, 0, 5.5, 4.5), rect('kit', 5.7, 0, 4, 3.2, door(1.6)), rect('mas', 5.7, 3.4, 4, 4.5, door(3.9))];
  const res = W.wcFromRooms(items, { thk: { outside: 0.2 }, maxGap: 0.4 }); assert.deepEqual(res.bad, []); sameAreas(items, res, 'app'); assert.equal(res.openings.length, 2);
  [[1.6, 'kit'], [4, 'mas']].forEach(([y, owner]) => { const o = res.openings.find(x => x.owner === owner), w = res.walls.find(x => x.id === o.wall), L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    near(w.a[0], 5.6, 1e-9, owner); assert.ok(o.s - o.w / 2 >= -1e-9 && o.s + o.w / 2 <= L + 1e-9, owner + ': the whole door is on its wall'); near(w.a[1] + (w.b[1] - w.a[1]) / L * o.s, y, 1e-6, owner + ' door'); });
});
test('walls on one line: a piece inside another goes, a thinner one is cut back, a zero-thick line and a wall that bounds no room are left', () => {
  const w1 = wall('w1', [3.1, -0.1], [3.1, 3.1]), w2 = wall('w2', [3.1, 3.1], [3.1, 6.3]), w5 = wall('w5', [3.1, 3], [3.1, 3.2]);
  assert.deepEqual(W.wcTidyLines([w1, w2, w5]), [w1, w2]);
  assert.deepEqual(W.wcTidyLines([wall('thin', [0, 0], [4, 0], 0.1), wall('thick', [3, 0], [7, 0], 0.2)]).map(w => [w.id, w.a, w.b]), [['thin', [0, 0], [3, 0]], ['thick', [3, 0], [7, 0]]]);
  assert.deepEqual(W.wcTidyLines([wall('small', [1, 0], [2, 0]), wall('big', [4, 0], [0, 0])]).map(w => w.id), ['big'], 'the smaller one goes, whichever was first');
  assert.deepEqual(W.wcTidyLines([wall('thin', [6, 0], [0, 0], 0.1), wall('thick', [2, 0], [3, 0], 0.2)]).map(w => [w.id, w.a, w.b, w.t]), [['thin', [2, 0], [0, 0], 0.1], ['thick', [2, 0], [3, 0], 0.2], ['w3', [6, 0], [3, 0], 0.1]], 'a thin wall past both ends of a thick one goes on beyond it');
  const keep = [wall('a', [0, 0], [4, 0]), Object.assign(wall('line', [1, 0], [2, 0], 0), { c: 1 }), Object.assign(wall('low', [1, 0], [3, 0]), { nb: 1 })]; assert.deepEqual(W.wcTidyLines(keep), keep);
  const apart = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1), wall('side', [6, 4], [9, 4])]); assert.deepEqual(W.wcTidyLines(apart), apart, 'nothing on one line overlaps: nothing changes');
});
// the 600 random layouts of the 3.2 review, always the same ones: rows of rooms 10, 15, 20 or 25 cm apart
const layouts = () => { let seed = 99; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, out = [];
  for (let k = 0; k < 600; k++) { const items = [], cols = 2 + Math.floor(rnd() * 3), gap = [0.1, 0.15, 0.2, 0.25][Math.floor(rnd() * 4)]; let x = 0;
    for (let i = 0; i < cols; i++) { const w = 2 + Math.round(rnd() * 40) / 20, rows = 1 + Math.floor(rnd() * 3); let y = 0; for (let j = 0; j < rows; j++) { const d = 2 + Math.round(rnd() * 40) / 20; items.push(rect('r' + i + '_' + j, x, y, w, d)); y += d + gap; } x += w + gap; }
    out.push({ gap, items }); } return out; };
test('3.1 → walls: 600 random layouts: no room merges at any gap, and the layouts 3.2 turned into walls correctly come out identical', () => {
  const H = require('node:crypto').createHash('sha1'); let same = 0, off20 = 0, worst = 0;
  layouts().forEach(({ gap, items }) => { const r = W.wcFromRooms(items), F = W.wcFaces(r.walls); assert.deepEqual(r.bad, []);
    const e = Math.max(...items.map(it => { const f = W.wcRoomAt(r.walls, r.pts[it.id], F); return f ? Math.abs(f.area - area(it.outline)) : 99; })); worst = Math.max(worst, e);
    if (gap === 0.2) { if (e > 1e-6) off20++; } else if (e <= 1e-6) { same++; H.update(JSON.stringify([r.walls, r.openings, r.pts])); } });
  assert.equal(off20, 0, 'rooms 20 cm apart keep their sizes'); assert.ok(worst < 0.0251, 'the known few cm² at 10 and 15 cm gaps, no more: ' + worst);
  assert.equal(same, 395); assert.equal(H.digest('hex'), '749347fd8e6bc6e6568b90a3116a4f45e97d78d5', 'the same walls as 3.2.1 made');
});

// ---------- 3.2.2 line 38: moving a wall leaves its neighbour in line and the next room alone ----------
const at = (ws, id) => { const w = ws.find(x => x.id === id); return w && [w.a, w.b]; };
test('moving one arm of a cross leaves the wall in line with it where it is, straight', () => {
  const through = box(0, 0, 8, 6).concat([wall('h', [0, 3], [8, 3], 0.1), wall('up', [4, 3], [4, 6], 0.1), wall('dn', [4, 0], [4, 3], 0.1)]);
  const arms = box(0, 0, 8, 6).concat([wall('l', [0, 3], [4, 3], 0.1), wall('r', [4, 3], [8, 3], 0.1), wall('up', [4, 3], [4, 6], 0.1), wall('dn', [4, 0], [4, 3], 0.1)]);
  for (const ws of [through, arms]) for (const d of [0.5, -0.5]) { const m = W.wcMoveWall(ws, 'up', d);
    assert.deepEqual(at(m, 'dn'), [[4, 0], [4, 3]]); assert.deepEqual(at(m, 'up'), [[4 + d, 3], [4 + d, 6]]); assert.deepEqual(slanted(m), []); assert.deepEqual(overlaps(m), []); assert.equal(m.length, ws.length);
    near(areaAt(m, [1, 1]), 10.9725, 1e-9, 'below left'); near(areaAt(m, [7, 1]), 10.9725, 1e-9, 'below right'); near(areaAt(m, [1, 5]), d > 0 ? 12.3975 : 9.5475, 1e-9, 'above left'); near(areaAt(m, [7, 5]), d > 0 ? 9.5475 : 12.3975, 1e-9, 'above right'); }
});
test('two rooms side by side turned into walls: moving one room’s outside wall out or in leaves the other room as it was', () => {
  for (const g of [0.1, 0.2, 0.25]) { const res = W.wcFromRooms([rect('A', 0, 0, 3, 3), rect('B', 3 + g, 0, 3, 3)], { thk: { outside: 0.2 }, maxGap: 0.4 });
    const s = res.walls.find(w => !w.c && Math.abs(w.a[1] + 0.1) < 1e-9 && Math.abs(w.b[1] + 0.1) < 1e-9 && Math.min(w.a[0], w.b[0]) < 1), out = s.b[0] > s.a[0] ? 1 : -1;   // + moves it to the right of a→b
    for (const d of [0.5, -0.5]) { const m = W.wcMoveWall(res.walls, s.id, out * d); assert.deepEqual(slanted(m), [], 'gap ' + g); assert.equal(m.length, res.walls.length);
      near(areaAt(m, res.pts.A), 9 + 3 * d, 1e-6, 'A'); near(areaAt(m, res.pts.B), 9, 1e-9, 'B'); near(perimAt(m, res.pts.B), 12, 1e-9, 'B perimeter'); } }
});
test('two rooms of different depth: the shorter room’s far wall moved in does not cut the shared wall away from the longer room', () => {
  for (const g of [0.1, 0.2, 0.25]) { const res = W.wcFromRooms([rect('A', 0, 0, 3, 4), rect('B', 3 + g, 0, 3, 3)], { thk: { outside: 0.2 }, maxGap: 0.4 });
    const n = res.walls.find(w => !w.c && Math.abs(w.a[1] - 3.1) < 1e-9 && Math.abs(w.b[1] - 3.1) < 1e-9), out = n.b[0] > n.a[0] ? -1 : 1, m = W.wcMoveWall(res.walls, n.id, out * -0.5);
    assert.deepEqual(slanted(m), [], 'gap ' + g); near(areaAt(m, res.pts.A), 12, 1e-6, 'A stays closed, gap ' + g); near(areaAt(m, res.pts.B), 7.5, 1e-6, 'B, gap ' + g); }
});
test('a wall cut in two, one half moved: a short wall joins the halves; moved back, it is gone again', () => {
  const m = W.wcMoveWall(W.wcSplit(box(0, 0, 6, 4), 's', 3), 's', 1);
  assert.deepEqual(slanted(m), []); assert.equal(m.length, 6); assert.deepEqual(at(m, 's~1'), [[3, 0], [6, 0]]);
  const j = m.find(w => !['s', 's~1', 'e', 'n', 'w'].includes(w.id)); assert.deepEqual([j.a, j.b, j.t], [[3, 0], [3, -1], 0.2]); assert.equal(W.wcFaces(m).length, 1); near(areaAt(m, [1, 1]), 24.84, 1e-9, 'the room follows');
  for (const back of [W.wcMoveWall(m, 's', -1), W.wcMoveWall(m, 's~1', 1)]) { assert.deepEqual(back.map(w => w.id).sort(), ['e', 'n', 's', 's~1', 'w'], 'no wall of no length left'); assert.deepEqual(slanted(back), []); }
  near(areaAt(W.wcMoveWall(m, 's', -1), [1, 1]), 22.04, 1e-9, 'as before');
});
test('a wall with no wall in line moves exactly as in 3.2', () => {
  const ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1), wall('x', [3, 2], [6, 2], 0.1)]);
  assert.deepEqual(W.wcMoveWall(ws, 'd', 0.5), box(0, 0, 6, 4).concat([wall('d', [3.5, 0], [3.5, 4], 0.1), wall('x', [3.5, 2], [6, 2], 0.1)]));
});
test('on a floor, the wall of an apartment in line with a moved wall is not used to close the joint', () => {
  // corridor wall c1 runs on from the apartment's south wall g:s; the apartment's west wall g:w starts at that joint
  const apt = box(4, 0, 8, 4, 0.2, 'u#0:').map(w => Object.assign(w, { g: 'u#0' })), ws = [wall('c1', [0, 0], [4, 0]), wall('c2', [0, 0], [0, 4]), wall('c3', [0, 4], [4, 4])].concat(apt);
  const own = ws2 => ws2.filter(w => !w.g), m = W.wcMoveWall(ws, 'c1', 1);
  assert.deepEqual(m.filter(w => w.g), apt, 'the apartment’s walls stay'); assert.equal(own(m).length, 4, 'a short wall of the floor closes the corridor'); near(areaAt(own(m).concat(apt), [2, 2]), 3.8 * 4.8, 1e-9, 'corridor');
});
// the review's 2,000 random moves in plans of 3 to 11 rooms (always the same ones)
test('2,000 random wall moves: no wall slants, no room opens or merges', () => {
  let seed = 777, moves = 0; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)], r2 = v => Math.round(v * 20) / 20;
  const plan = (X, Y, n) => { const ws = [], cells = [[0, 0, X, Y]], put = (a, b, t) => ws.push(wall('w' + (ws.length + 1), a, b, t)); put([0, 0], [X, 0]); put([X, 0], [X, Y]); put([X, Y], [0, Y]); put([0, Y], [0, 0]);
    for (let k = 0; k < n; k++) { const big = cells.filter(c => Math.max(c[2] - c[0], c[3] - c[1]) >= 4); if (!big.length) break; const c = pick(big), i = cells.indexOf(c), [x0, y0, x1, y1] = c;
      if (x1 - x0 >= y1 - y0) { const x = r2(x0 + 1.5 + rnd() * (x1 - x0 - 3)); put([x, y0], [x, y1], 0.1); cells.splice(i, 1, [x0, y0, x, y1], [x, y0, x1, y1]); }
      else { const y = r2(y0 + 1.5 + rnd() * (y1 - y0 - 3)); put([x0, y], [x1, y], 0.1); cells.splice(i, 1, [x0, y0, x1, y], [x0, y, x1, y1]); } } return ws; };
  for (let k = 0; k < 400; k++) { let ws = plan(ri(8, 20), ri(6, 15), ri(2, 10)); const n0 = W.wcFaces(ws).length;
    for (let j = 0; j < 5; j++) { const w = pick(ws), lim = Math.min(0.5, ...W.wcTempDims(ws, w.id).map(t => t.dist - 0.3)); if (!(lim > 0.05)) continue; const d = (rnd() < 0.5 ? -1 : 1) * r2(0.05 + rnd() * (lim - 0.05)); if (!d) continue;
      ws = W.wcMoveWall(ws, w.id, d); moves++; assert.deepEqual(slanted(ws), [], 'plan ' + k + ' move ' + j); assert.equal(W.wcFaces(ws).length, n0, 'rooms of plan ' + k + ' after move ' + j); assert.ok(ws.every(x => Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) > 1e-4)); } }
  assert.equal(moves, 2000);
});

// ---------- 3.2.2 line 39: doors and windows stay where they are when walls are cut, moved or picked up ----------
// a house 8 × 4: one south wall 's' and one north wall 'n' over both rooms, 'd' between them
const house39 = () => box(0, 0, 8, 4).concat([wall('d', [4, 0], [4, 4], 0.1)]);
const ops39 = () => [{ id: 'wl', wall: 's', s: 2, w: 1.2, h: 1.2, sill: 0.9, kind: 'window', owner: 'L' }, { id: 'wr', wall: 's', s: 6, w: 1.2, h: 1.2, sill: 0.9, kind: 'window', owner: 'R' }];
const at39 = (ws, o) => { const w = ws.find(x => x.id === o.wall); assert.ok(w, o.id + ' has a wall'); const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); assert.ok(o.s >= -1e-9 && o.s <= L + 1e-9, o.id + ' lies on its wall'); return [0, 1].map(i => Math.round((w.a[i] + (w.b[i] - w.a[i]) / L * o.s) * 1e6) / 1e6); };
const by39 = (r, id) => r.openings.find(o => o.id === id);
test('line 39: a wall cut in two: the window beyond the cut goes to the far piece, at the same place', () => {
  const ws = house39(), cut = W.wcSplit(ws, 's', 4), r = W.wcCarryOpenings(ws, cut, ops39());
  assert.deepEqual(r.lost, []); assert.deepEqual(by39(r, 'wl'), ops39()[0], 'the near window is untouched');
  assert.deepEqual([by39(r, 'wr').wall, by39(r, 'wr').s], ['s~1', 2]); assert.deepEqual(at39(cut, by39(r, 'wr')), [6, 0]);
});
test('line 39: the west wall moved in and out: the windows of the south wall do not slide', () => {
  const ws = house39(); [-1, 1].forEach(d => { const m = W.wcMoveWall(ws, 'w', d), r = W.wcCarryOpenings(ws, m, ops39()); assert.notDeepEqual(m.find(w => w.id === 's').a, [0, 0]);
    assert.deepEqual(at39(m, by39(r, 'wl')), [2, 0]); assert.deepEqual(at39(m, by39(r, 'wr')), [6, 0]); assert.deepEqual(r.lost, []); });
});
test('line 39: a wall moved sideways takes its own windows with it', () => {
  const ws = house39(), out = W.wcMoveWall(ws, 's', 0.5), y = out.find(w => w.id === 's').a[1], r = W.wcCarryOpenings(ws, out, ops39());
  assert.ok(Math.abs(y) === 0.5); assert.deepEqual(at39(out, by39(r, 'wl')), [2, y]); assert.deepEqual(at39(out, by39(r, 'wr')), [6, y]);
});
test('line 39: a room picked up takes its own window; the neighbour’s stays where it is', () => {
  const ws = house39(), m = W.wcMoveRoom(ws, [2, 2], [0, 3], { snap: 0.3 }), r = W.wcCarryOpenings(ws, m.walls, ops39(), { ids: new Set(['wl']), by: m.delta });
  assert.deepEqual(m.delta, [0, 3]); assert.deepEqual(at39(m.walls, by39(r, 'wl')), [2, 3]); assert.deepEqual(at39(m.walls, by39(r, 'wr')), [6, 0]); assert.deepEqual(r.lost, []);
});
test('line 39: a door in the shared wall: with the owner’s copy of the wall, or it stays on the neighbour’s', () => {
  const ws = house39(), dr = [{ id: 'dr', wall: 'd', s: 1.5, w: 0.9, h: 2.1, sill: 0, kind: 'door' }], m = W.wcMoveRoom(ws, [2, 2], [-3, 0], { snap: 0.3 });
  assert.deepEqual(at39(m.walls, by39(W.wcCarryOpenings(ws, m.walls, dr, { ids: new Set(['dr']), by: m.delta }), 'dr')), [1, 1.5]);
  assert.deepEqual(at39(m.walls, by39(W.wcCarryOpenings(ws, m.walls, dr, { ids: new Set(), by: m.delta }), 'dr')), [4, 1.5]);
});
test('line 39: docking on a wall of another thickness: the window goes onto the wall that takes its place', () => {
  const ws = box(0, 0, 4, 4).concat([wall('x', [-3, 9], [9, 9], 0.3)]), op = [{ id: 'n1', wall: 'n', s: 1, w: 1, h: 1, sill: 1, kind: 'window' }];
  const m = W.wcMoveRoom(ws, [2, 2], [0, 4.9], { snap: 0.3 }), r = W.wcCarryOpenings(ws, m.walls, op, { ids: new Set(['n1']), by: m.delta });
  assert.ok(!m.walls.some(w => w.id === 'n'), 'the north wall merged into x'); assert.deepEqual(r.lost, []); assert.equal(by39(r, 'n1').wall, 'x'); assert.deepEqual(at39(m.walls, by39(r, 'n1')), [3, 9]);
});
test('line 39: what 3.2 left beyond the end of its wall goes back to the wall that holds it, also when that wall moves now', () => {
  const cut = W.wcSplit(house39(), 's', 4), off = ops39();
  assert.deepEqual(W.wcOffWall(cut, off).map(o => o.id), ['wr']); assert.deepEqual(W.wcOffWall(house39(), off), []);
  const r = W.wcCarryOpenings(cut, cut, off); assert.deepEqual([by39(r, 'wr').wall, by39(r, 'wr').s, r.lost], ['s~1', 2, []]);
  const m = W.wcMoveWall(cut, 's~1', 0.5), r2 = W.wcCarryOpenings(cut, m, off); assert.equal(by39(r2, 'wr').wall, 's~1'); assert.equal(at39(m, by39(r2, 'wr'))[0], 6);
});
test('line 39: a wall deleted, or shortened past its window: the window is in the list of lost ones', () => {
  const ws = house39(), r = W.wcCarryOpenings(ws, W.wcDelete(ws, 's'), ops39()); assert.deepEqual(r.openings, []); assert.deepEqual(r.lost.map(o => o.id), ['wl', 'wr']);
  const m = W.wcMoveWall(ws, 'w', -3), q = W.wcCarryOpenings(ws, m, ops39()); assert.deepEqual(q.lost.map(o => o.id), ['wl']); assert.deepEqual(at39(m, by39(q, 'wr')), [6, 0]);
});
test('line 39: a cut through a door or window is seen, one beside it is not', () => {
  const o = ops39(); assert.equal(W.wcOpeningAt(o, 's', 6).id, 'wr'); assert.equal(W.wcOpeningAt(o, 's', 5.45).id, 'wr'); assert.equal(W.wcOpeningAt(o, 's', 5.4), null); assert.equal(W.wcOpeningAt(o, 's', 4), null); assert.equal(W.wcOpeningAt(o, 'n', 6), null);
});
test('line 39: nothing is touched when the walls of the openings did not change; an apartment’s openings on a floor never are', () => {
  const ws = house39(), o = ops39().concat([{ id: 'u#0:o1', wall: 'u#0:w1', s: 9, g: 'u#0' }]), thk = house39(); thk[0].t = 0.3;
  [thk, W.wcAdd(ws, [1, 4], [1, 2], 0.1), house39()].forEach(n => { const r = W.wcCarryOpenings(ws, n, o); assert.deepEqual(r.openings, o); assert.deepEqual(r.lost, []); });
});

// ---------- 3.2.2 line 35, found by the last check: an apartment from a template. Its rooms carry the outlines the walls gave them, with repeated points, points in line and a spike without area ----------
const LIVING = [[6, -0.1], [6, 0.1], [6, 3.3], [6, 3.35], [6, 3.4], [6, 4.5], [5.9, 4.5], [5.9, 4.5], [0.5, 4.5], [0.5, 4.4], [0.5, 4.4], [0.5, 0], [6, 0], [6, -0.1]];
const CORRIDOR = [[0.5, 4.6], [5.9, 4.6], [5.9, 4.6], [6, 4.6], [6, 5.9], [6, 5.9], [6, 6], [4.6, 6], [4.55, 6], [4.5, 6], [0, 6], [0, 4.6], [0.3, 4.6], [0.3, 4.6]];
const turned = (o, first) => { const i = o.findIndex(p => p[0] === first[0] && p[1] === first[1]); return o.slice(i).concat(o.slice(0, i)); };
test('an outline is tidied: repeated points, points in line and a spike go, corners and area stay', () => {
  assert.deepEqual(turned(W.wcTidyOutline(LIVING), [0.5, 0]), [[0.5, 0], [6, 0], [6, 4.5], [0.5, 4.5]]);
  assert.deepEqual(turned(W.wcTidyOutline(CORRIDOR), [0, 4.6]), [[0, 4.6], [6, 4.6], [6, 6], [0, 6]]);
  const L = [[0, 0], [6, 0], [6, 3], [3, 3], [3, 5], [0, 5]]; assert.deepEqual(W.wcTidyOutline(L), L, 'an L stays as it is');
  assert.deepEqual(W.wcTidyOutline([[0, 0], [4, 0], [4, 3], [2, 3], [2, 5], [2, 3], [0, 3]]), [[0, 0], [4, 0], [4, 3], [0, 3]], 'a line out and back in the middle of a side');
  const round = [...Array(360)].map((_, i) => [5 * Math.cos(i * Math.PI / 180), 5 * Math.sin(i * Math.PI / 180)]); assert.equal(W.wcTidyOutline(round).length, 360, 'a round room keeps its points');
  const flat = [[0, 0], [3, 0], [6, 0]]; assert.deepEqual(W.wcTidyOutline(flat), flat, 'an outline without area is not made smaller than three points');
});
test('3.1 → walls: the demo apartment as a template gives it back: every room closed, no size changed, doors where they stood', () => {
  const door = (edge, pos) => [{ kind: 'door', widthM: 0.9, heightM: 2.1, edge, pos }];
  const items = [{ id: 'liv', outline: LIVING, openings: door(7, 1.5).concat(door(11, 1.5)) }, { id: 'cor', outline: CORRIDOR }, rect('kit', 6.1, 0.1, 4, 3.2), rect('mas', 0, 6.1, 4.5, 4), rect('b2', 4.6, 6.1, 4, 3.5),
    { id: 'b3', outline: [[8.7, 9.3], [8.7, 6.2], [8.7, 6.2], [8.7, 6.1], [10.1, 6.1], [10.15, 6.1], [10.2, 6.1], [12.2, 6.1], [12.4, 6.1], [12.4, 6.1], [12.3, 6.1], [12.3, 9.3], [8.8, 9.3], [8.8, 9.3]] }, rect('bath', 10.2, 3.4, 2, 2.6), rect('wc', 10.2, 1.8, 1.8, 1.5), rect('hall', 6.1, 3.4, 4, 2.6)];
  const res = W.wcFromRooms(items, { thk: { outside: 0.2 }, maxGap: 0.4 }); assert.deepEqual(res.bad, []); sameAreas(items, res, 'template'); assert.deepEqual(slanted(res.walls), []);
  [['liv', 20], ['cor', 14.8], ['b3', 13.6], ['kit', 14.4]].forEach(([id, p]) => near(perimAt(res.walls, res.pts[id]), p, 1e-6, id + ': the length of its walls, without the spike'));
  const where = res.openings.map(o => { const w = res.walls.find(x => x.id === o.wall), L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); return [0, 1].map(k => +(w.a[k] + (w.b[k] - w.a[k]) / L * o.s).toFixed(3)); });
  assert.deepEqual(where, [[4.4, 4.55], [2, -0.1]], 'one in the wall to the corridor, one in the wall to the outside');
});
test('3.1 → walls: a room drawn clockwise keeps its door on the wall it was drawn on', () => {
  const cw = [[0, 0], [0, 3], [4, 3], [4, 0]], res = W.wcFromRooms([{ id: 'a', outline: cw, openings: [{ kind: 'door', widthM: 0.9, heightM: 2.1, edge: 1, pos: 1 }] }], { thk: { outside: 0.2 } });
  const o = res.openings[0], w = res.walls.find(x => x.id === o.wall), L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); assert.deepEqual([0, 1].map(k => +(w.a[k] + (w.b[k] - w.a[k]) / L * o.s).toFixed(3)), [1, 3.1], 'on the north wall, 1 m from its west end');
});
test('3.1 → walls: a door that also belongs to the room next door (side "other") is made once', () => {
  const items = [rect('liv', 0, 0, 5.5, 4.5, { openings: [{ kind: 'door', widthM: 0.9, heightM: 2.1, count: 1, wl: 'o1' }] }), rect('kit', 5.6, 0, 4, 3.2, { openings: [{ kind: 'door', widthM: 0.9, heightM: 2.1, count: 1, wl: 'o1', side: 'other' }] })];
  const res = W.wcFromRooms(items, { thk: { outside: 0.2 } }); assert.deepEqual(res.openings.map(o => o.owner), ['liv']);
});
test('the length of a room’s walls has no spike in it where walls of different thickness meet', () => {
  // the living room of the demo apartment: a 10 cm wall to the kitchen (x = 6.05) and the 20 cm outside wall below it that runs on to x = 6.1
  const ws = [wall('e', [6.05, 0], [6.05, 4.55], 0.1), wall('n', [6.05, 4.55], [0.4, 4.55], 0.1), wall('w', [0.4, 4.55], [0.4, -0.1], 0.2), wall('s', [0.4, -0.1], [6.1, -0.1], 0.2), wall('s2', [6.1, -0.1], [6.1, 0.1], 0.2), wall('k', [6.05, 0], [10.2, 0], 0.2)];
  const f = W.wcRoomAt(ws, [3, 2]); near(f.area, 24.75, 1e-9, 'area'); near(f.perim, 20, 1e-9, '2 × (5.5 + 4.5)'); assert.equal(f.poly.length, 4, 'four corners');
});
