const wc=require('/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/walls_core.js');
const {wcKinds,wcTotals}=wc; const W=(id,a,b,t)=>({id,a,b,t:t||0.2});
const box=[W('s',[0,0],[6,0]),W('e',[6,0],[6,4]),W('n',[6,4],[0,4]),W('w',[0,4],[0,0])], rm=[{id:'R',pt:[3,2]}];
const tot=(ws,rooms)=>wcTotals(ws,wcKinds(ws,rooms||rm));
console.log('6x4 box',JSON.stringify(tot(box)));
console.log('U of three walls',JSON.stringify(tot([W('a',[0,4],[0,0]),W('b',[0,0],[6,0]),W('c',[6,0],[6,4])],[])));   // wait: 4+6+4; the design says 6+4+6
console.log('U 6+4+6',JSON.stringify(tot([W('a',[0,6],[0,0]),W('b',[0,0],[4,0]),W('c',[4,0],[4,6])],[])));
console.log('box, south wall runs on 4 m',JSON.stringify(tot([W('s',[0,0],[10,0]),W('e',[6,0],[6,4]),W('n',[6,4],[0,4]),W('w',[0,4],[0,0])])));
console.log('box + free-standing 4 m wall',JSON.stringify(tot(box.concat([W('g',[0,-1.4],[4,-1.4])]))));
console.log('box with one wall deleted',JSON.stringify(tot(box.slice(0,3))));
