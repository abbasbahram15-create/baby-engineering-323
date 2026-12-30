// Unit tests: the certificate sum, payments of a certificate, versions of a variation (3.2.2, cert_core.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const {contractSum,certSum,certPay,pctMove,voRev,voNow,voAsk,ansFits} = require('../cert_core.js');
const D=(iqd,usd)=>({IQD:iqd||0,USD:usd||0});
const L=(rows)=>rows.map(([a,pc,vo])=>({a:typeof a==='number'?D(a):a,pc,vo:!!vo}));
const T={ret:5,adv:10,rec:20,tax:3,pen:D(100000)};
// a chain of certificates the way the app makes them: previous net and tax so far come from the ones before
function chain(steps){ let prev=D(),tb=D(); return steps.map(s=>{ const r=certSum(Object.assign({fx:1310},T,s,{prevNet:prev,taxBefore:tb})); prev=r.netToDate; tb=D(tb.IQD+r.tax.IQD,tb.USD+r.tax.USD); return r; }); }

test('small example: terms are to date, no new work gives exactly 0', () => {
  const a=L([[8e6,50],[2e6,0]]), [c1,c2,c3]=chain([{lines:a},{lines:a},{lines:L([[8e6,70],[2e6,0]])}]);
  assert.equal(c1.gross.IQD,4000000); assert.equal(c1.netToDate.IQD,2900000); assert.equal(c1.tax.IQD,87000); assert.equal(c1.payable.IQD,2813000);
  assert.equal(c2.due.IQD,0); assert.equal(c2.tax.IQD,0); assert.equal(c2.payable.IQD,0); assert.ok(Object.is(c2.payable.IQD,0)&&Object.is(c2.tax.USD,0));
  assert.equal(c3.gross.IQD,5600000); assert.equal(c3.netToDate.IQD,4220000); assert.equal(c3.due.IQD,1320000); assert.equal(c3.tax.IQD,39600); assert.equal(c3.payable.IQD,1280400);
});
test('no new work is exactly 0 for any odd figures', () => {
  let seed=7; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<4000;i++){ const lines=[...Array(5)].map(()=>({a:D(rnd()*1e7,rnd()*5e3),pc:rnd()*100}));
    const x={lines,ret:rnd()*12,adv:rnd()*20,rec:rnd()*30,tax:rnd()*5,mos:D(rnd()*1e5,rnd()*100),pen:D(rnd()*1e4),fx:1310};
    const a=certSum(x), b=certSum(Object.assign({},x,{prevNet:a.netToDate,taxBefore:a.tax}));
    assert.deepEqual([b.due,b.tax,b.payable],[D(),D(),D()]);
    const g=c=>Math.round((a.work[c]+a.mos[c]-a.less[c])*100)/100, nt=c=>Math.round((a.gross[c]-a.retention[c]-a.advRec[c]-a.penalties[c])*100)/100;   // the printed rows add up
    assert.ok(Math.abs(a.gross.IQD-g('IQD'))<0.02&&Math.abs(a.gross.USD-g('USD'))<0.02); assert.equal(a.netToDate.IQD,nt('IQD')); assert.equal(a.netToDate.USD,nt('USD')); }
});
test('demo: IPC 1 and the terms of IPC 2', () => {
  const g1=6794403.4912, g2=12364908.64, orig=273152287.2408;
  const c1=certSum({lines:L([[g1,100],[orig-g1,0]]),ret:5}); assert.equal(c1.payable.IQD,6454683.32); assert.equal(Math.round(c1.gross.IQD),6794403);
  const c2=certSum({lines:L([[g2,100],[orig-g2,0]]),...T,prevNet:c1.netToDate}); assert.equal(Math.round(c2.netToDate.IQD),9173681); assert.equal(Math.round(c2.payable.IQD),2637428);
});
test('advance: recovered at most the advance; the advance is a part of the original contract only', () => {
  const r=certSum({lines:L([[8e6,100],[2e6,100],[1e6,100,1]]),ret:0,adv:10,rec:20}); assert.equal(r.advance.IQD,1000000); assert.equal(r.advRec.IQD,1000000); assert.equal(r.original.IQD,10000000); assert.equal(r.add.IQD,1000000);
});
test('tax: given back on a correction downwards, at most what was taken; 3 % of the net at the end', () => {
  const net=[6454683.32,11746663.5,8633733.95,11746663.5]; let prev=D(),tb=D(),sum=0; const out=[];
  for(const v of net){ const r=certSum({lines:L([[v,100]]),ret:0,tax:3,prevNet:prev,taxBefore:tb}); prev=r.netToDate; tb=D(tb.IQD+r.tax.IQD); sum+=r.tax.IQD; out.push(r); }
  assert.equal(Math.round(sum),Math.round(11746663.5*0.03)); assert.ok(out[2].tax.IQD<0); assert.equal(out[2].payable.IQD,Math.round((out[2].due.IQD-out[2].tax.IQD)*100)/100);
  const none=certSum({lines:L([[1e6,0]]),tax:3,prevNet:D(500000),taxBefore:D(0)}); assert.equal(none.tax.IQD,0); assert.equal(none.payable.IQD,-500000);
  const part=certSum({lines:L([[1e6,0]]),tax:3,prevNet:D(500000),taxBefore:D(4000)}); assert.equal(part.tax.IQD,-4000); assert.equal(part.payable.IQD,-496000);
});
test('work taken out: never above the revised contract (demo, omission of 20,000,000)', () => {
  const ac=40112160, rest=273152287-ac, x=(a,b,c,mos)=>certSum({lines:L([[rest,a],[ac,b],[4500000,c,1]]),om:D(20000000),fx:1310,ret:5,mos:D(mos||0)});
  assert.equal(x(0,0,0).gross.IQD,0); assert.equal(x(50,50,50).gross.IQD,138826143.5); assert.equal(x(100,50,100).gross.IQD,257596207);
  const all=x(100,100,100); assert.equal(all.work.IQD,277652287); assert.equal(all.less.IQD,20000000); assert.equal(all.gross.IQD,257652287); assert.equal(all.ov,100); assert.equal(all.contract.IQD,257652287);
  const m=x(100,100,100,5000000); assert.equal(m.gross.IQD,257652287); assert.equal(m.less.IQD,25000000);
});
test('an omission in the other currency takes the rest from the dinars at the rate of the contract', () => {
  const lines=L([[273152287,100],[4500000,100,1]]); const r=certSum({lines,om:D(0,2000),fx:1310}); assert.equal(r.gross.IQD,275032287); assert.equal(r.contract.IQD,275032287); assert.equal(r.gross.USD,0);
  assert.equal(certSum({lines:L([[273152287,0]]),om:D(0,2000),fx:1310}).gross.IQD,0); assert.equal(contractSum(lines,D(3e8),1310).contract.IQD,0);
});
test('materials in dollars on a dinar contract: allowed while work is open, cut at the end', () => {
  const early=certSum({lines:L([[277652287,10]]),mos:D(0,3000),fx:1310}); assert.equal(early.less.USD,0); assert.equal(early.gross.USD,3000);
  const end=certSum({lines:L([[277652287,100]]),mos:D(0,3000),fx:1310}); assert.equal(end.gross.USD,0); assert.equal(end.less.USD,3000);
});
test('random: gross is never below 0 and never above the contract; everything at 100 % gives the contract', () => {
  let seed=11; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<20000;i++){ const a=[...Array(4)].map(()=>D(rnd()<.2?0:rnd()*1e7,rnd()<.5?0:rnd()*5e3)); const hv=a.reduce((s,x)=>s+x.IQD+x.USD*1310,0); const om=D(rnd()*hv*.4,rnd()*hv*.4/1310);
    const mk=(f,mos)=>certSum({lines:a.map(x=>({a:x,pc:f()})),om,fx:1310,mos}); const all=p=>p.IQD+p.USD*1310;
    const r=mk(()=>rnd()<.3?100:rnd()*100,D(rnd()*1e6,rnd()*1e3)), z=mk(()=>0), f=mk(()=>100);
    assert.ok(r.gross.IQD>=0&&r.gross.USD>=0&&all(r.gross)<=all(r.contract)+14,'above the contract'); assert.equal(all(z.gross),0); assert.ok(Math.abs(all(f.gross)-all(f.contract))<20); assert.ok(Math.abs(all(f.contract)-(hv-all(om)))<20); }
});
test('check run: a contract of 13,497,394 to its end', () => {
  const base=[6000000,4000000,2500000,997394], ln=(p,vo)=>L(base.map((a,i)=>[a,p[i]]).concat(vo==null?[]:[[1500000,vo,1]])), om=D(2000000);
  const A=chain([{lines:ln([40,20,0,0])},{lines:ln([40,20,0,0],0)},{lines:ln([100,80,0,50],50)},{lines:ln([100,100,0,100],100),om},{lines:ln([100,100,100,100],100),om},{lines:ln([100,100,100,100],100),om}]);
  assert.equal(A[1].payable.IQD,0); assert.equal(A[5].payable.IQD,0); assert.equal(A[4].contract.IQD,12997394); assert.equal(A[4].gross.IQD,12997394);
  const paid=A.reduce((s,r)=>s+r.payable.IQD+r.tax.IQD,0), e=A[5]; assert.ok(Math.abs(paid-(12997394-e.retention.IQD-e.advRec.IQD-100000))<0.05);
});
test('old:true is the sum of 3.2.1: no limit, no tax given back', () => {
  const r=certSum({lines:L([[1e6,100]]),om:D(400000),ret:5,tax:3,old:true}); assert.equal(r.gross.IQD,1000000); assert.equal(r.netToDate.IQD,950000); assert.equal(r.ov.toFixed(1),'166.7');
  assert.equal(certSum({lines:L([[1e6,0]]),ret:5,tax:3,prevNet:D(5e5),taxBefore:D(15000),old:true}).payable.IQD,-500000);
});

const R=(amount,cur,fx,date)=>({amount,cur,fx,date:date||'2026-12-09'});
test('certPay: the cases of the design', () => {
  const st=(p,r,c)=>{ const o=certPay(p,r,c); return [o.st,o.left.IQD]; };
  assert.deepEqual(st(D(751201),[]),['open',751201]);
  assert.deepEqual(st(D(751201),[R(300000,'IQD',1310)]),['part',451201]);
  const two=certPay(D(751201),[R(344.43,'USD',1310,'2026-12-09'),R(300000,'IQD',1310,'2026-12-01')]); assert.equal(two.st,'paid'); assert.equal(two.day,'2026-12-09'); assert.deepEqual(two.got,D(300000,344.43));
  assert.deepEqual(st(D(751201),[R(200,'USD',1310)]),['part',489201]);
  const over=certPay(D(751201),[R(800000,'IQD',1310)]); assert.equal(over.st,'paid'); assert.deepEqual(over.over,D(48799)); assert.deepEqual(over.credit,D(48799));
  assert.deepEqual(st(D(1000000,500),[R(1655000,'IQD',1310)]),['paid',0]);
  assert.deepEqual(st(D(6454683.32),[R(6454683,'IQD',1310)]),['paid',0]); assert.deepEqual(st(D(8209010),[R(300000,'IQD',1310)]),['part',7909010]);
});
test('certPay: no rate settles nothing and is named; never today\'s rate', () => {
  const o=certPay(D(751201),[R(200,'USD',0)]); assert.equal(o.st,'part'); assert.equal(o.left.IQD,751201); assert.deepEqual(o.noRate,D(0,200)); assert.deepEqual(o.credit,D());
});
test('certPay: a negative certificate is a credit, exactly 0 is nothing to pay', () => {
  const o=certPay(D(-3019541.66),[]); assert.equal(o.st,'credit'); assert.deepEqual(o.credit,D(3019542)); assert.deepEqual(o.left,D());
  assert.equal(certPay(D(0,0),[]).st,'none'); assert.equal(certPay({},[]).st,'none'); assert.equal(certPay(D(-0.2),[]).st,'none');
});
test('certPay: the smallest dinar note, for dollar certificates too', () => {
  for(const usd of [1234.56,500,48250.40]) for(const fx of [1310,1315]) assert.equal(certPay(D(0,usd),[R(Math.floor(usd*fx/250)*250,'IQD',fx)]).st,'paid',usd+' at '+fx);
  assert.equal(certPay(D(0,1234.56),[R(1617250,'IQD',1310)]).st,'paid'); assert.equal(certPay(D(0,1234.56),[R(1617000,'IQD',1310)]).st,'part');
  assert.equal(certPay(D(1000),[R(751,'IQD',1310)]).st,'paid'); assert.equal(certPay(D(1000),[R(750,'IQD',1310)]).left.IQD,250);
  assert.equal(certPay(D(0,100),[R(99.98,'USD',1310)]).left.USD,0.02);
});
test('certPay: the slot names are not the currencies', () => {
  const o=certPay(D(1000),[R(760,'IQD',1.07)],['USD','EUR']); assert.equal(o.st,'part'); assert.equal(o.left.IQD,240);
  assert.equal(certPay(D(1000.4),[R(1000,'IQD',1.07)],['USD','EUR']).left.IQD,0.4);
  assert.equal(certPay(D(1000,0),[R(934.58,'USD',1.07)],['USD','EUR']).st,'paid');
});

const V=(o)=>Object.assign({id:'v',no:1,title:'Extra work',kind:'add',amount:4500000,cur:'IQD',status:'pending'},o);
test('voRev: stored, else 2 when opened again after an answer, else 1', () => {
  assert.equal(voRev(V()),1); assert.equal(voRev(V({rev:3})),3); assert.equal(voRev(V({clientAt:5})),2); assert.equal(voRev(V({clientAt:5,status:'approved'})),1);
});
test('voNow: the present version if approved, else the last approved one, else nothing', () => {
  assert.equal(voNow(V({status:'approved'})).amount,4500000); assert.equal(voNow(V()),null); assert.equal(voNow(V({status:'rejected'})),null);
  const ok={rev:1,title:'Extra work',kind:'add',amount:4500000,cur:'IQD'};
  const w=voNow(V({rev:2,amount:45000000,title:'Bigger',ok})); assert.deepEqual([w.rev,w.amount,w.title,w.id,w.no],[1,4500000,'Extra work','v',1]);
  assert.equal(voNow(V({rev:2,amount:45000000,status:'rejected',ok})).amount,4500000);
  assert.equal(voNow(V({status:'approved',amount:45000000,ok})).amount,4500000,'an old phone changed it and left it approved');
  assert.equal(voNow(V({rev:1,ok})),null,'approval taken back by hand'); assert.equal(voNow(V({rev:2,status:'approved',amount:6,ok:Object.assign({},ok,{rev:2,amount:6})})).rev,2);
});
test('voAsk: title, type, amount or currency after an approval, a refusal or an answer', () => {
  const a=V({status:'approved'}), d=o=>Object.assign({title:'Extra work',kind:'add',amount:4500000,cur:'IQD'},o);
  assert.equal(voAsk(a,d({}),false),false); assert.equal(voAsk(a,d({ref:'x',date:'2026-01-01'}),false),false);
  for(const o of [{title:'Other'},{kind:'omit'},{amount:1},{cur:'USD'}]){ assert.equal(voAsk(a,d(o),false),true); assert.equal(voAsk(V({status:'rejected'}),d(o)),true); assert.equal(voAsk(V({clientAt:1}),d(o)),true); assert.equal(voAsk(V(),d(o),true),true); assert.equal(voAsk(V(),d(o),false),false); }
});
test('ansFits: the answer belongs to the version he saw, with the same money', () => {
  assert.equal(ansFits({decision:'approved'},V()),true); assert.equal(ansFits({decision:'approved'},V({rev:2})),false); assert.equal(ansFits({decision:'approved'},V({clientAt:4})),false);
  const a={rev:2,amount:6000000,cur:'IQD',kind:'add'}; assert.equal(ansFits(a,V({rev:2,amount:6000000})),true); assert.equal(ansFits(a,V({clientAt:4,amount:6000000})),true);
  assert.equal(ansFits(a,V({rev:2,amount:7000000})),false); assert.equal(ansFits(a,V({rev:2,amount:6000000,kind:'omit'})),false); assert.equal(ansFits(a,V({rev:2,amount:6000000,cur:'USD'})),false); assert.equal(ansFits({rev:2},V({rev:2})),false);
  assert.equal(ansFits(null,V()),false);
});

test('the % of a draft follows its work: swap, two works in one line, a part of a line, unpriced, deleted', () => {
  const was={a:'T|Tile|m2',b:'T|Tile|m2',c:'T|Skirting|mL'}, row=(id,key,amt)=>({id,key,amt});
  assert.equal(pctMove(was,[row('a','T|Tile|m2',5),row('b','T|Tile|m2',5),row('c','T|Skirting|mL',1)],{'T|Tile|m2':30}),null);
  assert.deepEqual(pctMove(was,[row('a','T|Marble|m2',5),row('b','T|Marble|m2',7),row('c','T|Skirting|mL',1)],{'T|Tile|m2':33.33,'T|Skirting|mL':15}),{'T|Marble|m2':33.33,'T|Skirting|mL':15});
  assert.deepEqual(pctMove(was,[row('a','T|One|m2',6e6),row('c','T|One|m2',4e6)],{'T|Tile|m2':30}),{'T|One|m2':18});                    // the example of the design
  assert.deepEqual(pctMove(was,[row('a','T|Tile|m2',6e6),row('b','T|Marble|m2',4e6)],{'T|Tile|m2':30}),{'T|Tile|m2':30,'T|Marble|m2':30}); // only one room swapped
  assert.deepEqual(pctMove(was,[row('a','T|Tile|m2',1),row('b','T|Tile|m2',1),row('c','T|Tile|m2',2)],{'T|Tile|m2':30}),{'T|Tile|m2':15});  // work at 0 % joins a certified line
  assert.deepEqual(pctMove(was,[row('a','T|One|m2',0),row('c','T|One|m2',0)],{'T|Tile|m2':30,'T|Skirting|mL':10}),{'T|One|m2':20});
  assert.equal(pctMove(was,[row('c','T|Skirting|mL',1)],{'T|Tile|m2':30}),null);                                                        // deleted: the % stays in the record
  assert.equal(pctMove(was,[row('a','T|Marble|m2',5),row('b','T|Marble|m2',5)],{'T|Skirting|mL':10}),null);                              // nothing certified moved
  assert.deepEqual(pctMove(was,[row('a','T|Marble|m2',5),row('b','T|Marble|m2',5),row('new','T|Marble|m2',90)],{'T|Tile|m2':30}),{'T|Marble|m2':30}); // a new entry beside it takes the % of its line, as always
});
