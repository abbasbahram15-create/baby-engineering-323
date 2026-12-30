// Unit tests: the printed lines of the tender document (lines 10, 24)
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules_core.js');
const DEC = {IQD:0, USD:2}, K = 1.07*1.10;
const line = o => Object.assign({tq:1, rateN:0, rc:'IQD', labN:0, lc:'IQD', wp:0}, o);

test('tender line: net quantity x (material with wastage + labour) x mark-up', () => {
  const l = R.tenderLine(line({tq:198, rateN:26000, labN:9000, wp:10}), K, DEC);
  assert.deepEqual([l.qty, l.dq, l.rate, l.amt], [198, 2, {IQD:44255, USD:0}, {IQD:8762490, USD:0}]);
});
test('tender line: three decimals only when the quantity holds a third', () => {
  const q = tq => { const l = R.tenderLine(line({tq, rateN:1000}), 1, DEC); return [l.qty, l.dq, l.amt.IQD]; };
  assert.deepEqual(q(12.345), [12.345, 3, 12345]);
  assert.deepEqual(q(0.1+0.2), [0.3, 2, 300]);
  assert.deepEqual(q(12.3401), [12.34, 2, 12340]);
  assert.deepEqual(q(0.0004), [0, 2, 0]);
});
test('tender line: two currencies, each multiplies on its own', () => {
  const l = R.tenderLine(line({tq:3.17, rateN:812.35, rc:'USD', labN:175000}), K, DEC);
  assert.deepEqual(l.rate, {IQD:205975, USD:956.14});
  assert.deepEqual(l.amt, {IQD:652941, USD:3030.96});
});
test('tender sums: trades are the sums of their lines, rounding ends on the tender price', () => {
  const trades = [{trade:'A', lines:[line({tq:2111.52, rateN:1000, labN:275.4, wp:1}), line({tq:0.33, rateN:812.35, rc:'USD'})]}, {trade:'B', lines:[line({tq:7, rateN:99.6})]}];
  const total = {IQD:3196400.4, USD:315.531}, s = R.tenderSums(trades, K, DEC, total);
  s.trades.forEach(t => ['IQD','USD'].forEach(c => assert.ok(Math.abs(t.lines.reduce((a,l)=>a+l.amt[c],0)-t.amt[c])<1e-9)));
  ['IQD','USD'].forEach(c => assert.ok(Math.abs(s.trades.reduce((a,t)=>a+t.amt[c],0)+s.rounding[c]-{IQD:3196400,USD:315.53}[c])<1e-6));
});
test('tender sums: nothing left over gives a plain zero', () => {
  const s = R.tenderSums([{trade:'A', lines:[line({tq:2, rateN:100})]}], 1, DEC, {IQD:200, USD:0});
  assert.ok(Object.is(s.rounding.IQD, 0) && Object.is(s.rounding.USD, 0));
});
