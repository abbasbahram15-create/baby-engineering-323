// Read-only trial: the 3.2 offline queue wrapper (features13.js lines 9-44, unchanged)
// against a server that cannot be reached, with one edit waiting for a team project.
const fs=require('fs'), path=require('path');
const BOQ=process.argv[2];
const src=fs.readFileSync(path.join(BOQ,'features13.js'),'utf8').split('\n').slice(8,44).join('\n');
const store={}; const localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
const navigator={onLine:true}; const uid="u_owner";
function paintNet(){} function netFlushSoon(){} function goneOfflineStub(){}
const run=new Function('localStorage','navigator','uid','paintNet','netFlushSoon','crypto', src+'\n;function goneOffline(){}\n return {wrapQueue,getOQ:()=>OQ};');
const {wrapQueue,getOQ}=run(localStorage,navigator,uid,paintNet,netFlushSoon,globalThis.crypto);
const netFail=()=>Promise.reject(new Error("Failed to fetch"));
const raw={doc:p=>({get:netFail,set:netFail,update:netFail,delete:netFail}),collection:p=>({get:netFail,add:netFail,doc:id=>({get:netFail,set:netFail,update:netFail,delete:netFail})})};
const db=wrapQueue(raw);
// the list entry as makeTeam / joinTeam store it (features.js:575, features3.js:552)
const entry=()=>({id:"p1",kind:"teamref",key:"K",name:"Ankawa Residence – Block A",joinedAt:1});
// the body of loadProjects for a team project, features3.js:648, unchanged
async function loadOne(p){ try{ const m=await db.doc("t/"+p.key+"/x/meta").get(); if(m.exists){ const d=m.data(); Object.assign(p,{name:d.name,grandTotal:d.grandTotal,grandPair:d.grandPair,totalArea:d.totalArea,roomCount:d.roomCount,currency:d.currency,updatedAt:d.updatedAt,scope:d.scope,teamOwner:d.teamOwner,progressPct:d.progressPct,sum:d.sum,client:d.client,location:d.location}); p.readSucceeded=true; } else p.gone=true; }catch(e){ p.gone=true; p.caught=String(e.message); } return p; }
(async()=>{
  console.log("A. no edit waiting, server unreachable:"); console.log(JSON.stringify(await loadOne(entry())));
  // one typed change in the open team project while the signal is down: the room, then the totals on the project record (app.js:201, :208)
  await db.doc("t/K/x/meta/rooms/r1").update({name:"Diwan"});
  await db.doc("t/K/x/meta").update({updatedAt:1765000000000,grandPair:{IQD:273152287,USD:0},grandTotal:273152287,directTotal:232000000,totalArea:778.9,roomCount:42,floorCount:5,unitCount:8});
  console.log("queue now holds:",getOQ().map(o=>o.op+" "+o.path).join(" | "));
  console.log("B. the same read with that edit waiting:"); const p=await loadOne(entry()); console.log(JSON.stringify(p)); console.log("   name on the card would be:",JSON.stringify(p.name),"; gone:",p.gone,"; caught:",p.caught);
  const rooms=await db.collection("t/K/x/meta/rooms").get(); console.log("C. rooms the project would open with:",JSON.stringify(rooms.docs.map(d=>({id:d.id,data:d.data()}))));
  const root=await db.doc("t/K/x/meta").get(); console.log("D. project record it would open with: exists",root.exists,JSON.stringify(Object.keys(root.data())));
})();
