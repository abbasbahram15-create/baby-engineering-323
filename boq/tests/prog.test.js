// Unit tests: how far is the work (SI-4). A repeated place counts as many times as it is built.
const test = require('node:test');
const assert = require('node:assert/strict');
const {progShare} = require('../rules_core.js');
const r2 = v => Math.round(v*100)/100;

test('the villa: slab done, two repeated apartments not begun', () => {
  assert.equal(r2(progShare([{w:6311200,n:1,pct:100},{w:32549716,n:2,pct:0}])), 16.24);
});
test('one trade in two equal apartments (done) and in a single place (not begun)', () => {
  assert.equal(r2(progShare([{w:200,n:2,pct:100},{w:100,n:1,pct:0}])), 66.67);
});
test('nothing is priced yet: every copy of a place counts the same', () => {
  assert.equal(progShare([{w:0,n:1,pct:100},{w:0,n:3,pct:0}]), 25);
});
test('an item without a price does not move a priced list', () => {
  assert.equal(progShare([{w:0,n:1,pct:100},{w:50,n:1,pct:40}]), 40);
});
test('an old site copy has no counts; an empty list is 0; full work is 100', () => {
  assert.equal(progShare([{w:0,pct:100},{w:0,pct:50}]), 75);
  assert.equal(progShare([]), 0);
  assert.equal(r2(progShare([{w:0.1,n:1,pct:100},{w:0.2,n:1,pct:100},{w:0.7,n:1,pct:100}])), 100);
});
