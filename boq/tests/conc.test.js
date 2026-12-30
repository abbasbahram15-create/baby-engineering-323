// SI-1: concrete is one volume. Ready-mix or mixed on site: the engineer's choice for what he asked for, the office's for the rest, one open line until the office has chosen.
const test=require('node:test'), assert=require('node:assert'); const R=require('../rules_core.js');
const k=()=>({bag:50,kg:400,sand:0.45,gravel:0.85}); const G='C30/37', RM='Ready-mix alternative C30/37', CEM='Cement (50 kg bag) for C30/37', OPEN='Concrete C30/37 · ready-mix or mixed on site?';
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' '+a+' is not '+b);
const inside=(rl,sub)=>rl===sub||sub==='p'||(sub==='u:1'&&/^r:/.test(rl));
const req=(o,job)=>Object.assign({type:'req',loc:'pg',status:'open',appr:'approved',createdAt:1,job:Object.assign({loc:'pg',trade:'Concrete'},job)},o);
test('the recipe: one line of ready-mix, or cement, sand and gravel, or one open line',()=>{
  assert.deepEqual(R.concLines('ready',G,28.84,k()),[[RM,'m3',28.84]]);
  const s=R.concLines('site',G,28.84,k()); assert.deepEqual(s.map(x=>x.slice(0,2)),[[CEM,'bag'],['Fine sand','m3'],['Coarse gravel 20 mm','m3']]); near(s[0][2],230.72); near(s[1][2],12.978); near(s[2][2],24.514);
  assert.deepEqual(R.concLines('site',G,2,k()).map(x=>+x[2].toFixed(4)),[16,0.9,1.7]);
  assert.deepEqual(R.concLines('',G,28.84,k()),[[OPEN,'m3',28.84]]); assert.equal(R.concOpen(OPEN),G); assert.equal(R.concOpen(R.concName('')),''); assert.equal(R.concOpen('Concrete'),null); assert.equal(R.concOpen(RM),null); });
test('a list with an open line is written in the chosen way, everything else stays',()=>{
  const L=[[OPEN,'m3',2],['Rebar Grade 60 (allowance)','kg',200]];
  assert.deepEqual(R.concFill(L,'ready',k),[[RM,'m3',2],L[1]]); assert.equal(R.concFill(L,'site',k).length,4); assert.deepEqual(R.concFill(L,'',k),L); });
test('what a stored name is: way and grade',()=>{
  assert.deepEqual(R.concOf(RM),{g:G,way:'ready'}); assert.deepEqual(R.concOf(CEM),{g:G,way:'site',bag:50}); assert.equal(R.concOf('Cement (50 kg bag)'),null); assert.equal(R.concOf('Fine sand'),null); assert.equal(R.concOf('Ready-mix concrete C30'),null); });
test('volume asked for: from the request itself, scaled when a quantity was changed later',()=>{
  const c=[{g:G,way:'ready',vol:28.84,q:28.84}];
  assert.deepEqual(R.concAsks([req({id:'1',grp:'a',mat:RM,k:RM+'|m3',qty:28.84},{conc:c}),req({id:'2',grp:'a',mat:'Rebar',k:'Rebar|kg',qty:9},{conc:c})],k).map(a=>[a.loc,a.trade,a.g,a.way,a.vol]),[['pg','Concrete',G,'ready',28.84]]);
  near(R.concAsks([req({id:'1',grp:'a',mat:RM,k:'x',qty:14.42,qty0:28.84},{conc:c})],k)[0].vol,14.42,'approver halved it');
  const s=[{g:G,way:'site',vol:2,q:16}], L=(st)=>[req({id:'1',grp:'b',mat:CEM,k:'x',qty:16,status:st},{conc:s}),req({id:'2',grp:'b',mat:'Fine sand',k:'y',qty:0.9},{conc:s})];
  near(R.concAsks(L('open'),k)[0].vol,2); near(R.concAsks(L('cancelled'),k)[0].vol,2,'his own cement, sand from the store: still 2 m³');
  assert.equal(R.concAsks([req({id:'1',grp:'a',mat:RM,k:'x',qty:28.84,appr:'rejected'},{conc:c})],k).length,0); assert.equal(R.concAsks([req({id:'1',grp:'a',mat:RM,k:'x',qty:28.84,status:'cancelled'},{conc:c})],k).length,0); });
test('requests made before 3.2.2: the bigger of the two, once, and no way known when both were asked for',()=>{
  const both=[req({id:'1',grp:'a',mat:RM,k:'x',qty:28.84}),req({id:'2',grp:'a',mat:CEM,k:'y',qty:231}),req({id:'3',grp:'a',mat:'Fine sand',k:'z',qty:12.98})];
  const a=R.concAsks(both,k); assert.equal(a.length,1); near(a[0].vol,28.875); assert.equal(a[0].way,'');
  both[1].status='cancelled'; assert.deepEqual(R.concAsks(both,k).map(x=>[x.way,x.vol]),[['ready',28.84]]);
  assert.deepEqual(R.concTwice([both[0],Object.assign({},both[1],{status:'open'})]),[G]); assert.deepEqual(R.concTwice([both[0]]),[]);
  assert.equal(R.concAsks([Object.assign(req({id:'9',mat:CEM,k:'y',qty:8}),{job:undefined})],k)[0].trade,'','a request from the Store screen has no trade'); });
test('one rule for all lists: asked volumes in their own way, the rest in the office way, never dropped',()=>{
  const rows=[{loc:'pg',trade:'Concrete',g:G,vol:28.84}], ask=[{loc:'pg',trade:'Concrete',g:G,way:'site',vol:2}];
  const one=R.concShare(rows,ask,inside)[0]; near(one.site,2); near(one.left,26.84); assert.equal(one.ready,0);
  const L=w=>R.concRowLines(one,w,k).map(x=>[x[0],+x[2].toFixed(3)]);
  assert.deepEqual(L(''),[[CEM,16],['Fine sand',0.9],['Coarse gravel 20 mm',1.7],[OPEN,26.84]]);
  assert.deepEqual(L('ready'),[[RM,26.84],[CEM,16],['Fine sand',0.9],['Coarse gravel 20 mm',1.7]]);
  assert.deepEqual(L('site'),[[CEM,230.72],['Fine sand',12.978],['Coarse gravel 20 mm',24.514]]);
  // more asked than needed: the estimate stays the need
  near(R.concShare(rows,[{loc:'pg',trade:'Concrete',g:G,way:'ready',vol:40}],inside)[0].ready,28.84);
  // the box is rounded to 0.01: no line of 0.00 is left behind
  const c=R.concShare([{loc:'pg',trade:'Concrete',g:G,vol:28.844}],[{loc:'pg',trade:'Concrete',g:G,way:'ready',vol:28.84}],inside)[0]; assert.equal(c.left,0); near(c.ready,28.844);
  // both ways asked in one old request: counted, but still open
  const b=R.concShare(rows,[{loc:'pg',trade:'Concrete',g:G,way:'',vol:28.875}],inside)[0]; near(b.left,0); near(b.both,28.84); assert.deepEqual(R.concRowLines(b,'',k),[[OPEN,'m3',28.84]]); });
test('a request for the apartment covers its rooms, another grade or trade is not touched',()=>{
  const rows=[{loc:'r:1',trade:'Concrete',g:G,vol:6},{loc:'r:2',trade:'Concrete',g:G,vol:2},{loc:'r:1',trade:'Concrete',g:'C20/25',vol:5},{loc:'r:1',trade:'Other',g:G,vol:5},{loc:'pg',trade:'Concrete',g:G,vol:5}];
  const s=R.concShare(rows,[{loc:'u:1',trade:'Concrete',g:G,way:'ready',vol:4},{loc:'r:2',trade:'Concrete',g:G,way:'site',vol:2}],inside);
  near(s[0].ready,4); near(s[0].left,2); near(s[1].site,2); near(s[1].ready,0); assert.deepEqual(s.slice(2).map(r=>r.left),[5,5,5]); });
test('the site copy: rows from a new copy, worked out of the names in an old one',()=>{
  const old={locs:{pg:{mats:[{trade:'Concrete',mat:CEM,unit:'bag',qty:230.72},{trade:'Concrete',mat:'Fine sand',unit:'m3',qty:12.978},{trade:'Concrete',mat:'Coarse gravel 20 mm',unit:'m3',qty:24.514},{trade:'Concrete',mat:RM,unit:'m3',qty:28.84},{trade:'Concrete',mat:'Rebar',unit:'kg',qty:2884},{trade:'Tiling',mat:'Fine sand',unit:'m3',qty:1}]}}};
  const o=R.concCopy(old,k); assert.deepEqual(o.rows,[{loc:'pg',trade:'Concrete',g:G,vol:28.84}]); assert.deepEqual(o.mats.pg.map(m=>m.trade+m.mat),['ConcreteRebar','TilingFine sand']); assert.equal(o.way,'');
  const a=R.concLines('site',G,28.84,o.k(G)), b=R.concLines('site',G,28.84,k()); a.forEach((x,i)=>near(x[2],b[i][2]));
  const neu={conc:{way:'site',bag:50,sand:0.45,gravel:0.85,kg:{[G]:350}},locs:{pg:{mats:[{trade:'Concrete',mat:CEM,unit:'bag',qty:9,c:1},{trade:'Concrete',mat:'Fine sand',unit:'m3',qty:2},{trade:'Concrete',mat:'Rebar',unit:'kg',qty:1}],conc:[{trade:'Concrete',grade:G,vol:3}]}}};
  const n=R.concCopy(neu,k); assert.equal(n.way,'site'); assert.equal(n.k(G).kg,350); assert.deepEqual(n.mats.pg.map(m=>m.mat),['Fine sand','Rebar'],'only the marked ones are the concrete'); assert.deepEqual(n.rows,[{loc:'pg',trade:'Concrete',g:G,vol:3}]); });
test('one look at an old project: only one way was ever used',()=>{
  const f=R.concFirst; assert.equal(f([{mat:RM}],[],[]),'ready'); assert.equal(f([],[{type:'out',mat:CEM}],[]),'site'); assert.equal(f([{mat:RM}],[],[{materials:[{mat:CEM,qty:3}]}]),''); assert.equal(f([],[],[]),'');
  assert.equal(f([],[],[{materials:[{mat:RM,qty:0},{mat:CEM,qty:5}]}]),'site','a line with nothing in it says nothing');
  assert.equal(f([],[req({id:'1',mat:CEM},{conc:[{}]})],[{conc:[],materials:[{mat:RM,qty:3}]}]),'','requests and reports of 3.2.2 are a choice for one job');
  assert.equal(f([{id:'p',mat:CEM,reqIds:['1']}],[req({id:'1',mat:CEM},{conc:[{}]}),{type:'in',pid:'p',mat:CEM},{type:'out',reqId:'1',mat:CEM}],[]),'','bought and handed out for such a request');
  assert.equal(f([],[req({id:'1',mat:RM,appr:'rejected'})],[]),''); });
test('a request sent before "Expand repeats" counts for every copy, in equal shares',()=>{ const row=(loc,vol)=>({loc,trade:'Concrete',g:G,vol}), eq=(a,b)=>a===b; const rows=[row('r:1',5),row('r:2',5),row('r:3',5),row('r:4',5)];
  const ask=(vol,locs)=>[{loc:'r:1',locs,trade:'Concrete',g:G,way:'ready',vol}], all=['r:1','r:2','r:3','r:4']; const left=(vol,locs)=>R.concShare(rows,ask(vol,locs),eq).map(r=>Math.round(r.left*100)/100);
  assert.deepEqual(left(20,all),[0,0,0,0]); assert.deepEqual(left(5,all),[3.75,3.75,3.75,3.75]); assert.deepEqual(left(5),[0,5,5,5],'sent afterwards: its own place'); assert.deepEqual(left(5,['r:1']),[0,5,5,5]);
  const m=[{type:'req',id:'q1',grp:'g',loc:'r:1',createdAt:77,mat:'Ready-mix alternative '+G,unit:'m3',qty:4,job:{trade:'Concrete',conc:[{g:G,way:'ready',vol:4,q:4}]}}]; assert.deepEqual(R.concAsks(m,k).map(a=>[a.loc,a.at,a.vol]),[['r:1',77,4]],'the time of the request goes with it'); });
