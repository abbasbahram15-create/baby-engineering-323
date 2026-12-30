// Unit tests for the material-request core logic (run: node --test, from the folder above tests/)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const C = require('../mreq_core.js');

test('supplier key ignores spaces and case', () => {
  assert.equal(C.mrSupKey(' Erbil  Cement '), C.mrSupKey('erbil cement'));
  assert.equal(C.mrSupKey('Erbil Cement'), 'erbil cement');
});

test('approval only for later dates, never for approvers', () => {
  assert.equal(C.mrNeedsApproval('2026-12-05', '2026-12-03', false), true);
  assert.equal(C.mrNeedsApproval('2026-12-03', '2026-12-03', false), false);
  assert.equal(C.mrNeedsApproval('2026-12-01', '2026-12-03', false), false);
  assert.equal(C.mrNeedsApproval('2026-12-05', '2026-12-03', true), false);
  assert.equal(C.mrNeedsApproval('', '2026-12-03', false), false);
});

const L = (o) => Object.assign({ id: 'x', k: 'c', qty: 10, issued: 0, needBy: '2026-12-03', createdAt: 1, status: 'open' }, o);

test('allocation: part in store, rest to buy', () => {
  const a = C.mrAllocate([L({ id: 'a' })], { c: 5 }, {});
  assert.deepEqual(a.a, { rem: 10, fromStore: 5, onWay: 0, toBuy: 5 });
});
test('allocation: what is on the way reduces what to buy', () => {
  const a = C.mrAllocate([L({ id: 'a' })], { c: 5 }, { c: 3 });
  assert.deepEqual(a.a, { rem: 10, fromStore: 5, onWay: 3, toBuy: 2 });
});
test('allocation: earliest needed is served first', () => {
  const a = C.mrAllocate([L({ id: 'late', qty: 4, needBy: '2026-12-04' }), L({ id: 'early', qty: 4, needBy: '2026-12-03' })], { c: 6 }, {});
  assert.equal(a.early.fromStore, 4);
  assert.equal(a.late.fromStore, 2);
  assert.equal(a.late.toBuy, 2);
});
test('allocation: ready lines are served before everything else', () => {
  const a = C.mrAllocate([L({ id: 'first', qty: 4, needBy: '2026-12-01' }), L({ id: 'ready', qty: 4, needBy: '2026-12-09', readyAt: 5 })], { c: 4 }, {});
  assert.equal(a.ready.fromStore, 4);
  assert.equal(a.first.fromStore, 0);
});
test('allocation: pending, rejected and cancelled lines get nothing', () => {
  const a = C.mrAllocate([L({ id: 'p', appr: 'pending' }), L({ id: 'r', appr: 'rejected' }), L({ id: 'x', status: 'cancelled' }), L({ id: 'ok', qty: 3 })], { c: 3 }, {});
  assert.equal(a.ok.fromStore, 3);
  for (const id of ['p', 'r', 'x']) assert.deepEqual(a[id], { rem: 0, fromStore: 0, onWay: 0, toBuy: 0 });
});
test('allocation: what was handed out is no longer needed', () => {
  const a = C.mrAllocate([L({ id: 'a', qty: 10, issued: 4 })], { c: 0 }, {});
  assert.deepEqual(a.a, { rem: 6, fromStore: 0, onWay: 0, toBuy: 6 });
});

test('line status', () => {
  const al = (o) => Object.assign({ rem: 10, fromStore: 0, onWay: 0, toBuy: 10 }, o);
  assert.equal(C.mrLineStatus(L({ status: 'cancelled' }), al()), 'cancelled');
  assert.equal(C.mrLineStatus(L({ appr: 'pending' }), al()), 'pending');
  assert.equal(C.mrLineStatus(L({ appr: 'rejected' }), al()), 'rejected');
  assert.equal(C.mrLineStatus(L({ issued: 10 }), al({ rem: 0 })), 'issued');
  assert.equal(C.mrLineStatus(L({ issued: 4 }), al({ rem: 6 })), 'partly');
  assert.equal(C.mrLineStatus(L({ readyAt: 9 }), al({ fromStore: 10, toBuy: 0 })), 'ready');
  assert.equal(C.mrLineStatus(L({}), al({ fromStore: 10, toBuy: 0 })), 'instore');
  assert.equal(C.mrLineStatus(L({}), al({ onWay: 4, toBuy: 6 })), 'bought');
  assert.equal(C.mrLineStatus(L({}), al()), 'tobuy');
  assert.notEqual(C.mrLineStatus(L({}), al()), 'pending'); // a line without "appr" (made before v30) counts as approved
});

test('lateness', () => {
  assert.equal(C.mrIsLate('tobuy', '2026-12-01', '2026-12-03'), true);
  assert.equal(C.mrIsLate('issued', '2026-12-01', '2026-12-03'), false);
  assert.equal(C.mrIsLate('tobuy', '2026-12-03', '2026-12-03'), false);
  assert.equal(C.mrIsLate('cancelled', '2026-12-01', '2026-12-03'), false);
  assert.equal(C.mrIsLate('pending', '2026-12-01', '2026-12-03'), true);
});

test('invoice file name', () => {
  assert.equal(C.mrInvoiceName('2026-12-03', 'Erbil Cement Co', 'Portland cement'), '2026-12-03 Erbil Cement Co — Portland cement.pdf');
  assert.equal(C.mrInvoiceName('2026-12-03', 'A/B: Supply', 'Tiles'), '2026-12-03 A-B- Supply — Tiles.pdf');
  assert.equal(C.mrInvoiceName('2026-12-03', '', 'Portland cement'), '2026-12-03 — Portland cement.pdf');
});

const PUR = (o) => Object.assign({ id: 'p1', v: 30, pay: 'later', sup: 'Erbil Cement', supplier: 'Erbil Cement', total: 1000, cur: 'IQD', fx: 1310, date: '2026-12-01' }, o);
test('payables: pay-later purchases and storekeeper invoices', () => {
  assert.equal(C.mrPayables([PUR({})], [])[0].amount, 1000);
  const withInv = C.mrPayables([PUR({ inv: 'i1' })], [{ id: 'i1', pid: 'p1', amount: 950, cur: 'IQD' }]);
  assert.equal(withInv[0].amount, 950);
  assert.equal(withInv[0].differs, true);
  assert.equal(C.mrPayables([PUR({ pay: 'spot' })], []).length, 0);
  assert.equal(C.mrPayables([PUR({ pay: undefined, v: undefined })], []).length, 0); // before v30 = paid on the spot
  const st = C.mrPayables([], [{ id: 'i9', pid: null, amount: 300, cur: 'USD', sup: 'Sulaimani Supply', at: Date.parse('2026-12-02') }]);
  assert.equal(st.length, 1);
  assert.equal(st[0].id, 'i:i9');
  assert.equal(st[0].cur, 'USD');
  assert.equal(st[0].amount, 300);
  assert.equal(C.mrPayables([], [{ id: 'i8', pid: null, amount: null, cur: 'USD' }]).length, 0); // amount still to enter
});

test('payments go to the oldest first, or to the chosen invoice', () => {
  const pay = C.mrPayables([PUR({ id: 'A', date: '2026-12-01', total: 1000 }), PUR({ id: 'B', date: '2026-12-02', total: 500 })], []);
  let paid = C.mrAllocatePayments(pay, [{ sup: 'Erbil Cement', cur: 'IQD', amount: 1200 }]);
  assert.equal(paid['p:A'], 1000);
  assert.equal(paid['p:B'], 200);
  paid = C.mrAllocatePayments(pay, [{ sup: 'Erbil Cement', cur: 'IQD', amount: 500, target: 'p:B' }, { sup: 'Erbil Cement', cur: 'IQD', amount: 300 }]);
  assert.equal(paid['p:B'], 500);
  assert.equal(paid['p:A'], 300);
  paid = C.mrAllocatePayments(pay, [{ sup: 'Erbil Cement', cur: 'USD', amount: 50 }]);
  assert.equal(paid['p:A'] || 0, 0);
  assert.equal(paid['p:B'] || 0, 0);
});

test('balances per supplier and currency, overdue, names grouped', () => {
  const pay = C.mrPayables([PUR({ id: 'A', sup: 'Erbil Cement', date: '2026-11-20', due: '2026-12-01', total: 1000 }), PUR({ id: 'B', sup: ' erbil  cement ', date: '2026-12-02', total: 500 })], []);
  const paid = C.mrAllocatePayments(pay, [{ sup: 'Erbil Cement', cur: 'IQD', amount: 200 }]);
  const b = C.mrSupplierBalances(pay, paid, '2026-12-03');
  assert.equal(b.length, 1);
  assert.equal(b[0].invoiced, 1500);
  assert.equal(b[0].paid, 200);
  assert.equal(b[0].owed, 1300);
  assert.equal(b[0].oldest, '2026-11-20');
  assert.equal(b[0].overdue, true);
  const b2 = C.mrSupplierBalances(pay, C.mrAllocatePayments(pay, [{ sup: 'erbil cement', cur: 'IQD', amount: 1000 }]), '2026-12-03');
  assert.equal(b2[0].overdue, false); // the overdue invoice is paid
});

test('WhatsApp links', () => {
  assert.equal(C.mrWaUrl('+964 750 123 4567', 'Hi there'), 'https://wa.me/9647501234567?text=Hi%20there');
  assert.equal(C.mrWaUrl('00964 750 123 4567', 'x'), 'https://wa.me/9647501234567?text=x');
  assert.equal(C.mrWaUrl('', 'x'), 'https://wa.me/?text=x');
});

const D = { engMgr: ['mrApprove'], costCtl: ['priceCheck'], accountant: ['supPay'], accMgr: ['supPay'], cashier: ['supPay'] };
test('version-30 permission defaults', () => {
  assert.ok(C.mrPermsV30({ job: 'engMgr', perms: ['plan'] }, D).includes('mrApprove'));
  assert.ok(C.mrPermsV30({ job: 'engMgr', perms: ['plan'] }, D).includes('plan'));
  assert.ok(C.mrPermsV30({ job: 'costCtl', perms: ['plan'] }, D).includes('priceCheck'));
  assert.ok(C.mrPermsV30({ job: 'accountant', perms: ['cash'] }, D).includes('supPay'));
  assert.deepEqual(C.mrPermsV30({ job: 'engMgr', perms: ['plan'], pv: 30 }, D), ['plan']);
  assert.deepEqual(C.mrPermsV30({ job: 'engineer', perms: ['siteReport'] }, D), ['siteReport']);
});

const FX = path.join(__dirname, 'fixtures');
test('JPEG size', () => {
  assert.deepEqual(C.mrJpegSize(new Uint8Array(fs.readFileSync(path.join(FX, 'a.jpg')))), { w: 40, h: 20 });
  assert.deepEqual(C.mrJpegSize(new Uint8Array(fs.readFileSync(path.join(FX, 'b.jpg')))), { w: 20, h: 40 });
});

test('PDF from photos: one page per photo', () => {
  const pages = ['a.jpg', 'b.jpg'].map(f => { const bytes = new Uint8Array(fs.readFileSync(path.join(FX, f))); return Object.assign({ bytes }, C.mrJpegSize(bytes)); });
  const pdf = C.mrPdfFromJpegs(pages);
  assert.ok(pdf instanceof Uint8Array);
  const head = Buffer.from(pdf.slice(0, 8)).toString('latin1');
  const tail = Buffer.from(pdf.slice(-6)).toString('latin1');
  assert.equal(head, '%PDF-1.4');
  assert.match(tail, /%%EOF\s*$/);
  fs.writeFileSync('/tmp/mr_test.pdf', pdf);
});
