// Unit tests: numbers, dates and axis labels of 3.2.2 (lines 17, 54, 70)
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules_core.js');

test('axis labels: a cut-off first month gives way, crowded months are thinned', () => {
  assert.deepEqual(R.roomyLabels([0,2.1,22,42],[4,4,4,4]), [1,2,3]);
  assert.deepEqual(R.roomyLabels([0,6,26],[4,4,4]), [0,1,2]);
  assert.deepEqual(R.roomyLabels([0,5,10,15,20],[8,8,8,8,8]), [1,3]);
  assert.deepEqual(R.roomyLabels([0],[50]), [0]);
  assert.deepEqual(R.roomyLabels([],[]), []);
});

// ---- line 17: one way of writing numbers, whatever language the device is set to ----
const {spawnSync} = require('node:child_process');
for(const loc of ['tr_TR.UTF-8','ar_IQ.UTF-8','en_US.UTF-8']) test('numbers on a device set to '+loc, () => {
  const r = spawnSync(process.execPath, ['-e', 'const R=require('+JSON.stringify(require.resolve('../rules_core.js'))+');console.log(JSON.stringify([(1234567.5).toLocaleString(),R.nf(1234567.5,0,2),R.nf(273152287.24,0,0),R.nf(194.7,0,1),R.nf(5.5,2,2),R.nf("abc",0,2),R.nf(-0.4,0,0)]))'], {env:{...process.env, LC_ALL:loc}, encoding:'utf8'});
  const v = JSON.parse(r.stdout);
  if(loc!=='en_US.UTF-8') assert.notEqual(v[0], '1,234,567.5', 'the device language is in force');
  assert.deepEqual(v.slice(1), ['1,234,567.5','273,152,287','194.7','5.50','0','-0']);
});
test('Arabic numerals switch: digits and marks both ways', () => {
  assert.equal(R.toArDigits('273,152,287'), '٢٧٣٬١٥٢٬٢٨٧');
  assert.equal(R.toArDigits('194.7'), '١٩٤٫٧');
  assert.equal(R.toArDigits('No. 3, 4'), 'No. ٣, ٤');
  assert.equal(R.latinDigits('IQD ٢٧٣٬١٥٢٬٢٨٧ · ١٩٤٫٧ · ۱۲۳۴۵۶۷۸۹۰'), 'IQD 273,152,287 · 194.7 · 1234567890');
  assert.equal(R.latinDigits(null), '');
  assert.equal(R.latinDigits('كلفة، ٪ 12'), 'كلفة، ٪ 12');
});

// ---- line 70: Kurdish dates are built from the date's own numbers, day first, no month or day names ----
test('Kurdish dates: numbers only, day first', () => {
  const d = new Date(2026,11,3,7,1), c = R.ckbDate;
  assert.equal(c(d,{year:'numeric',month:'short',day:'numeric'}), '3/12/2026');
  assert.equal(c(d), '3/12/2026');
  assert.equal(c(d,{month:'short',day:'numeric'}), '3/12');
  assert.equal(c(d,{day:'numeric',month:'short'}), '3/12');                       // the order of the keys does not matter
  assert.equal(c(d,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}), '3/12 07:01');
  assert.equal(c(new Date(2026,10,28,12),{weekday:'short',day:'numeric'}), '28/11');
  assert.equal(c(d,{month:'short',year:'2-digit'}), '12/26');
  assert.equal(c(new Date(2027,0,1),{month:'short',year:'2-digit'}), '1/27');
  assert.equal(c(d,{hour:'2-digit',minute:'2-digit'}), '07:01');
  assert.equal(c(new Date(2026,11,4,19,5),{hour:'2-digit',minute:'2-digit'}), '19:05');
  // the admin panel's shape, and shapes the app does not use yet: the all-number date, never the browser's words
  for(const o of [{year:'numeric',month:'2-digit',day:'2-digit'},{dateStyle:'full'},{weekday:'long'},{year:'numeric'},{}]) assert.equal(c(d,o), '3/12/2026');
  assert.equal(c(new Date(NaN)), '');
});
test('Kurdish dates follow the clock of the phone (Baghdad)', () => {
  const r = spawnSync(process.execPath, ['-e', 'const c=require('+JSON.stringify(require.resolve('../rules_core.js'))+').ckbDate;console.log(JSON.stringify([c(new Date(2026,11,1),{month:"short",year:"2-digit"}),c(new Date(2026,11,4,1,30),{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}),c(new Date("2026-12-03T22:30:00Z"))]))'], {env:{...process.env, TZ:'Asia/Baghdad'}, encoding:'utf8'});
  assert.deepEqual(JSON.parse(r.stdout), ['12/26','4/12 01:30','4/12/2026']);
});
test('the Arabic-numerals switch leaves the places {0}, {1} of a text alone', () => {
  assert.equal(R.toArDigits('{0} پرۆژە لە {1} · 1,250.5'), '{0} پرۆژە لە {1} · ١٬٢٥٠٫٥');
});

// found on a project with 7,000 lines (3.2.1 and before): more than 90 % of the time of a screen went into making a new number formatter for every single number
test('numbers: one formatter per shape, and the same text as before for every number', () => {
  const old = (n, min, max) => ((+n) || 0).toLocaleString('en-US', { minimumFractionDigits: min, maximumFractionDigits: max });
  const list = [0, -0, 1, -1, 0.005, 1.005, 2.675, 12.345, -12.345, 999.995, 1000, 1234.5, 1234567.891, -1234567.891, 1e-7, 1e15, 123456789012345680000, NaN, Infinity, -Infinity, null, undefined, '', '12.5', 'x', true];
  for (let i = 0; i < 300; i++) list.push((i * 7919 % 100003) / 97 - 400);
  for (const [min, max] of [[0, 0], [0, 1], [0, 2], [0, 3], [2, 2], [1, 3], [0, 6]]) list.forEach(n => assert.equal(R.nf(n, min, max), old(n, min, max), String(n) + ' with ' + min + '/' + max));
  assert.equal(R.nf(5), old(5)); assert.throws(() => R.nf(5, 3, 1), RangeError); assert.throws(() => R.nf(5, 3, 1), RangeError);   // a shape that cannot be is refused every time, not remembered
  let made = 0, slow = 0; const Real = Intl.NumberFormat, tl = Number.prototype.toLocaleString;
  Intl.NumberFormat = function (...a) { made++; return new Real(...a); }; Number.prototype.toLocaleString = function (...a) { slow++; return tl.apply(this, a); };
  try { for (let i = 0; i < 5000; i++) R.nf(i / 7, 0, i % 5); } finally { Intl.NumberFormat = Real; Number.prototype.toLocaleString = tl; }
  assert.ok(made + slow <= 5, 'five shapes need at most five formatters, there were ' + (made + slow));
});

// ---- an exchange rate is written as it was entered: the market quotes 100 dollars, so half dinars are common ----
test('exchange rates keep the decimals a person entered', () => {
  const w = v => R.nf(v, 0, R.rateDec(v));
  assert.deepEqual([1327.5, 1315, 1527.25, 1/(1/1327.5), 42, 41.7, 0.86, 0.0007604563].map(w), ['1,327.5','1,315','1,527.25','1,327.5','42','41.7','0.86','0.0008']);
  assert.deepEqual([1522.98812, 1131.0344827].map(w), ['1,523','1,131'], 'a worked-out rate stays short');
});
