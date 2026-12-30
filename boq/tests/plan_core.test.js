// Unit tests for the plan / 3D geometry (run: node --test, from the folder above tests/)
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../plan_core.js');

const near = (a, b, tol = 1e-6, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ` expected ${b}, got ${a}`);
const rect = (id, L, W, x, y, extra) => Object.assign({ room: { id, lengthM: L, widthM: W, wallHeightM: 2.8 }, place: { x, y, rot: 0 } }, extra || {});
const item = (r, groupId) => ({ id: r.room.id, roomId: r.room.id, groupId: groupId === undefined ? null : groupId, outline: C.pcOutline(r.room, r.place) });

test('outline of a rectangle, and of a rotated rectangle', () => {
  assert.deepEqual(C.pcOutline({ lengthM: 4, widthM: 3 }, { x: 1, y: 2, rot: 0 }), [[1, 2], [5, 2], [5, 5], [1, 5]]);
  const o = C.pcOutline({ lengthM: 4, widthM: 3 }, { x: 0, y: 0, rot: 90 });
  const xs = o.map(p => p[0]), ys = o.map(p => p[1]);
  near(Math.max(...xs) - Math.min(...xs), 3); near(Math.max(...ys) - Math.min(...ys), 4);
  near(Math.min(...xs), 0); near(Math.min(...ys), 0);
});

test('a traced room far from 0,0 keeps its size and is placed by its own corner', () => {
  const room = { polygon: [[512300, 7100], [512305, 7100], [512305, 7104], [512300, 7104]] };
  const o = C.pcOutline(room, { x: 10, y: 20, rot: 0 });
  assert.deepEqual(o, [[10, 20], [15, 20], [15, 24], [10, 24]]);
  assert.deepEqual(C.pcDefaultPlace(room), { x: 512300, y: 7100, rot: 0 });
});

test('two rooms 10 cm apart in one apartment share one inside wall', () => {
  const a = item(rect('A', 4, 3, 0, 0), 'apt1'), b = item(rect('B', 4, 3, 4.1, 0), 'apt1');
  const w = C.pcWalls([a, b], {});
  const inside = w.filter(x => x.kind === 'inside');
  assert.equal(inside.length, 1); near(inside[0].len, 3); assert.deepEqual(inside[0].rooms.sort(), ['A', 'B']);
  near(inside[0].thk, 0.1, 1e-9);
  const t = C.pcWallTotals(w);
  near(t.inside, 3); near(t.outside, 4 + 4 + 3 + 4 + 4 + 3); near(t.all, t.inside + t.outside);
});

test('the same rooms in two apartments make a party wall, double by default, single by override', () => {
  const a = item(rect('A', 4, 3, 0, 0), 'apt1'), b = item(rect('B', 4, 3, 4.1, 0), 'apt2');
  let w = C.pcWalls([a, b], { partyDouble: true });
  const p = w.filter(x => x.kind === 'party');
  assert.equal(p.length, 1); assert.equal(p[0].double, true);
  near(C.pcWallTotals(w).party, 6);
  w = C.pcWalls([a, b], { partyDouble: true, overrides: { [p[0].key]: { double: false } } });
  near(C.pcWallTotals(w).party, 3);
});

test('a hall (no apartment) next to an apartment room makes an inside wall, not a party wall', () => {
  const a = item(rect('A', 4, 3, 0, 0), 'apt1'), h = item(rect('H', 4, 3, 4.1, 0), null);
  const w = C.pcWalls([a, h], { partyDouble: true });
  assert.equal(w.filter(x => x.kind === 'party').length, 0);
  assert.equal(w.filter(x => x.kind === 'inside').length, 1);
});

test('an L-shaped room sharing part of an edge with a rectangle', () => {
  // L: 5 m along the bottom edge on its right side x=5 from y=0..5, notch at top-left
  const L = { id: 'L', polygon: [[0, 0], [5, 0], [5, 5], [2, 5], [2, 3], [0, 3]] };
  const l = { id: 'L', roomId: 'L', groupId: 'g', outline: C.pcOutline(L, { x: 0, y: 0, rot: 0 }) };
  const r = item(rect('R', 3, 2, 5.1, 1), 'g');            // touches x=5 between y=1..3 (2 m)
  const w = C.pcWalls([l, r], {});
  const ins = w.filter(x => x.kind === 'inside');
  assert.equal(ins.length, 1); near(ins[0].len, 2);
  // the L's right edge (5 m) leaves 3 m outside
  const lRight = w.filter(x => x.kind === 'outside' && x.rooms[0] === 'L' && Math.abs(x.a[0] - x.b[0]) < 1e-9 && Math.abs(x.a[0] - 5) < 0.2);
  near(lRight.reduce((s, x) => s + x.len, 0), 3);
});

test('free space inside a ring of four rooms becomes the hall; an open side gives null', () => {
  const ring = [
    item(rect('S', 10, 3, 0, 0), 'g'), item(rect('N', 10, 3, 0, 7), 'g'),
    item(rect('W', 3, 3.8, 0, 3.1), 'g'), item(rect('E', 3, 3.8, 7, 3.1), 'g')
  ];
  const hall = C.pcFreeSpace(ring, [5, 5], 0.1);
  assert.ok(hall, 'closed space found');
  near(Math.abs(C.pcArea(hall)), 3.8 * 3.8, 3.8 * 3.8 * 0.01);
  assert.equal(C.pcFreeSpace(ring.filter(x => x.id !== 'E'), [5, 5], 0.1), null);
});

test('temporary dimensions of a room: its size and the gaps to the nearest rooms', () => {
  const its = [item(rect('A', 4, 3, 0, 0)), item(rect('B', 4, 3, 4.1, 0)), item(rect('C', 2, 3, 10, 0))];
  const d = C.pcTempDims(its, 'B');
  const get = (kind, axis, side) => d.find(x => x.kind === kind && x.axis === axis && (side ? x.side === side : true));
  near(get('size', 'x').value, 4); near(get('size', 'y').value, 3);
  near(get('gap', 'x', 'min').value, 0.1); near(get('gap', 'x', 'max').value, 1.9);
});

test('moving a shared wall: one room grows, the other shrinks and moves', () => {
  const ra = rect('A', 4, 3, 0, 0), rb = rect('B', 4, 3, 4.1, 0);
  const its = [item(ra), item(rb)];
  const w = C.pcWalls(its, {}).find(x => x.kind === 'inside');
  const rooms = { A: ra.room, B: rb.room }, places = { A: ra.place, B: rb.place };
  const sign = w.rooms[0] === 'A' ? 1 : -1;       // positive delta grows rooms[0]
  const patches = C.pcMoveWall(w, its, rooms, places, 0.5 * sign);
  const pa = patches.find(p => p.roomId === 'A').patch, pb = patches.find(p => p.roomId === 'B').patch;
  near(pa.lengthM, 4.5); near(pa.floorAreaM2, 13.5); near(pa.wallPerimeterM, 15);
  near(pb.lengthM, 3.5); near(pb.plan.x, 4.6); near(pb.floorAreaM2, 10.5);
});

test('3D boxes: a door centred on a 4 m wall leaves two 1.55 m pieces and a lintel', () => {
  const r = rect('A', 4, 3, 0, 0); r.room.openings = [{ kind: 'door', widthM: 0.9, heightM: 2.1, edge: 0 }];
  const its = [item(r)];
  const boxes = C.pcBoxes(its, { A: r.room }, { thk: { outside: 0.2, inside: 0.1 } });
  const onEdge0 = boxes.filter(b => !b.slab && b.kind !== 'corner' && Math.abs(b.ang) < 1e-9 && b.y < 0);   // bottom wall, outside face below y=0
  const full = onEdge0.filter(b => b.z === 0 && Math.abs(b.h - 2.8) < 1e-9).map(b => b.len).sort();
  assert.equal(full.length, 2); near(full[0], 1.55); near(full[1], 1.55);
  const lintel = onEdge0.filter(b => Math.abs(b.z - 2.1) < 1e-9);
  assert.equal(lintel.length, 1); near(lintel[0].len, 0.9); near(lintel[0].h, 0.7);
  assert.equal(boxes.filter(b => b.slab).length, 1);
  assert.equal(boxes.filter(b => b.kind === 'corner').length, 4, 'a post at each outside corner');
});

test('rooms without a place are put in a row with 1 m between them', () => {
  const pl = C.pcRowPlace([[4, 3], [2, 2], [5, 1]], 1);
  assert.deepEqual(pl, [{ x: 0, y: 0, rot: 0 }, { x: 5, y: 0, rot: 0 }, { x: 8, y: 0, rot: 0 }]);
});

test('a room entered only by area and perimeter shows as a square of the same area', () => {
  const o = C.pcOutline({ floorAreaM2: 16, wallPerimeterM: 16, shape: 'custom' }, { x: 0, y: 0, rot: 0 });
  near(Math.abs(C.pcArea(o)), 16, 1e-6);
});
