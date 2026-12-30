// Unit tests: the day of a daily report, which report counts, and how long its sender may change it (SI-6).
const test = require('node:test');
const assert = require('node:assert/strict');
const {siteDay,repTime,repBad,repDay,repOrder,repOver,repFixable,repDateErr,repNewest,repMark,repSure,repStamp,repBehind,placeCopies,standsFor} = require('../rules_core.js');
const D = s => Date.parse(s), H = 3600e3, NOW = D('2026-12-02T10:30:00Z');
const R = (sent,pct,o) => Object.assign({loc:'pg',status:'ok',uid:'a',progress:[{trade:'Concrete',pct}],createdAt:D(sent),date:siteDay(D(sent))},o);
const top = (list,now) => { const L=repOrder(list,now); return L[L.length-1].progress[0].pct; };

test("the site's day is the day in Erbil, not the UTC day", () => {
  assert.equal(siteDay(D('2026-12-01T21:30:00Z')), '2026-12-02');
  assert.equal(siteDay(D('2026-12-01T20:59:00Z')), '2026-12-01');
});
test('a typed date after the day of sending counts on the day of sending; an earlier one stays', () => {
  const bad=R('2026-12-02T09:30:00Z',50,{date:'2027-12-02'});
  assert.equal(repDay(bad,NOW), '2026-12-02');
  assert.equal(repDay(R('2026-12-02T09:30:00Z',50,{date:'2026-11-30'}),NOW), '2026-11-30');
  assert.equal(repDay(R('2026-12-02T09:30:00Z',50,{date:'12027-12-02'}),NOW), '2026-12-02');
  assert.equal(top([bad,R('2026-12-02T10:00:00Z',95)],NOW), 95);
  assert.equal(top([bad,R('2026-12-02T10:00:00Z',95)],D('2028-01-01T08:00:00Z')), 95);
});
test('reports with right dates keep the order of 3.2.1; a rejected one is left out', () => {
  const L=[R('2026-12-01T08:00Z',40),R('2026-12-01T15:00Z',60),R('2026-12-02T08:00Z',30,{date:'2026-11-29'}),R('2026-12-02T09:00Z',99,{status:'rejected'})];
  assert.deepEqual(repOrder(L,NOW).map(r=>r.progress[0].pct), [30,40,60]);
});
test('sent without signal on 30 Nov, arrives on 2 Dec: stays 30 Nov', () => {
  const late=R('2026-11-30T12:00Z',20); assert.equal(repDay(late,NOW), '2026-11-30');
  assert.equal(top([R('2026-12-01T12:00Z',70),late],NOW), 70);
});
test('a phone clock that was ahead never beats a report with a good time (S4)', () => {
  const y=R('2027-12-01T08:00Z',50), good=[R('2026-12-01T14:00Z',70),R('2026-12-02T09:00Z',95)];
  assert.equal(repBad(y,NOW), true); assert.equal(top([y,...good],NOW), 95);
  const seen=Object.assign({},y,{clk:NOW}); assert.equal(repTime(seen,NOW+9*24*H), NOW); assert.equal(repDay(seen,NOW+9*24*H), '2026-12-02');
  assert.equal(top([seen,...good],NOW+400*24*H), 95);
  const h20=R('2026-12-03T03:00Z',50,{clk:NOW}); assert.equal(top([h20,R('2026-12-02T09:00Z',95)],NOW+5*24*H), 95);
  assert.equal(top([seen],NOW), 50);   // alone it still counts
  assert.equal(repBad(R('2026-12-02T10:38:00Z',1),NOW), false);   // a few minutes are no fault
});
test('a mark written by an office computer at 2020 is ignored (S3)', () => {
  const r=R('2026-12-01T08:00Z',95,{clk:D('2020-01-01T08:00Z')}); assert.equal(repBad(r,NOW), false); assert.equal(repDay(r,NOW), '2026-12-01');
});
test('the office marks a report from the future once, and nothing when its own clock is the wrong one (S3)', () => {
  const y=R('2027-12-01T08:00Z',50,{id:'y',uid:'b'}), a=R('2026-12-02T08:00Z',60,{id:'a'}), b=R('2026-12-02T09:00Z',70,{id:'b'});
  assert.deepEqual(repMark([y,a,b],NOW,D('2026-12-01T00:00Z')).map(r=>r.id), ['y']);
  assert.deepEqual(repMark([Object.assign({},y,{clk:NOW}),a,b],NOW+H,0), []);
  assert.deepEqual(repMark([y,a,b],D('2020-01-01T08:00Z'),0), []);
  assert.deepEqual(repMark([a,b],D('2026-11-20T08:00Z'),0), []);             // two reports later than the office clock
  assert.deepEqual(repMark([a],D('2026-11-20T08:00Z'),D('2026-12-01T00:00Z')), []);   // the project was saved later than the office clock
  // one phone a day ahead that sent three reports is no proof against the office clock
  const p=n=>R('2026-12-03T0'+n+':00Z',50,{id:'p'+n,uid:'b'}); assert.deepEqual(repMark([a,p(5),p(6),p(7)],NOW,0).map(r=>r.id), ['p5','p6','p7']);
});
test('which newer report keeps the progress', () => {
  const t=R('2026-12-02T08:00Z',95,{id:'t'}), L=[t,R('2026-12-02T09:00Z',10,{id:'o',loc:'r:1'}),R('2026-12-02T09:30Z',10,{id:'p',progress:[{trade:'Paint',pct:5}]})];
  const d={loc:'pg',date:'2026-12-01',createdAt:NOW};
  assert.equal(repOver(L,d,NOW,['Concrete']).id, 't'); assert.equal(repOver(L,d,NOW).id, 'p');
  assert.equal(repOver(L,Object.assign({},d,{date:'2026-12-02'}),NOW), null); assert.equal(repOver(L,t,NOW,['Concrete']), null);
  assert.equal(repOver([R('2027-12-01T08:00Z',50,{id:'y'})],d,NOW), null);   // a report with a wrong clock keeps nothing
});
test('the sender may change his report for 3 days, not one that is rejected or withdrawn', () => {
  const r=R('2026-11-29T11:00:00Z',50); assert.equal(repFixable(r,NOW), true); assert.equal(repFixable(r,NOW+H), false);
  assert.equal(repFixable(R('2026-12-02T09:00Z',50,{status:'rejected'}),NOW), false);
  assert.equal(repFixable(R('2027-12-01T08:00Z',50),NOW), true);
  const m=R('2027-12-01T08:00Z',50,{clk:NOW-4*24*H}); assert.equal(repFixable(m,NOW), false);
});
test('the date box: a day that has not come, a phone clock that is wrong (S5)', () => {
  assert.equal(repDateErr('2026-12-02',NOW,0), ''); assert.equal(repDateErr('2026-11-20',NOW,0), '');
  assert.equal(repDateErr('2026-12-03',NOW,0), 'future'); assert.equal(repDateErr('12027-12-02',NOW,0), 'future');
  assert.equal(repDateErr('2026-12-03',D('2026-12-02T22:30Z'),0), '');
  assert.equal(repDateErr('2020-01-01',D('2020-01-01T08:00Z'),0), 'clock');
  assert.equal(repDateErr('2026-12-02',NOW-24*H,NOW), 'clock'); assert.equal(repDateErr('2026-12-01',NOW-24*H,NOW), '');
  assert.equal(repNewest([R('2026-12-02T08:00Z',1),R('2026-12-02T09:00Z',1),R('2027-12-02T09:00Z',1,{uid:'b'})]), D('2026-12-02T09:00Z'));
  assert.equal(repNewest([R('2026-12-02T08:00Z',1)]), 0);
});
// ---- the review of 22 Dec: a clock that is behind (office or phone) is not taken for a phone that was ahead
test('an office clock some hours behind calls no report wrong and writes no mark; the fresh report counts', () => {
  const y=R('2026-12-01T10:00Z',50,{id:'y'}), t=R('2026-12-02T10:10Z',95,{id:'t'}), slow=D('2026-12-02T09:20Z');
  assert.equal(repBad(t,slow), false); assert.deepEqual(repMark([y,t],slow,0), []); assert.equal(top([y,t],slow), 95); assert.equal(repDay(t,slow), '2026-12-02');
  assert.deepEqual(repMark([Object.assign({},y,{uid:'sk'}),t],D('2026-12-02T09:58Z'),0), []);
  assert.equal(top([y,t],D('2026-12-01T22:10Z')), 95);                        // morning and evening mixed up: 12 hours
  assert.equal(repBad(R('2026-12-03T11:00Z',50),NOW), true);                  // a day ahead is a wrong clock
});
test('a mark that a person in the office took away is not written again', () => {
  const r=R('2026-12-02T08:00Z',95,{id:'r',clk:0}), slow=D('2026-12-01T05:00Z'); assert.equal(repBad(r,NOW), false); assert.deepEqual(repMark([r],slow,0), []);
  assert.deepEqual(repMark([Object.assign({},r,{clk:null})],slow,0).length, 1);
});
test('how late it is at least: only what two of them agree on (two senders, or one and the project)', () => {
  const a=R('2026-12-02T08:00Z',1), b=R('2026-12-02T09:00Z',1), y=R('2027-12-02T09:00Z',1,{uid:'b'});
  assert.equal(repSure([a,b],0), 0); assert.equal(repSure([a,b,y],0), D('2026-12-02T09:00Z')); assert.equal(repSure([a],D('2026-12-02T06:00Z')), D('2026-12-02T06:00Z'));
  assert.equal(repSure([b,Object.assign({},y,{clk:NOW})],0), 0); assert.equal(repSure([],NOW), 0);
});
test('a new report is sent after the reports its sender could see, also from a phone that is behind', () => {
  const c=R('2026-12-02T10:00Z',50), late=D('2026-12-02T07:30Z'); assert.equal(repStamp([c],late,0), D('2026-12-02T10:00Z')+1); assert.equal(repStamp([c],NOW,0), NOW);
  assert.equal(top([c,R('2026-12-02T07:30Z',95,{createdAt:repStamp([c],late,0)})],NOW), 95);
  assert.equal(repStamp([c],D('2026-12-01T10:00Z'),D('2026-12-02T08:00Z')), D('2026-12-02T10:00Z')+1);   // a day behind, two others know better
  assert.equal(repStamp([R('2027-12-02T10:00Z',50),Object.assign({},c,{clk:NOW})],late,0), late);        // never after a wrong clock
  // a phone some hours ahead does not block the ones who saw its report
  const x=R('2026-12-02T15:00Z',50); assert.equal(top([x,R('2026-12-02T10:30Z',95,{createdAt:repStamp([x],NOW,0)})],NOW), 95);
});
test('which clock is the wrong one: the reader is behind when somebody else is later', () => {
  const r=R('2026-12-03T11:00Z',50,{id:'r'}), c=R('2026-12-02T12:00Z',50,{id:'c',uid:'b'});
  assert.equal(repBehind([r],r,NOW,0), false); assert.equal(repBehind([r,c],r,NOW,0), true); assert.equal(repBehind([r],r,NOW,NOW+H), true); assert.equal(repBehind([r,Object.assign({},c,{clk:NOW})],r,NOW,NOW), false);
});
// "Expand repeats": a report on a place that stood for several equal ones goes on counting for all of them
test('a report stands for the copies that were made of its place after it, and for no others', () => {
  const T1=1000, T2=2000, C=placeCopies({floors:[{id:'f1'},{id:'f2',cp:['f1',T1]}],units:[{id:'u1',floorId:'f1'},{id:'u2',floorId:'f1',cp:['u1',T1]},{id:'u3',floorId:'f2',cp:['u1',T1]},{id:'u4',floorId:'f2',cp:['u1',T1]},{id:'u5',floorId:'f1',cp:['u2',T2]}],rooms:[{id:'r1'},{id:'r2',cp:['r1',T1]}]});
  assert.deepEqual(standsFor('ug:u1',500,C), ['ug:u1','ug:u2','ug:u3','ug:u4','ug:u5'], 'written before: all copies, also the copy of a copy');
  assert.deepEqual(standsFor('ug:u1',1500,C), ['ug:u1'], 'written after: the place itself');
  assert.deepEqual(standsFor('ug:u2',1500,C), ['ug:u2','ug:u5']);
  assert.deepEqual(standsFor('fg:f1',0,C), ['fg:f1','fg:f2']); assert.deepEqual(standsFor('r:r1',999,C), ['r:r1','r:r2']); assert.deepEqual(standsFor('r:r1',1000,C), ['r:r1']);
  assert.deepEqual(standsFor('pg',0,C), ['pg']); assert.deepEqual(standsFor('ug:gone',0,C), ['ug:gone']);
  assert.deepEqual(standsFor('fg:f1',0,placeCopies({})), ['fg:f1']);
  // damaged data must not turn in circles
  assert.deepEqual(standsFor('ug:a',0,placeCopies({units:[{id:'a',cp:['b',9]},{id:'b',cp:['a',9]},{id:'c',cp:'x'}]})), ['ug:a','ug:b']);
});

