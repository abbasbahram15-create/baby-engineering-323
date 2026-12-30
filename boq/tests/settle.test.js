// Lines 23 and OF-9: money paid in the other currency is taken off a debt at the rate stored with the payment (run: node --test, from the folder above tests/)
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../mreq_core.js');

test('settle: same currency stays as it is, the other one goes by the payment\'s own rate', () => {
  assert.deepEqual(C.mrSettle(250.5, 'USD', 'USD', 0), { amount: 250.5, ok: true });
  assert.deepEqual(C.mrSettle(2000, 'USD', 'IQD', 1315), { amount: 2630000, ok: true });
  assert.deepEqual(C.mrSettle(2630000, 'IQD', 'USD', 1315), { amount: 2000, ok: true });
  assert.deepEqual(C.mrSettle('1310000', 'IQD', 'USD', '1310'), { amount: 1000, ok: true });
  assert.equal(C.mrSettle(1310000, 'IQD', 'USD', 1315).amount, 996.2);   // two decimals, so that shown amounts add up
  assert.equal(C.mrSettle(1000, 'USD', 'IQD', 1312.3456789).amount, 1312345.68);   // the rate itself is never rounded
});
test('settle: without a rate nothing is converted, and never NaN', () => {
  for (const fx of [0, undefined, null, '', -5, NaN, 'x']) assert.deepEqual(C.mrSettle(2000, 'USD', 'IQD', fx), { amount: 0, ok: false });
  assert.deepEqual(C.mrSettle('x', 'USD', 'IQD', 1315), { amount: 0, ok: true });
});

const D = '2026-12-03';
const steel = [{ id: 'p:p1', sup: 'Erbil Steel', supKey: 'erbil steel', cur: 'USD', amount: 1000, date: '2026-10-20', due: '2026-11-01' }];
const run = (pays, inv = steel) => { const paid = C.mrAllocatePayments(inv, pays); return { paid, bal: C.mrSupplierBalances(inv, paid, D, pays) }; };
const pm = o => Object.assign({ sup: 'Erbil Steel', cur: 'IQD', amount: 1310000, fx: 1310 }, o);

test('a dollar invoice paid in dinars is paid (3.2 payment aimed at the invoice, and a new one from the dollar row)', () => {
  for (const x of [pm({ target: 'p:p1' }), pm({ forCur: 'USD' }), pm({ forCur: 'USD', target: 'p:p1' })]) { const r = run([x]);
    assert.equal(r.paid['p:p1'], 1000); assert.equal(r.bal.length, 1);
    assert.deepEqual([r.bal[0].cur, r.bal[0].owed, r.bal[0].overdue, r.bal[0].credit], ['USD', 0, false, 0]); }
  const half = run([pm({ amount: 655000, forCur: 'USD' })]); assert.equal(half.paid['p:p1'], 500); assert.equal(half.bal[0].owed, 500);
  const more = run([pm({ amount: 1441000, forCur: 'USD' })]); assert.deepEqual([more.bal[0].owed, more.bal[0].credit], [0, 100]);   // the rest is paid in advance, in dollars
});
test('a dinar invoice paid in dollars', () => {
  const r = run([pm({ cur: 'USD', amount: 1000, fx: 1315, forCur: 'IQD' })], [Object.assign({}, steel[0], { cur: 'IQD', amount: 1315000 })]);
  assert.deepEqual([r.paid['p:p1'], r.bal.length, r.bal[0].owed], [1315000, 1, 0]);
});
test('no stored rate, or a payment nobody can recognise: as before, in its own currency', () => {
  for (const x of [pm({ fx: 0, forCur: 'USD', target: 'p:p1' }), pm({ fx: undefined, target: 'p:p1' }), pm({})]) { const r = run([x]);
    assert.equal(r.paid['p:p1'], 0); const by = c => r.bal.find(b => b.cur === c);
    assert.deepEqual([by('USD').owed, by('USD').overdue, by('IQD').credit], [1000, true, 1310000]); }
  assert.deepEqual(C.mrPaySettle(pm({ fx: 0, forCur: 'USD' }), steel), { cur: 'IQD', amount: 1310000, to: 'USD', conv: true, ok: false });
  assert.deepEqual(C.mrPaySettle(pm({}), steel), { cur: 'IQD', amount: 1310000, to: 'IQD', conv: false, ok: true });
});
test('the chosen invoice decides when its currency was corrected after the payment', () => {
  const dinar = [Object.assign({}, steel[0], { cur: 'IQD', amount: 1310000 })];
  const r = run([pm({ forCur: 'USD', target: 'p:p1' })], dinar); assert.deepEqual([r.paid['p:p1'], r.bal.length], [1310000, 1]);
  assert.equal(C.mrPaySettle(pm({ forCur: 'USD', target: 'p:gone' }), []).amount, 1000);
});
