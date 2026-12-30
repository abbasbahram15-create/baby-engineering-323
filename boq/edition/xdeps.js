const m=require("./map.json");
const HIDE=new Set((process.argv[2]||"").split(","));
const keep=m.order.filter(f=>!HIDE.has(f));
// effective owner = last declaration among all files
const last={}; for(const f of m.order) for(const [n] of m.decl[f]) last[n]=f;
const fs=require('fs');
for(const f of keep){ const out=[];
  for(const o in m.deps[f]) if(HIDE.has(o)) for(const n in m.deps[f][o]) out.push(n+"@"+o.replace(/features/,'f').replace('.js','')+":"+m.deps[f][o][n].join("/"));
  // names declared in keep files whose last decl is in hidden file
  if(out.length) console.log("## "+f+" ("+out.length+"): "+out.join(" "));
}
const shadow=[]; for(const n in last) if(HIDE.has(last[n])) for(const f of keep) if(m.decl[f].some(x=>x[0]===n)) shadow.push(n+"("+f+"->"+last[n]+")");
console.log("## overridden-by-hidden:",shadow.join(" "));
