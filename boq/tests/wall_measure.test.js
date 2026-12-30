// 3.2.2 lines 43 and 40: wall lengths on centre lines (new projects) or between inside faces (as before), and the metres of wall that close no room
const test = require('node:test'), assert = require('node:assert');
const W = require('../walls_core.js');
const near = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-6, (m || '') + ' expected ' + b + ' got ' + a);
const wall = (id, a, b, t) => ({ id, a, b, t: t == null ? 0.2 : t });
const box = (x0, y0, x1, y1, t, p) => [wall((p || '') + 's', [x0, y0], [x1, y0], t), wall((p || '') + 'e', [x1, y0], [x1, y1], t), wall((p || '') + 'n', [x1, y1], [x0, y1], t), wall((p || '') + 'w', [x0, y1], [x0, y0], t)];
const C = { measure: 'centre' }, I = { measure: 'clear' };
const tot = (ws, o, rooms) => W.wcTotals(ws, W.wcKinds(ws, rooms || [], null, o));
// the lengths of 3.2.1, worked out here once more: a piece is as long as the longer of its two room faces, 0 without one
const was = (ws, rooms) => { const len = new Map(), side = new Map(), faces = W.wcFaces(ws), of = faces.map(f => (rooms || []).find(r => W.wcPointIn(r.pt, f.poly))), t = { outside: 0, inside: 0, party: 0, all: 0 };
  const k = e => [e.wall, Math.round(e.s0 * 1e6), Math.round(e.s1 * 1e6)].join('|');
  faces.forEach((f, i) => f.edges.forEach(e => { len.set(k(e), Math.max(len.get(k(e)) || 0, e.len)); side.set(k(e) + e.side, i); }));
  W.wcGraph(ws).edges.forEach(e => { if (ws.find(w => w.id === e.wall).c) return; const a = side.get(k(e) + 1), b = side.get(k(e) + -1), L = len.get(k(e)) || 0;
    const kind = a === undefined || b === undefined ? 'outside' : of[a] && of[b] && of[a].group && of[b].group && of[a].group !== of[b].group ? 'party' : 'inside'; t[kind] += L; t.all += L; }); return t; };
const U = [wall('a', [0, 0], [6, 0]), wall('b', [6, 0], [6, 4]), wall('c', [6, 4], [0, 4])], RUN = [wall('s', [0, 0], [10, 0])].concat(box(0, 0, 6, 4).slice(1)), FREE = box(0, 0, 6, 4).concat([wall('g', [8, 0], [8, 4])]);
const CROSS = box(0, 0, 8, 6).concat([wall('v', [4, 0], [4, 6]), wall('h', [0, 3], [8, 3])]), TWO = box(0, 0, 6, 4).concat([wall('d', [3, 0], [3, 4], 0.1)]);

test('a box: 19.2 m between inside faces, 20 m on centre lines', () => {
  const ws = box(0, 0, 6, 4); near(tot(ws, I).all, 19.2, 'inside faces'); near(tot(ws, C).all, 20, 'centre lines'); near(tot(ws, C).outside, 20, 'all of it outside'); near(tot(ws, C).free, 0, 'every wall closes a room');
});
test('two crossing walls in a box: outside 26.4 → 28, inside 13.2 → 14', () => {
  const a = tot(CROSS, I), b = tot(CROSS, C); near(a.outside, 26.4); near(a.inside, 13.2); near(b.outside, 28); near(b.inside, 14); near(b.all, 42);
});
test('the kinds do not follow the measure; a wall between apartments is on its centre line too', () => {
  const rooms = [{ id: 'a', pt: [1, 1], group: 'A' }, { id: 'b', pt: [5, 1], group: 'B' }], a = W.wcKinds(TWO, rooms, null, I), b = W.wcKinds(TWO, rooms, null, C);
  assert.deepEqual([...a], [...b]); near(W.wcTotals(TWO, a).party, 3.8); near(W.wcTotals(TWO, b).party, 4);
  assert.deepEqual([...a.parts.values()].map(ps => ps.map(p => p.rooms)), [...b.parts.values()].map(ps => ps.map(p => p.rooms)));
});
test('no option is the option clear, and both are the lengths of 3.2.1, on every fixture', () => {
  const rot = box(0, 0, 6, 4).map(w => { const r = p => [p[0] * Math.cos(0.5) - p[1] * Math.sin(0.5), p[0] * Math.sin(0.5) + p[1] * Math.cos(0.5)]; return Object.assign({}, w, { a: r(w.a), b: r(w.b) }); });
  const from = W.wcFromRooms([{ id: 'a', outline: [[0, 0], [5, 0], [5, 4], [0, 4]] }, { id: 'b', outline: [[5.1, 0], [8, 0], [8, 3], [5.1, 3]] }], {}).walls;
  [box(0, 0, 6, 4), CROSS, TWO, U, RUN, FREE, rot, from, box(0, 0, 10, 8).concat(box(4, 3, 6, 5, 0.2, 'i'))].forEach((ws, i) => {
    const rooms = W.wcFaces(ws).map((f, k) => ({ id: 'r' + k, pt: W.wcInsidePoint(f.poly), group: k % 2 ? 'A' : 'B' })), n = W.wcKinds(ws, rooms), c = W.wcKinds(ws, rooms, null, I);
    assert.deepEqual([...n], [...c], 'kinds ' + i); assert.deepEqual([...n.parts], [...c.parts], 'pieces ' + i); assert.deepEqual(W.wcTotals(ws, n), W.wcTotals(ws, c), 'totals ' + i);
    const t = W.wcTotals(ws, n), o = was(ws, rooms); Object.keys(o).forEach(k => assert.ok(Math.abs(t[k] - o[k]) < 1e-4, 'fixture ' + i + ' ' + k + ': ' + t[k] + ' was ' + o[k])); });
});
test('walls that close no room: told in both, counted on centre lines only', () => {
  const both = (ws, clear, centre, free, m) => { const a = tot(ws, I), b = tot(ws, C); near(a.all, clear, m + ', inside faces'); near(a.free, free, m + ', not counted'); near(b.all, centre, m + ', centre lines'); near(b.free, free, m + ', counted'); near(b.outside + b.inside + b.party, b.all, m + ', adds up'); };
  both(U, 0, 16, 16, 'three walls of an open room');
  both(RUN, 19.2, 24, 4, 'a wall running on 4 m past the house');
  both(FREE, 19.2, 24, 4, 'a free wall of 4 m'); near(tot(FREE, C).outside, 24, 'a free wall is an outside wall');
  both(box(0, 0, 6, 4).slice(1), 0, 14, 14, 'a box without its south wall');
});
test('a wall that bounds no room: its whole length on the centre line; lines that are no walls are never counted', () => {
  const nb = box(0, 0, 6, 4).concat([Object.assign(wall('p', [3, 0], [3, 4], 0.1), { nb: 1 })]), a = tot(nb, I), b = tot(nb, C);
  near(b.inside, 4, 'whole length'); assert.ok(a.inside < 4 && a.inside > 3.7, 'between the walls it meets: ' + a.inside); near(a.free, 0); near(b.free, 0);
  near(tot(box(0, 0, 6, 4).concat([{ id: 'c1', a: [3, 0], b: [3, 4], t: 0, c: 1 }]), C).all, 20, 'connector');
});
test('walls left out stay left out, free ones too', () => { near(W.wcTotals(FREE, W.wcKinds(FREE, [], null, C), new Set(['g'])).free, 0); near(W.wcTotals(FREE, W.wcKinds(FREE, [], null, C), new Set(['g'])).all, 20); });
test('a wall end inside the body of the wall it meets is no free wall', () => {
  const ws = box(0, 0, 6, 4); ws[0] = wall('s', [0, 0], [6.1, 0]); near(tot(ws, I).free, 0); near(tot(ws, I).all, 19.2); near(tot(ws, C).all, 20.1, 'its length on the centre line'); });
