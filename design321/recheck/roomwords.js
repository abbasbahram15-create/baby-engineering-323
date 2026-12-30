// writes design321/roomwords.json from the reader's table (c-roles/rt.js), so the documents quote the words exactly
const fs=require('fs');
const src=fs.readFileSync(__dirname+'/../c-roles/rt.js','utf8');
const L=s=>({latin:s}), N=s=>({non:s});
const NEW=eval(src.slice(src.indexOf('const NEW=')+10, src.indexOf('];',src.indexOf('const NEW='))+1));
const nAr={bathroom:6,kitchen:1,stair:3,balcony:4,corridor:4,store:2,living:6,dining:2,office:3,bedroom:3};
const label={bathroom:'Bathroom / WC',kitchen:'Kitchen',stair:'Staircase',balcony:'Balcony',corridor:'Corridor / lobby',store:'Store / laundry',living:'Living room',dining:'Dining room',office:'Office',bedroom:'Bedroom'};
const clean=s=>s.replace('w\\.c','w.c').replace('hol\\b','hol').replace('hall\\b','hall').replace('din(?:ing|er|ner)','dining|diner|dinner').replace('work(?:room|space)?\\b','work|workroom|workspace');
const out=[];
for(const [k,a,b] of NEW){
  const non=b.non.split('|');
  out.push({key:k,label:label[k],latin:clean(a.latin).split('|'),arabic:non.slice(0,nAr[k]),kurdish:non.slice(nAr[k])});
}
fs.writeFileSync(__dirname+'/../roomwords.json',JSON.stringify(out,null,1));
for(const r of out) console.log(r.key.padEnd(9),'| latin',r.latin.length,'| ar',r.arabic.join('، '),'| ku',r.kurdish.join('، '));
