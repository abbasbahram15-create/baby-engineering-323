// OF-6: the one list of all money, the guard against a forgotten field, and what a change of the currencies does to each record.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const {MONEY,PLAIN,moneyUnknown,moneyPatch,moneyFx,moneyDrops,moneyBlock,slotsNow} = require('../money_core.js');
const {voNow,ansFits} = require('../cert_core.js');
const BOQ = path.resolve(__dirname,'..'), STATES = path.resolve(BOQ,'../guide/state');
const J=(from,to,map,fx,main,base)=>({id:'j1',from,to,map,fx,main,base:base||'IQD'});
// dinars go, euros come: dinars become dollars
const UE=J(['IQD','USD'],['USD','EUR'],{IQD:{to:'USD',r:1/1315}},1.16,'USD');
// dollars go: they become euros at 0.86; dinars stay
const IE=J(['IQD','USD'],['IQD','EUR'],{USD:{to:'EUR',r:0.86}},1525,'IQD');
// dollars stay but move from the second to the first slot, and back
const UE2=J(['IQD','USD'],['USD','EUR'],{IQD:{to:'EUR',r:1/1500}},1.0714,'USD'), IU=J(['USD','EUR'],['IQD','USD'],{EUR:{to:'USD',r:1.16}},1315,'IQD');
const put=(col,d,job)=>Object.assign({},d,moneyPatch(col,d,job));

test('every collection the source names is in one of the two lists', () => {
  const names=new Set(); for(const f of fs.readdirSync(BOQ).filter(x=>/\.js$/.test(x))){ const t=fs.readFileSync(path.join(BOQ,f),'utf8');
    for(const m of t.matchAll(/\b(?:pcol|pdoc|getAll|gAll)\("([A-Za-z]+)"/g)) names.add(m[1]);
    for(const m of t.matchAll(/const SUBCOLS=\[([^\]]*)\]|SUBCOLS\.push\(([^)]*)\)|\[([^\]]*)\]\.forEach\([a-z]+=>\{[^}]*?SUBCOLS/g)) for(const w of (m[1]||m[2]||m[3]).matchAll(/"([A-Za-z]+)"/g)) names.add(w[1]); }
  assert.ok(names.size>=30,'found '+names.size); assert.deepEqual([...names].filter(n=>!MONEY[n]&&!PLAIN[n]),[]);
  ['invoices','supPays','pchecks','contract'].forEach(c=>assert.ok(MONEY[c],c));
});
test('no number and no currency of the saved demo projects is unknown', () => {
  const bad={}; let n=0; for(const f of fs.readdirSync(STATES).filter(x=>/^s\d.*\.json$/.test(x))){ const db=JSON.parse(JSON.parse(fs.readFileSync(path.join(STATES,f),'utf8')).__db);
    for(const k in db){ const m=/^(?:t\/[^/]+\/x\/meta|u\/[^/]+\/p\/[^/]+)(?:\/([A-Za-z]+)\/[^/]+)?$/.exec(k); if(!m) continue; n++; moneyUnknown(m[1]||'_project',db[k],true).forEach(p=>bad[(m[1]||'_project')+'.'+p]=1); } }
  assert.ok(n>1000); assert.deepEqual(Object.keys(bad),[]);
});
test('the guard finds a new field, a new currency, a new pot and a new collection', () => {
  assert.deepEqual(moneyUnknown('expenses',{amount:1,cur:'IQD',fx:1,deposit:500}),['deposit']); assert.deepEqual(moneyUnknown('tasks',{name:'x',costCur:'USD'}),['costCur']);
  assert.deepEqual(moneyUnknown('certs',{extra:{IQD:0,USD:5}}),['extra.IQD','extra.USD']); assert.deepEqual(moneyUnknown('fines',{a:'x'}),['*']);
  // a counter without a money name stops the tests, not a person
  assert.deepEqual(moneyUnknown('tasks',{crewCount:4}),[]); assert.deepEqual(moneyUnknown('tasks',{crewCount:4},true),['crewCount']);
  assert.deepEqual(moneyUnknown('variations',{amount:1,cur:'IQD',ok:{amount:1,cur:'IQD',rev:1,at:5,client:1},hist:[{amount:3,cur:'USD',rev:1}]},true),[]);
});
test('amounts and prices: 1,200,000 IQD = $912.55, a price keeps 4 decimals', () => {
  assert.deepEqual(moneyPatch('supPays',{amount:1200000,cur:'IQD',forCur:'IQD',supplier:'A',fx:1315},UE),{amount:912.55,fx:null});   // slot 1 is now the dollar: the name of the slot stays
  assert.deepEqual(put('supPays',{amount:1200000,cur:'IQD',fx:null},UE).amount,912.55); assert.equal(put('invoices',{amount:900000,cur:'IQD'},UE).amount,684.41);
  const q=put('pchecks',{quotes:[{supplier:'A',price:6500,cur:'IQD'},{supplier:'B',price:5,cur:'USD'},{supplier:'C',price:null,cur:'IQD'}]},UE).quotes;
  assert.deepEqual(q,[{supplier:'A',price:4.943,cur:'IQD'},{supplier:'B',price:5,cur:'IQD'},{supplier:'C',price:null,cur:'IQD'}]);
  assert.equal(put('lineItems',{unitCost:1900,total:19000,cur:'IQD',labourRate:500,labCur:''},UE).unitCost,1.4449); assert.equal(put('lineItems',{unitCost:1900,cur:'IQD',labourRate:500,labCur:''},UE).labourRate,0.3802);
  assert.deepEqual(moneyPatch('lineItems',{unitCost:2,total:20,cur:'USD'},J(['IQD','USD'],['IQD','TRY'],{USD:{to:'IQD',r:1315}},33,'IQD')),{unitCost:2630,total:26300,cur:'IQD'});
});
test('an invoice without an amount stays without one, but follows its currency', () => {
  assert.equal(moneyPatch('invoices',{amount:null,cur:'IQD',no:'7'},UE),null); assert.deepEqual(moneyPatch('invoices',{amount:null,cur:'USD'},UE),{cur:'IQD'}); assert.deepEqual(moneyPatch('invoices',{amount:'',cur:'USD'},UE),{cur:'IQD'});
});
test('a record in which nothing changes is not written', () => {
  assert.equal(moneyPatch('expenses',{amount:5000,cur:'IQD',fx:null},IE),null); assert.equal(moneyPatch('certs',{status:'issued',no:1,cur:'IQD',netToDate:100,netP:{IQD:100,USD:0},payP:{IQD:100,USD:0},mos:0,mosCur:'USD',penalties:0,penCur:'IQD',due:100,payable:100,toDate:100},IE),null);
  assert.equal(moneyPatch('tasks',{name:'x'},UE),null);
});
test('a payment without a currency counts in the old main currency', () => {
  assert.deepEqual(moneyPatch('receipts',{amount:1315000},UE),{amount:1000}); assert.deepEqual(moneyPatch('receipts',{amount:10},Object.assign({},IE,{base:'USD'})),{amount:8.6,cur:'USD'});
});
test('the rate stored with a payment follows the pair and is never rounded (K19)', () => {
  assert.equal(moneyFx(1310,UE),null); assert.ok(Math.abs(moneyFx(1310,IE)-1310/0.86)<1e-9); assert.notEqual(moneyFx(1310,IE),1523.26); assert.equal(moneyFx(0,IE),null);
  // dinars become euros at 1/1500 and dollars become the first currency: $1,000 at 1,400 settles 933.33 euros before and after
  assert.ok(Math.abs(1000/moneyFx(1400,UE2)-1400000/1500)<1e-6); assert.ok(Math.abs(moneyFx(1400,UE2)-1.0714285714)<1e-9);
  assert.equal(moneyPatch('receipts',{amount:10,cur:'USD',fx:1310},IE).fx,1310/0.86);
});
test('issued certificates: never valued again, the slot follows a currency that stays (K10)', () => {
  const c={status:'issued',no:1,cur:'USD',netToDate:900,toDate:1000,due:900,payable:900,mos:0,mosCur:'USD',penalties:10,penCur:'USD',netP:{IQD:0,USD:900},payP:{IQD:0,USD:900},ct:1,sum:{work:{IQD:0,USD:1000},less:{IQD:0,USD:0},contract:{IQD:0,USD:5000}},vos:[{id:'v',no:1,amount:70,cur:'USD',pvP:{IQD:0,USD:70},pc:50}]};
  const d=put('certs',c,UE2); assert.deepEqual([d.cur,d.netToDate,d.payP,d.sum.work,d.sum.contract,d.sum.less],['IQD',900,{IQD:900,USD:0},{IQD:1000,USD:0},{IQD:5000,USD:0},{IQD:0,USD:0}]); assert.deepEqual([d.vos[0].cur,d.vos[0].amount,d.vos[0].pvP,d.penCur,d.penalties],['IQD',70,{IQD:70,USD:0},'IQD',10]);
  const con={id:'c1',curs:['IQD','USD'],currency:'USD',fx:1310,lines:[{id:'l',q:3,amtP:{IQD:0,USD:5000},rateP:{IQD:0,USD:1666.6667}}],old:{x:{gross:{IQD:0,USD:7},retention:{IQD:0,USD:1},ov:20}},factor:1.17,terms:{retentionPct:10}};
  const e=put('contract',con,UE2); assert.deepEqual([e.curs,e.currency,e.lines[0].amtP,e.lines[0].rateP,e.old.x.gross,e.factor],[['USD','EUR'],'IQD',{IQD:5000,USD:0},{IQD:1666.6667,USD:0},{IQD:7,USD:0},1.17]); assert.ok(Math.abs(e.fx-moneyFx(1310,UE2))<1e-12);
  assert.equal(moneyPatch('contract',Object.assign({},con,{curs:['TRY','EUR']}),UE2),null,'a contract of another pair is left alone');
  // and there and back again is the same paper
  assert.deepEqual(put('certs',d,IU),c);
});
test('a draft certificate is converted', () => {
  const d=put('certs',{status:'draft',mos:1315000,mosCur:'IQD',penalties:0,penCur:'IQD',retentionPct:10},UE); assert.deepEqual([d.mos,d.mosCur,d.retentionPct],[1000,'IQD',10]);
});
test('a variation: its approved version goes with it, earlier versions keep their own currencies', () => {
  const v={no:1,amount:1315000,cur:'IQD',rev:2,status:'pending',ok:{rev:1,amount:657500,cur:'IQD',at:1},hist:[{rev:1,amount:657500,cur:'IQD',status:'approved'}]}, d=put('variations',v,UE);
  assert.deepEqual([d.amount,d.ok.amount,d.ok.at],[1000,500,1]); assert.deepEqual(d.hist,[{rev:1,amount:657500,cur:'IQD',status:'approved',curs:['IQD','USD']}]);
  assert.deepEqual(put('variations',d,IU).hist[0].curs,['IQD','USD'],'the first pair is kept');
  assert.equal(slotsNow(d.hist[0],['USD','EUR']).curs.join(),'IQD,USD'); assert.deepEqual(slotsNow({amount:5,cur:'USD',curs:['IQD','USD']},['USD','EUR']),{amount:5,cur:'IQD'}); assert.deepEqual(slotsNow({amount:5,cur:'USD'},['USD','EUR']),{amount:5,cur:'USD'});
  assert.equal(ansFits({rev:2,amount:1000,cur:'IQD',kind:'add',curs:['IQD','USD']},Object.assign({kind:'add'},d)),false,'an answer in a currency that is gone does not fit');
});
test('the project record: prices, wages, totals in one patch', () => {
  const p={name:'P',curs:['IQD','USD'],fx:1315,currency:'IQD',fuelPrice:900,fuelCur:'IQD',matPrices:{a:6500,b:3},matPricesCur:{a:'IQD',b:'USD'},wages:{m:50000},wagesCur:{},grandPair:{IQD:273152287.24,USD:100},grandTotal:273283787.24,directTotal:1315000,sum:{contract:{IQD:1315000,USD:1},unpaid:{n:2,p:{IQD:131500,USD:0}},prog:40},contPct:5}, d=put('_project',p,UE);
  assert.deepEqual([d.fuelPrice,d.matPrices,d.matPricesCur,d.wages],[0.6844,{a:4.943,b:3},{a:'IQD',b:'IQD'},{m:38.0228}]); assert.deepEqual([d.curs,d.fx,d.currency,d.baseCur,d.contPct],[['USD','EUR'],1.16,'IQD','IQD',5]);
  assert.ok(Math.abs(d.grandPair.IQD-207820.37)<0.02&&d.grandPair.USD===0,JSON.stringify(d.grandPair)); assert.deepEqual([d.sum.contract,d.sum.unpaid,d.sum.prog,d.directTotal],[{IQD:1001,USD:0},{n:2,p:{IQD:100,USD:0}},40,1000]);
  // another main currency than the one the old one became: through the new rate
  assert.equal(put('_project',{curs:['IQD','USD'],currency:'IQD',grandTotal:1315000},J(['IQD','USD'],['USD','EUR'],{IQD:{to:'USD',r:1/1315}},1.25,'EUR')).grandTotal,800);
});
test('what a change converts is counted from the same list', () => {
  const L=[{amount:5,cur:'IQD'},{amount:0,cur:'IQD'},{amount:5,cur:'USD'},{amount:null,cur:'IQD'},{amount:3}]; assert.equal(moneyDrops('supPays',L,['IQD','USD'],['USD','EUR'],'IQD'),2); assert.equal(moneyDrops('supPays',L,['IQD','USD'],['IQD','EUR'],'IQD'),1);
  assert.equal(moneyDrops('_project',[{fuelPrice:900,fuelCur:'IQD',matPrices:{a:1,b:2,c:0},matPricesCur:{a:'IQD',b:'USD'}}],['IQD','USD'],['USD','EUR'],'IQD'),2); assert.equal(moneyDrops('certs',[{status:'issued',payP:{IQD:9,USD:0}}],['IQD','USD'],['USD','EUR'],'IQD'),0);
});
const B=(D,to)=>moneyBlock(D,['IQD','USD'],to||['USD','EUR'],'IQD',voNow,ansFits), V=o=>Object.assign({id:'v1',no:2,kind:'add',amount:4500000,cur:'IQD',status:'pending'},o), C={id:'c',no:1,status:'issued',payP:{IQD:6454683,USD:0},netP:{IQD:6454683,USD:0},cur:'IQD'};
test('an issued certificate keeps its currency; the other one may go', () => {
  assert.deepEqual(B({certs:[C]}),{ipc:1,cur:'IQD'}); assert.equal(B({certs:[C]},['IQD','EUR']),null); assert.equal(B({certs:[Object.assign({},C,{status:'draft'})]}),null); assert.equal(B({certs:[C]},['IQD','USD']),null);
  // nothing to pay, but its contract holds dinars
  const D=Object.assign({},C,{ct:1,payP:{IQD:0,USD:5},netP:{IQD:0,USD:5},cur:'USD'}), con=[{id:'c1',key:'k',certNo:1,src:'cert',parts:2,curs:['IQD','USD'],lines:[]},{id:'c1_k_1',key:'k',lines:[{amtP:{IQD:7000,USD:0}}]}];
  assert.equal(B({certs:[D]}),null); assert.deepEqual(B({certs:[D],contract:con}),{ipc:1,cur:'IQD'}); assert.equal(B({certs:[Object.assign({},D,{ct:null})],contract:con}),null,'a contract that belongs to no certificate stands in nobody\'s way');
  // an older project without a stored contract: its bill is the contract
  assert.deepEqual(B({certs:[D],lineItems:[{total:5,cur:'USD'},{total:9000,cur:'IQD'}]}),{ipc:1,cur:'IQD'}); assert.equal(B({certs:[D],lineItems:[{total:5,cur:'USD'}]}),null); assert.equal(B({certs:[],lineItems:[{total:9000,cur:'IQD'}]}),null);
  assert.deepEqual(B({certs:[Object.assign({},C,{no:3}),Object.assign({},C,{no:2})]}),{ipc:2,cur:'IQD'});
});
test('a variation the client approved keeps its currency, also without a certificate; his refusal blocks nothing (K12)', () => {
  assert.deepEqual(B({variations:[V({status:'approved',clientAt:7})]}),{vo:2,client:true,cur:'IQD'}); assert.equal(B({variations:[V({status:'approved'})]}),null,'approved by hand'); assert.equal(B({variations:[V({status:'rejected',clientAt:7})]}),null);
  assert.deepEqual(B({variations:[V({rev:2,cur:'USD',ok:{rev:1,amount:5,cur:'IQD',client:1}})]}),{vo:2,client:true,cur:'IQD'}); assert.equal(B({variations:[V({rev:1,status:'approved',ok:{rev:1,amount:5,cur:'IQD',at:3}})]}),null);
  // his answer is there, but nobody has taken it over yet
  const a={type:'vo',ref:'v1',decision:'approved',rev:1,amount:4500000,cur:'IQD',kind:'add'}; assert.deepEqual(B({variations:[V()],answers:[a]}),{vo:2,client:true,cur:'IQD'}); assert.equal(B({variations:[V()],answers:[Object.assign({},a,{decision:'rejected'})]}),null); assert.equal(B({variations:[V({rev:2})],answers:[a]}),null);
  // with a certificate every variation that counts belongs to the contract
  const D=Object.assign({},C,{payP:{IQD:0,USD:5},netP:{IQD:0,USD:5},cur:'USD'}); assert.deepEqual(B({certs:[D],variations:[V({status:'approved'})]}),{vo:2,cur:'IQD'}); assert.equal(B({certs:[D],variations:[V()]}),null);
});
test('doing a stopped change twice gives the same records', () => {
  const L=[{amount:1200000,cur:'IQD',fx:1315},{amount:7,cur:'USD',fx:1310}]; assert.deepEqual(L.map(d=>put('supPays',d,UE2)),L.map(d=>put('supPays',JSON.parse(JSON.stringify(d)),UE2)));
});
// dollars go into the dinars that stay, at 1,310 today
const UI=J(['IQD','USD'],['IQD','EUR'],{USD:{to:'IQD',r:1310}},1525,'IQD');
test('money paid in the dropped currency for something in the one that stays keeps the rate of its own day', () => {
  const p=(col,d,acc,j)=>Object.assign({},d,moneyPatch(col,d,j||UI,acc));
  let x=p('receipts',{amount:575.29,cur:'USD',fx:1330,certId:'c'},'IQD'); assert.deepEqual([x.amount,x.cur,x.fx],[765136,'IQD',null]);
  assert.equal(p('supPays',{amount:100,cur:'USD',fx:1330,forCur:'IQD'},'IQD').amount,133000); assert.equal(p('subPays',{amount:100,cur:'USD',fx:1330},'IQD').amount,133000); assert.equal(p('advances',{amount:40,cur:'USD',fx:1300},'IQD').amount,52000);
  assert.equal(p('expenses',{amount:10,cur:'USD',fx:1400}).amount,14000); x=p('purchases',{price:2,total:20,cur:'USD',fx:1400}); assert.deepEqual([x.price,x.total],[2800,28000]);
  // no rate stored, or a debt in dollars and what was paid on it: the rate that is entered, so that both stay equal
  assert.equal(p('receipts',{amount:100,cur:'USD',fx:0},'IQD').amount,131000); assert.equal(p('supPays',{amount:100,cur:'USD',fx:1330,forCur:'USD'},'USD').amount,131000); assert.equal(p('purchases',{total:100,cur:'USD',fx:1290,pay:'later'},'USD').total,131000);
  // money in the currency that stays is not touched, and a real change to a new currency goes by the rate that is entered
  assert.equal(moneyPatch('supPays',{amount:133000,cur:'IQD',fx:null},UI,'USD'),null); assert.equal(p('receipts',{amount:100,cur:'USD',fx:1330},'IQD',IE).amount,86);
  // the other way round, and both old ones becoming the same new one: what the payment took off stays the same share of the debt
  assert.equal(p('supPays',{amount:133000,cur:'IQD',fx:1330},'USD',UE).amount,100); const TT=J(['IQD','USD'],['EUR','GBP'],{IQD:{to:'EUR',r:1/1500},USD:{to:'EUR',r:0.9}},1.17,'EUR'); assert.equal(p('supPays',{amount:100,cur:'USD',fx:1330},'IQD',TT).amount,88.67);
});
test('what was too small to pay before the change is still too small after it', () => {
  const M=require('../mreq_core.js'), {certStates}=require('../cert_core.js'), left=(debt,pay,acc,job)=>{ const a=job?put('purchases',debt,job):debt, b=job?Object.assign({},pay,moneyPatch('supPays',pay,job,acc)):pay, L=M.mrPayables([a],[]), s=M.mrSettleAll(L,[b],(job||UI)[job?'to':'from']), e=M.mrSupplierBalances(L,s.paid,'2026-12-20',[b],s.open,(job||UI)[job?'to':'from'])[0]; return [e.owed,e.credit]; };
  const D=(total,cur)=>({id:'1',sup:'A',total,price:1,cur,pay:'later',date:'2026-12-01'}), Y=(amount,cur,to)=>({sup:'A',amount,cur,fx:1330,forCur:to});
  for(const [d,y,to,job] of [[D(133500,'IQD'),Y(100.37,'USD','IQD'),'IQD',UI],[D(133400,'IQD'),Y(100.37,'USD','IQD'),'IQD',UI],[D(100.18,'USD'),Y(133000,'IQD','USD'),'USD',UE]]){ assert.deepEqual(left(d,y),[0,0]); assert.deepEqual(left(d,y,to,job),[0,0],JSON.stringify(y)); }
  assert.deepEqual(left(D(134000,'IQD'),Y(100.37,'USD','IQD'),'IQD',UI),[508,0],'what can be paid stays open');
  const r={certId:'c',amount:133000,cur:'IQD',fx:1330,date:'2026-12-01'}, c=[{id:'c',no:1,payP:{IQD:0,USD:100.18}}], n=[{id:'c',no:1,payP:{IQD:100.18,USD:0}}]; assert.equal(certStates(c,[r],UE.from).n,0); assert.equal(certStates(n,[Object.assign({},r,moneyPatch('receipts',r,UE,'USD'))],UE.to).n,0);
});
test('numbers that are no money: where a copy came from (Expand repeats), the days closed with a wage account',()=>{
  ['floors','units','rooms'].forEach(c=>assert.deepEqual(moneyUnknown(c,{name:'x',cp:['o1',1796281249000]},true),[],c)); assert.deepEqual(moneyUnknown('workers',{name:'x',closedWeeks:{'2026-11-28':5.5}},true),[]); });
