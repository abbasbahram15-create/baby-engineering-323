// Unit tests: money as shown, who sees what on Home, one word for late (lines 20, 30, 26)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const R = require('../rules_core.js');

// ---- line 20 ----
test('rCur rounds to exactly what is shown', () => {
  assert.equal(R.rCur(194687.5,0), 194688);
  assert.equal(R.rCur(6454683.32,0), 6454683);
  assert.equal(R.rCur(1.005,2), 1.01); assert.equal(R.rCur(1e-7,2), 0); assert.equal(R.rCur(0.1+0.2,2), 0.3);
  assert.equal(R.rCur('abc',0), 0); assert.equal(R.rCur(null,2), 0); assert.equal(R.rCur(-0.4,0), 0);
  for(let i=0;i<4000;i++){ const v=(i*7919%100000)/1000*(i%2?1:-1), d=i%3?2:0; assert.equal(R.nf(R.rCur(v,d),d,d).replace('-0','0'), R.nf(v,d,d).replace('-0','0'), v+' at '+d); }
});
test('a cash book of rounded rows adds up: 56,454,683 - 12,234,688 = 44,219,995', () => {
  const rows=[50000000,6454683,-11600000.25+0.25,-150000+50000,-194687.5,-70000,-120000,-120000,-30000];
  const inn=rows.filter(x=>x>0).reduce((a,x)=>a+R.rCur(x,0),0), out=rows.filter(x=>x<0).reduce((a,x)=>a+R.rCur(-x,0),0);
  assert.equal(inn,56454683); assert.equal(out,12234688); assert.equal(inn-out,44219995);
});
test('ownRate: the project own rate serves its own two currencies only', () => {
  assert.equal(R.ownRate(['IQD','USD'],1315,'IQD','USD'), 1/1315);
  assert.equal(R.ownRate(['IQD','USD'],1315,'USD','IQD'), 1315);
  assert.equal(R.ownRate(['IQD','USD'],1315,'IQD','EUR'), null);
  assert.equal(R.ownRate(['EUR','GBP'],1.2,'EUR','USD'), null);
  assert.equal(R.ownRate(['IQD','USD'],0,'IQD','USD'), null);
  assert.equal(R.ownRate(['IQD','USD'],undefined,'IQD','USD'), null);
});

// ---- line 30: the thirteen jobs, read from the app's own list ----
const src=fs.readFileSync(path.join(__dirname,'..','features10.js'),'utf8');
const JOBS=new Function(src.slice(src.indexOf('const PERMS='),src.indexOf('const LEGACY='))+';return JOBS;')();
test('homeCan: what each job sees on Home', () => {
  const W=['contract','unpaid','recv','spent','bal','price','guar'];
  const all={contract:1,unpaid:1,recv:1,spent:1,bal:1,price:1,guar:1}, none={}, cash={recv:1,spent:1,bal:1}, certs={contract:1,unpaid:1};
  const want={pm:all,accMgr:all,accountant:all,costCtl:all, engMgr:{...certs,price:1,guar:1}, cashier:{...cash,price:1,guar:1}, buyer:{price:1}, qc:none,safety:none,engineer:none,storekeeper:none,assistant:none,custom:none};
  assert.deepEqual(Object.keys(JOBS).sort(), Object.keys(want).sort());
  for(const j in want){ const p=JOBS[j][1]||[]; W.forEach(w=>{ assert.equal(R.homeCan(p,w), !!want[j][w], j+' '+w); assert.equal(R.homeCan(new Set(p),w), !!want[j][w], j+' '+w+' (set)'); }); }
  assert.equal(R.homeCan(null,'contract'), false); assert.equal(R.homeCan(undefined,'price'), false); assert.equal(R.homeCan(JOBS.pm[1],'something new'), false);
});

// ---- line 26 ----
test('isLate: more than 15 points behind plan', () => {
  assert.equal(R.isLate(12,42), true); assert.equal(R.isLate(10,25), false); assert.equal(R.isLate(10,25.1), true); assert.equal(R.isLate(80,20), false);
});
test('schedState: the header takes the worst of its parts', () => {
  assert.deepEqual(R.schedState(2,5,1), {cls:'warn',t:'1 trade late'});
  assert.deepEqual(R.schedState(2,5,3), {cls:'warn',t:'{0} trades late'});
  assert.deepEqual(R.schedState(2,5,0), {cls:'ok',t:'On plan'});
  assert.deepEqual(R.schedState(10,30,0), {cls:'bad',t:'Late'});
  assert.deepEqual(R.schedState(10,30,4), {cls:'bad',t:'Late'});
  assert.deepEqual(R.schedState(12,5,0), {cls:'ok',t:'Ahead of plan'});
  assert.deepEqual(R.schedState(12,5,1), {cls:'warn',t:'1 trade late'});
  assert.deepEqual(R.schedState(30,42,0), {cls:'ok',t:'On plan'});
});
