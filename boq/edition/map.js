// Map of the sources: per file, top-level names declared, names used from other files,
// and top-level re-assignments of other files' names (wrappers). Output: edition/map.json
const fs=require('fs'),path=require('path');
const acorn=require(path.join(__dirname,'../node_modules/acorn'));
const D=path.join(__dirname,'..');
const ORDER=['i18n.js','catalog.js','catalog_more.js','app.js','features.js','actions.js','features2.js','features3.js','qrlib.js','features4.js','features5.js','features6.js','features7.js','features8.js','features9.js','features10.js','features11.js','features12.js','features13.js','features14.js','features15.js','features16.js','features17.js','features18.js','features19.js','features20.js','features21.js','mreq_core.js','features22.js','features23.js','features24.js','features25.js','features26.js','plan_core.js','walls_core.js','ifc_core.js','features27.js','features28.js','features29.js','features30.js','features31.js'];
const files=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):null;
function src(f){ if(f==='i18n.js') return fs.readFileSync(path.join(D,f),'utf8').replace('%%DICT%%','""'); if(files&&files[f]!=null) return files[f]; return fs.readFileSync(path.join(D,f),'utf8'); }
function walk(n,cb,parent,key){ if(!n||typeof n.type!=='string') return; cb(n,parent,key);
  for(const k in n){ if(k==='loc'||k==='start'||k==='end') continue; const v=n[k];
    if(Array.isArray(v)) v.forEach(x=>x&&typeof x.type==='string'&&walk(x,cb,n,k)); else if(v&&typeof v.type==='string') walk(v,cb,n,k);} }
const decl={}, uses={}, assigns={}, owner={};
for(const f of ORDER){ const s=src(f); let ast;
  try{ ast=acorn.parse(s,{ecmaVersion:'latest',sourceType:'script',locations:true}); }catch(e){ console.error(f,e.message); process.exit(2); }
  const d=[]; for(const st of ast.body){
    if(st.type==='FunctionDeclaration'||st.type==='ClassDeclaration') d.push([st.id.name,st.loc.start.line,st.loc.end.line]);
    if(st.type==='VariableDeclaration') for(const x of st.declarations){ const ids=[]; walk(x.id,n=>{ if(n.type==='Identifier') ids.push(n.name); }); ids.forEach(i=>d.push([i,st.loc.start.line,st.loc.end.line])); } }
  decl[f]=d; d.forEach(([n])=>{ if(!owner[n]) owner[n]=f; });
  const u={}; walk(ast,(n,p,k)=>{ if(n.type!=='Identifier') return;
    if(p&&p.type==='MemberExpression'&&k==='property'&&!p.computed) return;
    if(p&&(p.type==='Property'||p.type==='MethodDefinition')&&k==='key'&&!p.computed) return;
    u[n.name]=(u[n.name]||[]); if(u[n.name].length<3) u[n.name].push(n.loc.start.line); });
  uses[f]=u;
  const a=[]; for(const st of ast.body){ walk(st,(n)=>{ if(n.type==='AssignmentExpression'){ let l=n.left;
      if(l.type==='Identifier') a.push([l.name,n.loc.start.line]);
      else if(l.type==='MemberExpression'&&l.object.type==='Identifier'&&l.object.name==='window'&&!l.computed) a.push([l.property.name,n.loc.start.line]); } }); }
  assigns[f]=a; }
const out={order:ORDER,decl,owner,deps:{},wraps:{}};
for(const f of ORDER){ const own=new Set(decl[f].map(x=>x[0])); const dep={};
  for(const n in uses[f]){ if(own.has(n)) continue; const o=owner[n]; if(o&&o!==f){ (dep[o]=dep[o]||{})[n]=uses[f][n]; } }
  out.deps[f]=dep; out.wraps[f]=assigns[f].filter(([n])=>owner[n]&&owner[n]!==f).map(([n,l])=>[n,owner[n],l]); }
fs.writeFileSync(path.join(__dirname,'map.json'),JSON.stringify(out));
if(!process.argv[2]) for(const f of ORDER) console.log(f.padEnd(16),'decl',String(decl[f].length).padStart(4),'deps-on',Object.keys(out.deps[f]).length,'wraps',out.wraps[f].length);
