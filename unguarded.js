// Which event handlers save something without guard()? Then a refused save is told to nobody.
//   node unguarded.js FILE.html      prints  handler line | the way to the write
// A call counts as handled inside guard(…), inside try{}catch, or when the promise has .catch(…).
const fs=require('fs'), acorn=require('./boq/node_modules/acorn');
const html=fs.readFileSync(process.argv[2],'utf8'); const src=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>({t:m[1],at:html.slice(0,m.index).split('\n').length})).sort((a,b)=>b.t.length-a.t.length)[0];
const ast=acorn.parse(src.t,{ecmaVersion:2023,locations:true,allowReturnOutsideFunction:true,sourceType:'script'});
const isFn=n=>n&&/Function/.test(n.type); const L=n=>n.loc.start.line+src.at-1;
const named=new Map(), alias=new Map(), put=(n,f)=>{ if(!named.has(n)) named.set(n,[]); named.get(n).push(f); };   // every version of a name counts: a later one often wraps the earlier one
const versions=n=>[...new Set([...(named.get(n)||[]),...[...(alias.get(n)||[])].flatMap(a=>named.get(a)||[])])];
 const info=new Map();
// a name inside a function means that function's own helper first (many functions have a small put, keep or other of their own)
const inside=(a,b)=>{ for(let x=b;x;x=x.__up) if(x===a) return true; return false; };   // b lies in a
const from=(n,g)=>{ const all=versions(n), own=all.filter(f=>f.__in&&(inside(f.__in,g)||inside(g,f.__in))); return own.length?own:all.filter(f=>!f.__in); };
const nameOf=c=>c.type==='Identifier'?c.name:c.type==='MemberExpression'&&!c.computed?'.'+c.property.name:'';
const BACK=new Set(['render','ensureSiteLoaded','logAct','touch','scheduleShareSync']);   // drawing and what runs in the background
const WR=new Set(['set','update','add','delete']);
// is it a call on the database: pcol(..).add, pdoc(..).update, projDoc().update, db.doc(..).set, X.collection(..).add …
function dbObj(o){ if(!o) return false; if(o.type==='CallExpression'){ const n=nameOf(o.callee); return /^(pcol|pdoc|projDoc|\.doc|\.collection)$/.test(n); } if(o.type==='Identifier') return /^(ref|dref|doc|batch)$/.test(o.name); return false; }
function scan(fn){ if(info.has(fn)) return info.get(fn); const r={calls:[],writes:[]}; info.set(fn,r);
  const walk=(n,safe)=>{ if(!n||typeof n!=='object') return; if(Array.isArray(n)) return n.forEach(x=>walk(x,safe)); if(!n.type) return;
    if(n.type==='TryStatement'){ walk(n.block,safe||!!n.handler); walk(n.handler,safe); walk(n.finalizer,safe); return; }
    if(n!==fn&&isFn(n)&&n!==fn.body){ // a function inside: it runs here when it is handed to a caller such as map/forEach/then/Promise.all; an event handler or guard is looked at by itself
      if(n.__own) return; walk(n.body,safe); return; }
    if(n.type==='CallExpression'){ const nm=nameOf(n.callee);
      if(/^(guard|_g)$/.test(nm)) return;
      if(nm==='.catch'){ walk(n.callee.object,true); walk(n.arguments,safe); return; }
      if(nm==='.addEventListener'||nm==='addEventListener'){ n.arguments.forEach(a=>{ if(isFn(a)) a.__own=true; }); }
      if(!safe){ if(n.callee.type==='MemberExpression'&&WR.has(n.callee.property.name)&&dbObj(n.callee.object)) r.writes.push(n); else if(n.callee.type==='Identifier') r.calls.push([n.callee.name,n]); }
    }
    if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&/^on[a-z]+$/.test(n.left.property.name||'')&&isFn(n.right)) n.right.__own=true;
    for(const k in n){ if(k==='loc'||k==='start'||k==='end'||k==='type'||k.startsWith('__')) continue; const v=n[k]; if(v&&typeof v==='object') walk(v,safe); } };
  walk(fn.body,false); (fn.params||[]).forEach(p=>walk(p,false)); return r; }
const handlers=[];
(function find(n,F){ if(!n||typeof n!=='object') return; if(Array.isArray(n)) return n.forEach(x=>find(x,F)); if(!n.type) return; if(isFn(n)){ n.__up=F; if(n.type==='FunctionDeclaration') n.__in=F; F=n; }
  if(n.type==='VariableDeclarator'&&isFn(n.init)) n.init.__in=F;
  if(n.type==='FunctionDeclaration'&&n.id) put(n.id.name,n);
  if(n.type==='VariableDeclarator'&&isFn(n.init)&&n.id.type==='Identifier') put(n.id.name,n.init); if(n.type==='VariableDeclarator'&&n.init&&n.init.type==='Identifier'&&n.id.type==='Identifier'){ if(!alias.has(n.id.name)) alias.set(n.id.name,new Set()); alias.get(n.id.name).add(n.init.name); }
  if(n.type==='AssignmentExpression'&&n.left.type==='Identifier'&&isFn(n.right)) put(n.left.name,n.right);
  if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&/^on[a-z]+$/.test(n.left.property.name||'')){ if(isFn(n.right)) handlers.push([n.left.property.name,n.right]); else if(n.right.type==='Identifier') handlers.push([n.left.property.name,n.right]); }
  if(n.type==='CallExpression'&&/addEventListener$/.test(nameOf(n.callee))&&n.arguments[1]) handlers.push([(n.arguments[0]||{}).value,n.arguments[1]]);
  for(const k in n){ if(k==='loc') continue; const v=n[k]; if(v&&typeof v==='object'&&!k.startsWith('__')) find(v,F); } })(ast,null);
const memo=new Map(); function reach(fn,seen){ if(memo.has(fn)) return memo.get(fn); if(seen.has(fn)) return null; seen.add(fn); const r=scan(fn); let out=null; if(r.writes.length) out=['write at '+L(r.writes[0])]; else for(const [n] of r.calls){ if(n==='guard'||BACK.has(n)) continue; for(const f of from(n,fn)){ const x=reach(f,seen); if(x){ out=[n].concat(x); break; } } if(out) break; } memo.set(fn,out); return out; }
const seenAt=new Set(); let n=0; handlers.forEach(([ev,f])=>{ const fn=isFn(f)?f:versions(f.name).pop(); if(!fn) return; const r=scan(fn); const ways=[]; if(r.writes.length) ways.push('write at '+r.writes.map(L).join(',')); r.calls.forEach(([nm])=>{ if(nm==='guard'||BACK.has(nm)) return; for(const g of from(nm,fn)){ const x=reach(g,new Set()); if(x){ ways.push([nm].concat(x).join(' > ')); break; } } });
  const k=L(fn)+':'+fn.loc.start.column; if(!ways.length||seenAt.has(k)) return; seenAt.add(k); n++; const line=src.t.split('\n')[fn.loc.start.line-1]; console.log(L(fn)+' '+ev+' | '+[...new Set(ways)].slice(0,4).join(' ;; ')+'\n      '+line.slice(Math.max(0,fn.loc.start.column-70),fn.loc.start.column+110).trim()); });
console.log(n+' handlers of '+handlers.length);
