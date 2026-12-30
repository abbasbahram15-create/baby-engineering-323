// v3.2 Task 7: walls joined like Revit — each wall's outline in plan, cut at its joints, so walls meet cleanly
// (no notch at an outside corner, no overlap), used by the plan drawing and the 3D view
const test = require('node:test'), assert = require('node:assert');
const W = require('../walls_core.js');
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e || 1e-6), (m || '') + ' expected ' + b + ' got ' + a);
const wall = (id, a, b, t) => ({ id, a, b, t: t == null ? 0.2 : t });
const box = (x0, y0, x1, y1, t) => [wall('s', [x0, y0], [x1, y0], t), wall('e', [x1, y0], [x1, y1], t), wall('n', [x1, y1], [x0, y1], t), wall('w', [x0, y1], [x0, y0], t)];
const total = m => [...m.values()].reduce((s, o) => s + Math.abs(W.wcPolyArea(o)), 0);
const has = (o, p) => o.some(q => Math.abs(q[0] - p[0]) < 1e-9 && Math.abs(q[1] - p[1]) < 1e-9);

test('a box: corners mitred, the outside corner is filled, nothing overlaps', () => {
  const m = W.wcWallPolys(box(0, 0, 4, 3));
  assert.equal(m.size, 4);
  near(total(m), 4.2 * 3.2 - 3.8 * 2.8, 1e-9, 'walls cover the ring between outside and inside faces exactly');
  assert.ok(has(m.get('s'), [-0.1, -0.1]) && has(m.get('w'), [-0.1, -0.1]), 'both walls reach the outside corner');
  assert.ok(has(m.get('s'), [0.1, 0.1]) && has(m.get('w'), [0.1, 0.1]), 'both walls reach the inside corner');
});
test('a T: the dividing wall stops at the faces of the wall it meets', () => {
  const ws = box(0, 0, 4, 3).concat([wall('d', [2, 0], [2, 3], 0.1)]); const m = W.wcWallPolys(ws);
  near(Math.abs(W.wcPolyArea(m.get('d'))), 0.1 * 2.8, 1e-9, 'divider between the inside faces');
  near(total(m), 4.2 * 3.2 - 3.8 * 2.8 + 0.28, 1e-9, 'the through walls are not cut');
});
test('a T where the wall it meets is split there: the pieces tile around the joint', () => {
  const ws = [wall('s1', [0, 0], [2, 0]), wall('s2', [2, 0], [4, 0]), wall('d', [2, 0], [2, 3], 0.1)]; const m = W.wcWallPolys(ws);
  near(total(m), 4 * 0.2 + 0.1 * 2.9, 1e-9, 'no gap and no overlap at the joint');
});
test('an L of different thicknesses: the thicker wall runs to the corner, square free ends', () => {
  const ws = [wall('a', [0, 0], [4, 0], 0.3), wall('b', [0, 0], [0, 3], 0.1)]; const m = W.wcWallPolys(ws);
  near(total(m), 4.05 * 0.3 + 0.1 * 2.85, 1e-9, 'the L outline');
  assert.ok(has(m.get('a'), [4, -0.15]) && has(m.get('a'), [4, 0.15]), 'free end square');
});
test('a lone wall is its rectangle; connectors are not drawn', () => {
  const m = W.wcWallPolys([wall('x', [0, 0], [3, 0], 0.2), Object.assign(wall('c', [3, 0], [3, 0.05], 0), { c: 1 })]);
  assert.equal(m.size, 1); near(Math.abs(W.wcPolyArea(m.get('x'))), 0.6, 1e-9);
});
test('a piece of a wall between two distances along it (for door and window holes)', () => {
  const ws = box(0, 0, 4, 3), m = W.wcWallPolys(ws);
  const mid = W.wcWallPiece(ws[0], m.get('s'), 1, 2); near(Math.abs(W.wcPolyArea(mid)), 0.2, 1e-9, 'a middle piece is a 1 m × 0.2 m block');
  const first = W.wcWallPiece(ws[0], m.get('s'), -Infinity, 1); near(Math.abs(W.wcPolyArea(first)), 0.2, 1e-9, 'the first piece: 1.1 m outside, 0.9 m inside'); assert.ok(has(first, [-0.1, -0.1]), 'it keeps the mitred corner');
});
test('temporary dimensions skip a wall piece that overlaps the chosen wall (a corner stub left by the conversion)', () => {
  const ws = [wall('w', [0, 0], [0, 4], 0.1), wall('stub', [0.05, -0.1], [0.05, 0.1], 0.2), wall('far', [3, 0], [3, 4], 0.2), wall('left', [-2, 0], [-2, 4], 0.2)];
  const d = W.wcTempDims(ws, 'w'), r = d.find(x => x.side === -1), l = d.find(x => x.side === 1);
  assert.equal(r.to, 'far', 'the next wall on the right is the far wall'); near(r.dist, 3 - 0.05 - 0.1, 1e-9);
  assert.equal(l.to, 'left'); near(l.dist, 2 - 0.05 - 0.1, 1e-9);
});
