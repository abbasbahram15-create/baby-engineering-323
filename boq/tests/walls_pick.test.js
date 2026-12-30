// 3.2.2 line 39: a room picked up and put down anywhere beside the others stays closed, keeps its size, its doors and its windows, and so do the others
const test = require('node:test'), assert = require('node:assert');
const W = require(process.env.WALLS_CORE || '../walls_core.js');
const near = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-6, m + ' (expected ' + b + ', got ' + a + ')');
const rect = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map(p => p.map(v => Math.round(v * 1e4) / 1e4));
const dw = () => [{ kind: 'door', widthM: 0.9, heightM: 2.1, count: 1 }, { kind: 'window', widthM: 1.2, heightM: 1.2, count: 1 }];
const box = i => [i.outline[0][0], i.outline[0][1], i.outline[2][0], i.outline[2][1]];
const beside = (B, X, gap) => B[2] <= X[0] - gap + 1e-6 || B[0] >= X[2] + gap - 1e-6 || B[3] <= X[1] - gap + 1e-6 || B[1] >= X[3] + gap - 1e-6;
const areas = (its, ws, pts) => { const F = W.wcFaces(ws), f = its.map(i => W.wcRoomAt(ws, pts[i.id], F)); return { f, a: f.map(x => x ? x.area : null) }; };
function carry(c, ws, ops, id, m) { return W.wcCarryOpenings(ws, m.walls, ops, { ids: new Set(ops.filter(o => o.owner === id).map(o => o.id)), by: m.delta }); }
const length = ws => ws.filter(w => !w.c).reduce((s, w) => s + Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), 0);
// living room 5.5 × 4.5 and kitchen 4 × 3.2, 10 cm apart, as in the demo project
const its = [{ id: 'A', outline: rect(0, 0, 5.5, 4.5), openings: dw() }, { id: 'B', outline: rect(5.6, 0, 4, 3.2), openings: dw() }];
const demo = () => W.wcFromRooms(its, { thk: { outside: 0.2 }, maxGap: 0.4 });

test('the kitchen slid straight up along the living room: the corner closes on the line of the wall it docks into, nothing is left over', () => {
  const c = demo(); [3.5, 3.75, 4, 4.25, 4.5].forEach(y => { const m = W.wcMoveRoom(c.walls, c.pts.B, [0, y], { snap: 0.3 }), r = areas(its, m.walls, { A: c.pts.A, B: m.pt });
    assert.ok(r.f[1], y + ' m up: the kitchen is closed'); near(r.a[1], 12.8, y + ' m up: kitchen'); near(r.a[0], 24.75, y + ' m up: living room');
    assert.ok(!m.walls.some(w => Math.min(w.a[0], w.b[0]) > 5.61 && Math.max(w.a[0], w.b[0]) < 9), 'no piece beside the shared wall');
    const top = Math.max(...m.walls.filter(w => w.a[0] === w.b[0] && Math.abs(w.a[0] - 5.6) < 1e-6).map(w => Math.max(w.a[1], w.b[1]))); near(top, 3.2 + y + 0.1, 'the shared wall reaches the corner');
    const q = carry(c, c.walls, c.openings, 'B', m), mine = q.openings.filter(o => o.owner === 'B'); assert.deepEqual(q.lost, []); assert.deepEqual(mine.map(o => o.kind).sort(), ['door', 'window']);
    mine.forEach(o => assert.ok(r.f[1].edges.some(e => e.wall === o.wall && o.s >= e.s0 - 1e-6 && o.s <= e.s1 + 1e-6), y + ' m up: its ' + o.kind + ' is in a wall of the kitchen')); });
});
test('the kitchen put down at every 0.5 × 0.25 m: closed wherever it does not lie on the living room', () => {
  const c = demo(); let n = 0; const open = [];
  for (let x = -12; x <= 6; x += 0.5) for (let y = -5; y <= 7; y += 0.25) { const m = W.wcMoveRoom(c.walls, c.pts.B, [x, y], { snap: 0.3 }), B = box(its[1]).map((v, i) => v + m.delta[i % 2]); if (!beside(B, box(its[0]), 0.1)) continue;
    // (beside the step where the living room's wall gets thicker the kitchen loses that step: up to 0.1 × 1.5 m)
    n++; const r = areas(its, m.walls, { A: c.pts.A, B: m.pt }); if (!r.f[1] || !r.f[0] || r.f[0] === r.f[1] || Math.abs(r.a[1] - 12.8) > 0.16 || Math.abs(r.a[0] - 24.75) > 1e-6) open.push([x, y, r.a].join()); }
  assert.ok(n > 700, 'drops beside the living room: ' + n); assert.deepEqual(open, []);
});
test('rows of rooms of other depths and wall thicknesses, three rooms picked up one after the other: every room stays closed, no door is lost, no wall lies on another', () => {
  let seed = 7, n = 0; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pick = a => a[Math.floor(rnd() * a.length)];
  for (let q = 0; q < 250; q++) { const gap = pick([0.1, 0.15, 0.2, 0.25]), R = []; let y = 0; for (let r = 0, k = pick([1, 2]); r < k; r++) { let x = 0; const D = pick([2.5, 3, 3.2, 4, 4.5]); for (let i = 0, z = pick([1, 2, 3]); i < z; i++) { const w = pick([2, 2.5, 3, 4, 5.5]); R.push({ id: 'r' + R.length, outline: rect(x, y, w, pick([D, D, 2.2, D - 0.5])), openings: dw() }); x += w + gap; } y += D + gap; }
    const c = W.wcFromRooms(R, { thk: { outside: pick([0.2, 0.25, 0.3]) }, maxGap: 0.4 }); if (c.bad.length) continue; let ws = c.walls, ops = c.openings; const pts = Object.assign({}, c.pts), at = R.map(box);
    for (let j = 0; j < 3; j++) { const k = Math.floor(rnd() * R.length), m = W.wcMoveRoom(ws, pts[R[k].id], [pick([0, 0, 0.1, -0.3, 0.6, 1, -1, 2, -3, 5]), pick([0, -0.2, 0.5, 1, -1, 3, -3.5, 4, 4.5, -6, 6])], { snap: 0.3 }), B = at[k].map((v, i) => v + m.delta[i % 2]);
      if (!at.every((X, i) => i === k || beside(B, X, gap))) continue; n++; const say = 'plan ' + q + ', move ' + j; pts[R[k].id] = m.pt; at[k] = B; const cr = carry(c, ws, ops, R[k].id, m), r = areas(R, m.walls, pts);
      assert.ok(r.f.every(Boolean), say + ': every room is closed'); assert.equal(new Set(r.f).size, R.length, say + ': each has its own space'); assert.deepEqual(cr.lost, [], say); assert.equal(new Set(m.walls.map(w => w.id)).size, m.walls.length, say + ': every wall has its own name');
      near(length(W.wcTidyLines(m.walls)), length(m.walls), say + ': no wall on top of another'); ws = m.walls; ops = cr.openings; } }
  assert.ok(n > 350, 'moves: ' + n);
});
test('a corridor drawn against an apartment on the floor plan: picked up it takes its own copy of the wall, for only the floor’s walls are saved', () => {
  const g = 'u#0', apt = [['w1', [0, 0], [5, 0]], ['w2', [5, 0], [5, 4]], ['w3', [5, 4], [0, 4]], ['w4', [0, 4], [0, 0]]].map(([id, a, b]) => ({ id: g + ':' + id, src: id, g, a, b, t: 0.2 }));
  const own = [['w1', [0.5, 0], [0.5, -1.8]], ['w2', [0.5, -1.8], [4.5, -1.8]], ['w3', [4.5, -1.8], [4.5, 0]]].map(([id, a, b]) => ({ id, a, b, t: 0.1 })), pt = [2.5, -1], a0 = W.wcRoomAt(own.concat(apt), pt).area;
  // away from it; along it past its end; back again
  let ws = own, p = pt; [[0, -3], [0, 3], [2, 0], [-2, 0]].forEach((d, i) => { const all = ws.concat(apt), m = W.wcMoveRoom(all, p, d, { snap: 0.3 }); ws = m.walls.filter(w => !w.g && w.id.indexOf('#') < 0); p = m.pt;
    const f = W.wcRoomAt(ws.concat(apt), p); assert.ok(f, 'move ' + (i + 1) + ': the corridor is closed by what is saved'); near(f.area, a0, 'move ' + (i + 1) + ': corridor'); near(W.wcRoomAt(ws.concat(apt), [2, 2]).area, 4.8 * 3.8, 'the apartment’s room'); assert.deepEqual(m.walls.filter(w => w.g), apt, 'the apartment’s walls are as they were'); });
});
