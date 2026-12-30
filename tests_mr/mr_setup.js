// Shared set-up for the buying and receiving tests: a cost controller, grout in the bill and in store, three request lines
const {SITE,SP}=require('./mr_lib.js');
const TASK='ozyjvqy976hbq6f69', PLACE='u:o982g4hyzyqzajntu', PROJ='t/ezzc42c43qpg8iud29c7/x/meta';
const K='Tile grout (5 kg bag)|bag', MAT='Tile grout (5 kg bag)', FX=SP+'/boq/tests/fixtures/';
const A='oreqa000000000001', B='oreqb000000000001', C='oreqc000000000001';
const iso=d=>d.toISOString().slice(0,10); const today=iso(new Date()); const later=n=>iso(new Date(Date.now()+n*864e5));
function setup(db){ const now=Date.now();
  // a cost controller who already joined the team
  db['names/rawa.cost']={uid:'u_cost',createdAt:now};
  db['u/u_cost']={name:'Rawa Hassan',username:'rawa.cost',age:35,termsAcceptedAt:now,termsVersion:2,createdAt:now,lastSeenAt:now,lang:'en'};
  db['u/u_cost/p/ocostref0000000001']={kind:'teamref',key:'ezzc42c43qpg8iud29c7',name:'Ankawa Residence – Block A',joinedAt:now};
  db[PROJ+'/members/ocostmem000000001']={name:'Rawa Hassan',username:'rawa.cost',job:'costCtl',jobTitle:'',perms:['prices','priceCheck','boq','plan','certs','cash','payroll','docs','team'],parent:null,role:'costCtl',createdAt:now,by:'kawa.pm',uid:'u_cost',joinedAt:now,pv:30};
  db['u/u_cost/ph/ogroutph000000001']={key:'x_grout',name:MAT,unit:'bag',price:4800,cur:'IQD',date:'2026-11-25',src:'manual',by:'rawa.cost',createdAt:now-5e6};
  // the bill's price for grout, and an earlier purchase of 5 bags that is in the store
  db[PROJ].matPrices=Object.assign({},db[PROJ].matPrices,{[K]:4500}); db[PROJ].matPricesCur=Object.assign({},db[PROJ].matPricesCur,{[K]:'IQD'});
  db[PROJ+'/purchases/ogroutold00000001']={k:K,mat:MAT,unit:'bag',qty:5,price:4700,cur:'IQD',fx:1310,total:23500,supplier:'Old Grout Shop',date:'2026-11-20',note:'',by:'saman.buy',createdAt:now-9e6};
  db[SITE+'/s/ogroutin000000001']={type:'in',src:'purchase',pid:'ogroutold00000001',k:K,mat:MAT,unit:'bag',qty:5,date:'2026-11-20',by:'saman.buy',supplier:'Old Grout Shop',createdAt:now-9e6};
  // a purchase from before v30 that is not in the store yet: it must go in at once, as before
  db[PROJ+'/purchases/osandold000000001']={k:'Sand|m3',mat:'Sand',unit:'m3',qty:7,price:18000,cur:'IQD',fx:1310,total:126000,supplier:'Local quarry',date:'2026-11-29',note:'',by:'saman.buy',createdAt:now-8e6};
  // three approved request lines for grout: 10 today, 4 and 2 later
  const req=(id,qty,need,grp,t)=>{ db[SITE+'/s/'+id]={date:today,createdAt:now-t,uid:'u_eng',by:'hemn.site',role:'engineer',type:'req',k:K,mat:MAT,unit:'bag',qty,note:'',loc:PLACE,locName:'Typical floor › Type A',needBy:need,status:'open',grp,job:{loc:PLACE,trade:'Floor Tiling',taskId:TASK},appr:'approved',v:30}; };
  req(A,10,today,'gA',3e6); req(B,4,later(3),'gB',2e6); req(C,2,later(4),'gC',1e6);
}
// a purchase of 5 bags for line A on its way to the site; the engineer's phone in both copies
const PID='opurgrout00000001';
function withIncoming(db){ setup(db); const now=Date.now();
  db[PROJ+'/purchases/'+PID]={k:K,mat:MAT,unit:'bag',qty:5,price:5200,cur:'IQD',fx:1310,total:26000,supplier:'Erbil Tiles Co',date:today,note:'',by:'saman.buy',createdAt:now-6e5,v:30,pay:'later',due:'',reqIds:[A],inv:null,invTodo:true};
  db[SITE+'/in/'+PID]={pid:PID,k:K,mat:MAT,unit:'bag',qty:5,sup:'Erbil Tiles Co',date:today,by:'saman.buy',reqIds:[A],recvQty:0,createdAt:now-6e5};
  const c0=JSON.parse(db[SITE+'/c0'].s); c0.members.find(m=>m.username==='hemn.site').phone='+964 750 333 4444'; db[SITE+'/c0'].s=JSON.stringify(c0);
  db[PROJ+'/members/ogr2tumw3zbugs2t7'].phone='+964 750 333 4444'; }
// a team without a storekeeper
function noStorekeeper(db){ delete db[PROJ+'/members/ovkwhn3bnn59hjd6m']; delete db[SITE+'/b/u_sk'];
  const c0=JSON.parse(db[SITE+'/c0'].s); c0.members=c0.members.filter(m=>m.username!=='rebin.store'); db[SITE+'/c0'].s=JSON.stringify(c0); }
// money: two "pay later" purchases from one supplier typed two ways, one paid on the spot, one from before v30, a store invoice without its amount
const P1='opaylater0000001', P2='opaylater0000002', P3='opayspot00000003', P4='opaylegacy000004', I1='oinvbuyer0000001', I3='oinvbuyer0000003', I4='oinvstore0000004';
function withMoney(db){ setup(db); const now=Date.now();
  const pur=(id,o)=>{ db[PROJ+'/purchases/'+id]=Object.assign({k:'Cement (50 kg bag)|bag',mat:'Cement (50 kg bag)',unit:'bag',cur:'IQD',fx:1310,note:'',by:'saman.buy',createdAt:now-5e6},o); };
  pur(P1,{qty:10,price:100,total:1000,supplier:'Erbil Cement',date:'2026-12-01',v:30,pay:'later',due:'',reqIds:[],inv:I1,invTodo:false});
  pur(P2,{qty:5,price:100,total:500,supplier:' erbil  cement ',date:'2026-12-02',v:30,pay:'later',due:'2026-11-15',reqIds:[],inv:null,invTodo:true});
  pur(P3,{qty:2,price:100,total:200,supplier:'Kurdistan Paints',date:'2026-12-02',v:30,pay:'now',due:'',reqIds:[],inv:I3,invTodo:false});
  pur(P4,{qty:3,price:100,total:300,supplier:'Old Shop',date:'2026-12-02'});
  const inv=(id,o)=>{ db[PROJ+'/invoices/'+id]=Object.assign({pages:1,size:1000,at:now-4e6,checked:false,mat:'',k:'',inId:null},o); };
  inv(I1,{name:'2026-12-01 Erbil Cement — Cement.pdf',url:'https://assets.test/inv1',assetId:'a91',from:'buyer',by:'saman.buy',pid:P1,sup:'Erbil Cement',date:'2026-12-01'});
  inv(I3,{name:'2026-12-02 Kurdistan Paints — Cement.pdf',url:'https://assets.test/inv3',assetId:'a93',from:'buyer',by:'saman.buy',pid:P3,sup:'Kurdistan Paints',date:'2026-12-02'});
  inv(I4,{name:'2026-12-03 Delivery note.pdf',url:'https://assets.test/inv4',assetId:'a94',from:'store',by:'rebin.store',pid:null,sup:'Sulaimani Supply',date:'2026-12-03'}); }
// everything at once for the alerts: phones for everyone, an approval waiting, a late line, a ready line,
// price checks waiting and answered, something on its way without invoice and overdue, invoices to check
const D_='oreqd000000000001', E_='oreqe000000000001', F_='oreqf000000000001';
const PH={dara:'+964 750 111 2222',hemn:'+964 750 333 4444',saman:'+964 750 555 6666',rebin:'+964 750 777 8888',rawa:'+964 750 999 0000',shilan:'+964 751 222 3333',owner:'+964 770 000 1111'};
const digits=s=>s.replace(/\D/g,'');
function joinOffice(db,memberId,uid,username,name){ const now=Date.now(); db[PROJ+'/members/'+memberId].uid=uid; db[PROJ+'/members/'+memberId].joinedAt=now;
  db['names/'+username]={uid,createdAt:now}; db['u/'+uid]={name,username,age:40,termsAcceptedAt:now,termsVersion:2,createdAt:now,lastSeenAt:now,lang:'en'};
  db['u/'+uid+'/p/oref'+uid.replace(/\W/g,'')]={kind:'teamref',key:'ezzc42c43qpg8iud29c7',name:'Ankawa Residence – Block A',joinedAt:now}; }
function withAlerts(db){ withIncoming(db); const now=Date.now(), y=new Date(Date.now()-864e5).toISOString().slice(0,10);
  joinOffice(db,'o8cwtu8viu9nw53v7','u_dara','dara.eng','Dara Rasul');
  const M=id=>db[PROJ+'/members/'+id]; M('o8cwtu8viu9nw53v7').phone=PH.dara; M('oqgbixbke7etyzjdx').phone=PH.saman; M('ovkwhn3bnn59hjd6m').phone=PH.rebin; M('ocostmem000000001').phone=PH.rawa; M('ohu5ye5kn3d9kn8br').phone=PH.shilan;
  db[PROJ].ownerPhone=PH.owner; db[PROJ].ownerName='Kawa Ahmed'; db[PROJ+'/purchases/'+PID].due='2026-11-20';
  const c0=JSON.parse(db[SITE+'/c0'].s); c0.members.find(m=>m.username==='rebin.store').phone=PH.rebin;
  c0.contacts=[{id:'owner',name:'Kawa Ahmed',job:'pm',phone:PH.owner,can:{approve:true,buy:true,cash:true}},{id:'o8cwtu8viu9nw53v7',name:'Dara Rasul',job:'engMgr',phone:PH.dara,can:{approve:true,buy:true,cash:false}},
    {id:'oqgbixbke7etyzjdx',name:'Saman Jalal',job:'buyer',phone:PH.saman,can:{approve:false,buy:true,cash:false}},{id:'ohu5ye5kn3d9kn8br',name:'Shilan Omar',job:'accountant',phone:PH.shilan,can:{approve:false,buy:false,cash:true}},
    {id:'ocostmem000000001',name:'Rawa Hassan',job:'costCtl',phone:PH.rawa,can:{approve:false,buy:false,cash:true}}];
  db[SITE+'/c0'].s=JSON.stringify(c0);
  const req=(id,o)=>{ db[SITE+'/s/'+id]=Object.assign({date:today,createdAt:now-1e6,uid:'u_eng',by:'hemn.site',role:'engineer',type:'req',note:'',loc:PLACE,locName:'Typical floor › Type A',status:'open',job:{loc:PLACE,trade:'Floor Tiling',taskId:TASK},appr:'approved',v:30},o); };
  req(D_,{k:K,mat:MAT,unit:'bag',qty:3,needBy:later(5),grp:'gD',appr:'pending'});
  req(E_,{k:'White cement (40 kg bag)|bag',mat:'White cement (40 kg bag)',unit:'bag',qty:2,needBy:y,grp:'gE'});
  req(F_,{k:'Tile adhesive (25 kg bag)|bag',mat:'Tile adhesive (25 kg bag)',unit:'bag',qty:1,needBy:today,grp:'gF',readyAt:now-3e5,readyBy:'rebin.store'});
  db[SITE+'/s/orecvtoday0000001']={type:'in',src:'receipt',k:'Tile spacers 3 mm|bag',mat:'Tile spacers 3 mm',unit:'bag',qty:2,date:today,by:'rebin.store',uid:'u_sk',createdAt:now-2e5,supplier:'Ankawa Hardware'};
  db[PROJ+'/pchecks/ochkwait000000001']={k:K,mat:MAT,unit:'bag',qty:4,reqIds:[B],quotes:[{sup:'Erbil Tiles Co',price:5200,cur:'IQD'}],photo:null,note:'',status:'waiting',by:'saman.buy',at:now-5e5};
  db[PROJ+'/pchecks/ochkans0000000001']={k:K,mat:MAT,unit:'bag',qty:2,reqIds:[C],quotes:[{sup:'Zagros Supply',price:5600,cur:'IQD'}],photo:null,note:'',status:'high',ans:'Try Erbil Tiles',ansBy:'rawa.cost',ansAt:now-4e5,by:'saman.buy',at:now-6e5};
  db[PROJ+'/invoices/oinvent000000001']={name:'Delivery note 12.pdf',url:'https://assets.test/x1',from:'store',by:'rebin.store',at:now-3e5,pid:null,inId:null,sup:'Ankawa Hardware',date:today,pages:1,checked:false};
  db[PROJ+'/invoices/oinvchk000000001']={name:'Old grout invoice.pdf',url:'https://assets.test/x2',from:'buyer',by:'saman.buy',at:now-9e6,pid:'ogroutold00000001',inId:null,sup:'Old Grout Shop',date:'2026-11-20',pages:1,checked:false}; }
module.exports={withAlerts,joinOffice,PH,digits,D_,E_,F_,withMoney,P1,P2,P3,P4,I1,I3,I4,withIncoming,noStorekeeper,PID,setup,TASK,PLACE,PROJ,K,MAT,FX,A,B,C,today,later};
