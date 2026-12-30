// v3.2 Task 8: fitting imported walls to Revit's rooms — Revit rooms can be bounded by room separation lines (open plan) and some
// walls are set "not room-bounding"; IFC carries the rooms' outlines but neither of those, so they are worked out from the outlines
const test = require('node:test'), assert = require('node:assert');
const W = require('../walls_core.js');
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6), (m || '') + ' expected ' + b + ' got ' + a);
const wall = (id, a, b, t) => ({ id, a, b, t: t == null ? 0.2 : t });
const box = (x0, y0, x1, y1, t) => [wall('s', [x0, y0], [x1, y0], t), wall('e', [x1, y0], [x1, y1], t), wall('n', [x1, y1], [x0, y1], t), wall('w', [x0, y1], [x0, y0], t)];
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('open plan: two rooms with no wall between them get one room separation line', () => {
  const r = W.wcFitRooms(box(0, 0, 8, 4), [{ id: 'A', outline: rect(0.1, 0.1, 4, 3.9) }, { id: 'B', outline: rect(4, 0.1, 7.9, 3.9) }]);
  const seps = r.walls.filter(w => w.sep); assert.equal(seps.length, 1, 'one line, not one per room');
  assert.ok(seps.every(w => w.c && w.t === 0), 'zero thickness, not a wall in the bill');
  const s = seps[0]; near(s.a[0], 4, 1e-9); near(s.b[0], 4, 1e-9); near(Math.min(s.a[1], s.b[1]), 0, 1e-9, 'joined to the walls'); near(Math.max(s.a[1], s.b[1]), 4, 1e-9);
  near(W.wcRoomAt(r.walls, [2, 2]).area, 3.9 * 3.8, 1e-9, 'room A'); near(W.wcRoomAt(r.walls, [6, 2]).area, 3.9 * 3.8, 1e-9, 'room B');
});
test('a wall the room runs across is not room-bounding: still a wall, but the room is one space', () => {
  const ws = box(0, 0, 4, 6).concat([wall('p', [0, 3], [4, 3], 0.1)]);
  const r = W.wcFitRooms(ws, [{ id: 'C', outline: rect(0.1, 0.1, 3.9, 5.9) }]);
  assert.ok(r.walls.find(w => w.id === 'p').nb, 'marked not room-bounding'); assert.deepEqual(r.walls.filter(w => w.sep), []);
  near(W.wcRoomAt(r.walls, [2, 1]).area, 3.8 * 5.8, 1e-9, 'one room 3.8 × 5.8');
  near(W.wcTotals(r.walls, W.wcKinds(r.walls, [{ id: 'C', pt: [2, 1] }])).inside, 3.8, 1e-6, 'the partition is still in the bill (inside walls)');
});
test('a gap where two walls stop short of each other is closed along the room edge', () => {
  const ws = [wall('s1', [0, 0], [1.8, 0]), wall('s2', [2.2, 0], [4, 0]), wall('e', [4, 0], [4, 3]), wall('n', [4, 3], [0, 3]), wall('w', [0, 3], [0, 0])];
  assert.equal(W.wcRoomAt(ws, [2, 1.5]), null, 'open before');
  const r = W.wcFitRooms(ws, [{ id: 'D', outline: rect(0.1, 0.1, 3.9, 2.9) }]);
  const f = W.wcRoomAt(r.walls, [2, 1.5]); assert.ok(f, 'closed after'); assert.ok(Math.abs(f.area - 3.8 * 2.8) / (3.8 * 2.8) < 0.01, 'within 1 % (' + f.area + ')');
});
test('rooms already closed by walls: nothing added', () => {
  const ws = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);
  const r = W.wcFitRooms(ws, [{ id: 'L', outline: rect(0.1, 0.1, 2.95, 3.9) }, { id: 'R', outline: rect(3.05, 0.1, 5.9, 3.9) }]);
  assert.equal(r.walls.length, ws.length); assert.ok(!r.walls.some(w => w.nb || w.sep));
});
test('a point well inside any outline (for the room point of an imported room)', () => {
  const L = [[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4]];   // an L: its centroid is outside
  const p = W.wcInsidePoint(L); assert.ok(W.wcPointIn(p, L), 'inside');
  const d = Math.min(...L.map((a, i) => { const b = L[(i + 1) % L.length], v = [b[0] - a[0], b[1] - a[1]], l2 = v[0] * v[0] + v[1] * v[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / l2)); return Math.hypot(p[0] - a[0] - v[0] * t, p[1] - a[1] - v[1] * t); }));
  assert.ok(d >= 0.4, 'away from the edges (' + d + ')');
  const sq = W.wcInsidePoint([[0, 0], [2, 0], [2, 2], [0, 2]]); near(sq[0], 1, 1e-9); near(sq[1], 1, 1e-9);
});
