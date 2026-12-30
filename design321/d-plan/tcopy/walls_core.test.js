// v3.2 Task 1: walls lead — the wall geometry core (walls, joints, rooms from walls, moves, drawing, kinds, totals)
const test = require('node:test'), assert = require('node:assert');
const W = require('../wc_fix.js');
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
