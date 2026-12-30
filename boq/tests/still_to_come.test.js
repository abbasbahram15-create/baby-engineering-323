// "Still to receive" in the cash book: the contract less what the receipts settled, each payment in the other currency at its own stored rate
const test=require("node:test"), assert=require("node:assert"); const {stillToCome,certStates,certPay}=require("../cert_core.js");
const C=(id,no,I,U)=>({id,no,status:"issued",payP:{IQD:I,USD:U}}), R=(certId,cur,amount,fx,date)=>({id:certId+cur+amount,certId,cur,amount,fx,date:date||"2026-12-01"});
const run=(rev,certs,receipts,hand,held)=>stillToCome(rev,certs,certStates(certs.map(c=>hand===c.id?Object.assign({},c,{paidAt:1}):c),receipts).by,receipts,null,held);
test("only dinars: contract less receipts, as before",()=>assert.deepEqual(run({IQD:13497393,USD:0},[C("a",1,411699,0)],[{id:"v",cur:"IQD",amount:2024609},R("a","IQD",411699,0)]),{IQD:11061085,USD:0}));
test("a certificate in dinars and dollars paid with dinars alone takes off both",()=>{ // 9,249,131 at 1,320 = 1,362,817 + 5,974.48 $
  assert.deepEqual(run({IQD:2617771,USD:9499.54},[C("a",1,1362817,5974.48)],[R("a","IQD",9249131,1320)]),{IQD:1254954,USD:3525.06}); });
test("everything paid: nothing is still to come and no negative side",()=>assert.deepEqual(run({IQD:1362817,USD:5974.48},[C("a",1,1362817,5974.48)],[R("a","IQD",9249131,1320)]),{IQD:0,USD:0}));
test("a dollar advance on a dinar contract counts at its own rate",()=>assert.deepEqual(run({IQD:10000000,USD:0},[],[{id:"v",cur:"USD",amount:1000,fx:1310}]),{IQD:8690000,USD:0}));
test("an advance pays its own currency first",()=>assert.deepEqual(run({IQD:10000000,USD:5000},[],[{id:"v",cur:"USD",amount:1000,fx:1310}]),{IQD:10000000,USD:4000}));
test("no rate stored: nothing is converted, the side stays as it was counted before",()=>assert.deepEqual(run({IQD:10000000,USD:0},[],[{id:"v",cur:"USD",amount:1000}]),{IQD:10000000,USD:-1000}));
test("a certificate marked as paid by hand counts as paid in full",()=>assert.deepEqual(run({IQD:1000000,USD:200},[C("a",1,400000,50)],[],"a"),{IQD:600000,USD:150}));
test("more received than the contract stays visible",()=>assert.deepEqual(run({IQD:1000000,USD:0},[],[{id:"v",cur:"IQD",amount:1200000}]),{IQD:-200000,USD:0}));
test("what a worker pays back is not money from the client",()=>assert.deepEqual(run({IQD:1000000,USD:0},[],[{id:"w",workerId:"x",cur:"IQD",amount:50000}]),{IQD:1000000,USD:0}));
test("a certificate in the client's favour gives nothing back to the contract",()=>{ // 100 of work was taken back: it was never received
  assert.deepEqual(run({IQD:1000000,USD:0},[C("a",1,500000,0),C("b",2,-100000,0)],[R("a","IQD",500000,0)]),{IQD:500000,USD:0}); });
test("certPay names the receipts whose rate was used",()=>{ const k=certPay({IQD:1362817,USD:5974.48},[R("a","IQD",1000000,1315),R("a","IQD",8249131,1320,"2026-12-05")]);
  assert.deepEqual(k.used,["aIQD8249131"]); assert.deepEqual(certPay({IQD:100000,USD:0},[R("a","IQD",100000,1315)]).used,[]); });
test("tax and penalties that the client keeps never come: everything paid = nothing left",()=>{ // work 1,000,000 + 200 $, 3 % tax, 50,000 penalties
  assert.deepEqual(run({IQD:1000000,USD:200},[C("a",1,921500,194)],[R("a","IQD",921500,0),R("a","USD",194,0)],null,{IQD:78500,USD:6}),{IQD:0,USD:0});
  assert.deepEqual(run({IQD:2000000,USD:200},[C("a",1,921500,194)],[],null,{IQD:78500,USD:6}),{IQD:1921500,USD:194}); });
