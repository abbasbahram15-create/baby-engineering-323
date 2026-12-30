// What the app writes by itself (sums, marks of a new version, where the published copies stand) is not work of the person:
// when the server refuses it, it is not listed under "Not saved". What a person chose or typed always is.
const test=require('node:test'), assert=require('node:assert'); const {oqQuiet}=require('../oq_core.js');
const T='t/abc/x/meta', U='u/u1/p/p1', q=(path,data,op)=>oqQuiet({path,op:op||'update',data});
test('marks the app sets when an older project is opened',()=>{ for(const p of [T,U]){ assert.ok(q(p,{progNote:322})); assert.ok(q(p,{siteV:322})); assert.ok(q(p,{concChk:322})); assert.ok(q(p,{siteChunks:3})); assert.ok(q(p,{shareChunks:2})); assert.ok(q(p,{sum:{cost:1},progressPct:20})); } assert.ok(q(T+'/certs/c1',{paidBy:'receipt'})); });
test('what a person did is listed',()=>{ for(const d of [{concMix:'site',concChk:322},{name:'Villa'},{siteKey:'k',siteChunks:0},{shareKey:null,shareChunks:null},{clientKey:null},{fx:1400,fxAt:1}]) assert.ok(!q(T,d),JSON.stringify(d));
  assert.ok(!q(T+'/certs/c1',{paidAt:1,paidBy:'receipt'})); assert.ok(!q(T+'/certs/c1',{paidAt:null})); assert.ok(!q(T+'/rooms/r1',{name:'Diwan'})); assert.ok(!q(T+'/receipts/r1',{paidBy:'receipt'})); assert.ok(!q(T,{progNote:322},'set')); });
