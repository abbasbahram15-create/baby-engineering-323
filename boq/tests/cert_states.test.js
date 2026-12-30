// OF-4, OF-5, K1, K11, K13: how the issued certificates of a project stand, and the one tolerance for certificates, suppliers and subcontractors.
const test=require('node:test'), assert=require('node:assert/strict');
const {certStates,payTol}=require('../cert_core.js'); const {mrPayables,mrSettleAll,mrSupplierBalances,mrDinarRate}=require('../mreq_core.js');
const D=(i,u)=>({IQD:i||0,USD:u||0}); let N=0;
const C=(id,pay,o)=>Object.assign({id,no:++N,payP:typeof pay==='number'?D(pay):pay},o); const R=(certId,amount,cur,fx,date)=>({certId,amount,cur:cur||'IQD',fx:fx==null?1310:fx,date:date||'2026-12-09'});

test('a part payment leaves the certificate open; the receipt taken away, everything is owed again', () => {
  const c=C('a',8209010); let s=certStates([c],[R('a',300000)]); assert.deepEqual([s.by.a.st,s.by.a.rest,s.n,s.p],['part',D(7909010),1,D(7909010)]); assert.equal(s.by.a.at,null);
  s=certStates([c],[]); assert.deepEqual([s.by.a.st,s.n,s.p],['open',1,D(8209010)]);
  s=certStates([c],[R('a',300000,'IQD',1310,'2026-12-01'),R('a',7909010,'IQD',1310,'2026-12-05')]); assert.deepEqual([s.by.a.st,s.n,s.p,s.by.a.at],['paid',0,D(),Date.parse('2026-12-05')]);
});
test('marked by hand without a receipt: paid in full, as before; with a smaller receipt: part paid and named', () => {
  let s=certStates([C('a',5e6,{paidAt:7})],[]); assert.deepEqual([s.by.a.st,s.by.a.hand,s.by.a.at,s.n],['paid',true,7,0]);
  s=certStates([C('a',5e6,{paidAt:7})],[R('a',1e6)]); assert.deepEqual([s.by.a.st,s.by.a.was,s.by.a.rest.IQD,s.n],['part',true,4e6,1]);
  s=certStates([C('a',5e6,{paidBy:'receipt'})],[R('a',1e6)]); assert.equal(s.by.a.was,false);   // 3.2.2 itself never leaves the mark on a part payment
});
test('marked as paid by an older version after its receipt was deleted: still owed, and it says so', () => {
  let s=certStates([C('a',5e6,{paidAt:7,paidBy:'receipt'})],[]); assert.deepEqual([s.by.a.st,s.by.a.lost,s.by.a.rest.IQD,s.n],['open',true,5e6,1]);
  assert.equal(certStates([C('a',5e6,{paidAt:null,paidBy:'receipt'})],[]).by.a.lost,false); assert.equal(certStates([C('a',5e6,{paidAt:7})],[]).by.a.lost,false); assert.equal(certStates([C('a',5e6,{paidAt:7,paidBy:'receipt'})],[R('a',5e6)]).by.a.lost,false);
});
test('the receipt was deleted by a phone with an older version: the mark counts for nothing', () => {
  const s=certStates([C('a',5e6,{paidAt:7,paidBy:'receipt'})],[]); assert.deepEqual([s.by.a.st,s.by.a.hand,s.n,s.p],['open',false,1,D(5e6)]);
});
test('a certificate in the client\'s favour comes off what he owes (check-money.md)', () => {
  const s=certStates([C('1',3e6,{paidAt:7}),C('2',-1552252.78),C('3',2658052.78)],[]);
  assert.equal(s.by['2'].st,'credit'); assert.deepEqual([s.by['3'].cov.IQD,s.by['3'].rest.IQD,s.n,s.p.IQD],[1552253,1105800,1,1105800]);
  const t=certStates([C('2',-1552252.78),C('3',2658052.78)],[R('3',1105800)]); assert.deepEqual([t.by['3'].st,t.n,t.p.IQD,t.by['3'].at],['paid',0,0,Date.parse('2026-12-09')]);
});
test('money above one certificate comes off the next, never into another currency, never below 0', () => {
  let s=certStates([C('a',751201),C('b',100000),C('c',D(0,50))],[R('a',800000)]); assert.deepEqual(s.by.a.over,D(48799)); assert.deepEqual([s.by.b.rest.IQD,s.by.c.rest.USD,s.n],[51201,50,2]);
  s=certStates([C('a',1000000),C('b',20000)],[R('a',1100000)]); assert.deepEqual([s.by.b.st,s.n,s.p],['paid',0,D()]);
});
test('a certificate without a mark or receipt that asks for nothing is not waiting', () => { const s=certStates([C('a',0)],[]); assert.deepEqual([s.by.a.st,s.n],['none',0]); });

test('payTol: 250 dinars, a cent, or 250 dinars at the rate of the payment', () => {
  assert.equal(payTol('IQD'),250); assert.equal(payTol('USD'),0.01); assert.equal(payTol('USD',1310),250/1310); assert.equal(payTol('USD',0),0.01); assert.equal(payTol('IQD',1310),250);
  assert.equal(mrDinarRate('IQD','USD',1310),1310); assert.equal(mrDinarRate('USD','IQD',1310),0); assert.equal(mrDinarRate('IQD','IQD',1310),0); assert.equal(mrDinarRate('USD','IQD',1/1310,['USD','IQD']),1310); assert.equal(mrDinarRate('IQD','USD',1.07,['USD','EUR']),0);
});
const buy=(id,total,cur,o)=>Object.assign({id,date:'2026-12-01',due:'2026-12-03',supplier:'Sherko',pay:'later',total,cur:cur||'IQD',fx:1310},o); const pm=(amount,cur,fx,o)=>Object.assign({sup:'Sherko',amount,cur,fx,forCur:'IQD',date:'2026-12-04'},o);
const bal=(pu,pays,curs)=>{ const y=mrPayables(pu,[]), S=mrSettleAll(y,pays,curs); return {S,b:mrSupplierBalances(y,S.paid,'2026-12-20',pays,S.open,curs)}; };
test('suppliers: an invoice in dinars paid in dollars leaves a few dinars: settled, not overdue for ever', () => {
  const {S,b}=bal([buy('1',2630100)],[pm(2000,'USD',1315)]); assert.equal(S.paid['p:1'],2630000); assert.equal(S.open['p:1'],0); assert.deepEqual([b[0].owed,b[0].overdue,b[0].oldest,b[0].credit,b[0].paid],[0,false,'',0,2630000]);
  const k=bal([buy('1',2630300)],[pm(2000,'USD',1315)]).b[0]; assert.deepEqual([k.owed,k.overdue],[300,true]);   // can be paid: stays
});
test('suppliers: an invoice in dollars paid in dinars; the note decides', () => {
  const {b}=bal([buy('1',1234.56,'USD')],[pm(1617250,'IQD',1310,{forCur:'USD'})]); assert.deepEqual([b[0].cur,b[0].owed,b[0].overdue],['USD',0,false]);
  assert.ok(bal([buy('1',1234.56,'USD')],[pm(1617000,'IQD',1310,{forCur:'USD'})]).b[0].overdue);
});
test('suppliers: in his own currency every dinar still counts, and a small rest is not taken from the next payment', () => {
  const k=bal([buy('1',100100)],[pm(100000,'IQD',1310)]).b[0]; assert.deepEqual([k.owed,k.overdue],[100,true]);
  const {S}=bal([buy('1',2630100),buy('2',500000,'IQD',{date:'2026-12-02'})],[pm(2000,'USD',1315),pm(500000,'IQD',1310)]); assert.deepEqual(S.open,{'p:1':0,'p:2':0});
});
test('suppliers: too little to give back is no credit; real currencies decide', () => {
  assert.equal(bal([buy('1',2629900)],[pm(2000,'USD',1315)]).b[0].credit,0); assert.equal(bal([buy('1',2629000)],[pm(2000,'USD',1315)]).b[0].credit,1000);
  const k=bal([buy('1',1000)],[pm(934,'USD',1.07)],['USD','EUR']).b[0]; assert.deepEqual([k.owed,k.overdue],[0.62,true]);
});
test('suppliers: a rest that would be written as 0 does not stand there as overdue', () => {
  const k=bal([buy('1',100000.33)],[pm(100000,'IQD',1310)]).b[0]; assert.deepEqual([k.owed,k.overdue],[0,false]);
  const d=bal([buy('1',100.01,'USD')],[pm(100,'USD',1310,{forCur:'USD'})]).b[0]; assert.deepEqual([d.owed,d.overdue],[0.01,true]);
});
