const test = require('node:test');
const assert = require('node:assert');
const {voRev,voSt,voNow,voEdit,voWas,ansFits} = require('../cert_core.js');
const V=o=>Object.assign({id:'v',no:1,title:'Extra work',kind:'add',amount:4500000,cur:'IQD',status:'pending'},o), D=o=>Object.assign({title:'Extra work',kind:'add',amount:4500000,cur:'IQD',status:'pending'},o);
const put=(v,d,o)=>Object.assign({},v,voEdit(v,d,o)), YES={decision:'approved',name:'Karwan',at:7,note:'ok'}, NO=Object.assign({},YES,{decision:'rejected'});
test('voEdit: a new variation starts with version 1; approved at once = approved by hand', () => {
  assert.deepEqual(voEdit(null,D()),Object.assign(D(),{rev:1})); assert.deepEqual(voEdit(null,D({status:'approved'}),{by:'u',at:3}).ok,{rev:1,title:'Extra work',kind:'add',amount:4500000,cur:'IQD',by:'u',at:3});
});
test('voEdit: approved by an older version, changed: version 2, the approved one counts, his answer in hist', () => {
  const v=put(V({status:'approved',clientAt:7,clientBy:'Karwan'}),D({amount:45000000}),{ans:YES,sent:true}); assert.deepEqual([v.rev,v.status,v.clientAt,v.ok.amount,v.ok.client,v.ok.at],[2,'pending',null,4500000,1,7]); assert.equal(voNow(v).amount,4500000);
  assert.deepEqual(v.hist,[{rev:1,title:'Extra work',kind:'add',amount:4500000,cur:'IQD',status:'approved',by:'Karwan',at:7,note:'ok',client:1}]); assert.equal(voWas(v).rev,1);
  const w=put(v,D({amount:5200000}),{sent:true}); assert.deepEqual([w.rev,w.hist.length,voNow(w).amount,voWas(w).amount],[3,1,4500000,4500000]);   // he could read version 2: a late answer to it must not fit
  assert.equal(ansFits({rev:2,amount:45000000,cur:'IQD',kind:'add'},w),false);
  const r=put(w,D({amount:5200000,status:'rejected'})); assert.deepEqual([r.rev,voNow(r).amount],[3,4500000]);
  const a=put(w,D({amount:5200000,status:'approved'}),{by:'Karwan',at:9}); assert.deepEqual([a.rev,a.ok.rev,voNow(a).amount],[3,3,5200000]);
});
test('voEdit: taken back by hand it counts no more, also after a later change', () => {
  const a=put(V(),D({status:'approved'}),{by:'u',at:1}), b=put(a,D()); assert.equal(voNow(b),null); assert.equal(voNow(put(b,D({amount:9}),{sent:true})),null); assert.equal(b.rev,1);
  const old=put(V({status:'approved',clientAt:7}),D()); assert.deepEqual([old.rev,voNow(old)],[1,null]);
});
test('voEdit: only the reference changes: same version, same approval', () => {
  const a=put(V({status:'approved',clientAt:7,clientBy:'K'}),D({status:'approved',ref:'x'}),{by:'u',at:9,sent:true}); assert.deepEqual([a.rev,a.ok.by,a.ok.at,a.clientAt,a.hist],[1,'K',7,7,undefined]);
});
test('voEdit: not sent to a client and never answered: the version stays', () => { assert.equal(put(V(),D({amount:9})).rev,1); assert.equal(put(V(),D({amount:9}),{sent:true}).rev,2); assert.equal(put(V(),D({amount:9}),{sent:true}).hist,undefined); });
test('voEdit: a refusal, corrected or asked again', () => {
  const c=put(V({status:'rejected',clientAt:7,clientBy:'K'}),D({amount:9}),{sent:true}); assert.deepEqual([c.rev,c.status,c.hist[0].status,c.hist[0].client,c.ok],[2,'pending','rejected',1,null]);
  const g=put(V(),D(),{ans:NO,again:true}); assert.deepEqual([g.rev,g.hist[0].status,g.hist[0].amount],[2,'rejected',4500000]); assert.equal(ansFits(NO,g),false);
});
test('voEdit: approved on paper and changed in one step', () => { const v=put(V({status:'approved'}),D({amount:9,status:'approved'}),{by:'u',at:2}); assert.deepEqual([v.rev,v.ok.rev,voNow(v).amount,v.hist[0].client],[2,2,9,undefined]); });
test('a phone with 3.2.1 changed an approved one: read as a new version that waits', () => {
  const ok={rev:1,title:'Extra work',kind:'add',amount:4500000,cur:'IQD',by:'K',at:7,client:1}, v=V({rev:1,status:'approved',amount:45000000,ok}); assert.deepEqual([voSt(v),voRev(v),voNow(v).amount,voWas(v).status],['pending',2,4500000,'approved']);
  const w=put(v,D({amount:45000000,status:'approved'}),{by:'K',at:8}); assert.deepEqual([w.rev,w.ok.rev,voNow(w).amount,voSt(w)],[2,2,45000000,'approved']);
  assert.equal(voSt(V({status:'approved'})),'approved'); assert.equal(voWas(V()),null);
});
