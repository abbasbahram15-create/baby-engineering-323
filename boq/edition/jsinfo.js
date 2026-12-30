// Parse the app script inside a built HTML file: every name bound anywhere, every identifier used, top-level names.
const fs=require('fs'),path=require('path');const acorn=require(path.join(__dirname,'../node_modules/acorn'));
function scripts(html){ const out=[]; const re=/<script(?![^>]*\bsrc=)(?![^>]*text\/plain)[^>]*>([\s\S]*?)<\/script>/g; let m; while((m=re.exec(html))) out.push(m[1]); return out; }
function info(file){ const html=fs.readFileSync(file,'utf8'); const bound=new Set(), used=new Map(), top=new Set();
  for(const s of scripts(html)){ let ast; try{ ast=acorn.parse(s,{ecmaVersion:'latest'}); }catch(e){ throw new Error(file+': parse error '+e.message); }
    for(const st of ast.body){ if((st.type==='FunctionDeclaration'||st.type==='ClassDeclaration')&&st.id) top.add(st.id.name);
      if(st.type==='VariableDeclaration') st.declarations.forEach(d=>d.id.type==='Identifier'&&top.add(d.id.name)); }
    (function walk(n,p,k){ if(!n||typeof n.type!=='string') return;
      if(n.type==='Identifier'){ const prop=(p&&p.type==='MemberExpression'&&k==='property'&&!p.computed)||(p&&(p.type==='Property'||p.type==='MethodDefinition'||p.type==='PropertyDefinition')&&k==='key'&&!p.computed&&!p.shorthand);
        const bind=(p&&(/Function/.test(p.type)&&(k==='id'||k==='params'))||(p&&p.type==='VariableDeclarator'&&k==='id')||(p&&p.type==='CatchClause'&&k==='param')||(p&&p.type==='ClassDeclaration'&&k==='id'));
        if(bind) bound.add(n.name); else if(!prop) used.set(n.name,(used.get(n.name)||0)+1); }
      // destructuring / default params / rest
      if(n.type==='ObjectPattern'||n.type==='ArrayPattern'||n.type==='RestElement'||n.type==='AssignmentPattern'){ (function b(x){ if(!x) return; if(x.type==='Identifier') bound.add(x.name); else if(x.type==='ObjectPattern') x.properties.forEach(q=>b(q.value||q.argument)); else if(x.type==='ArrayPattern') x.elements.forEach(b); else if(x.type==='RestElement') b(x.argument); else if(x.type==='AssignmentPattern') b(x.left); })(n); }
      for(const kk in n){ const v=n[kk]; if(Array.isArray(v)) v.forEach(x=>x&&walk(x,n,kk)); else if(v&&typeof v.type==='string') walk(v,n,kk); } })(ast);
  }
  return {html,bound,used,top}; }
module.exports={info,scripts};
if(require.main===module){ // node jsinfo.js full.html boq.html : names declared in full, used in boq, declared nowhere in boq
  const F=info(process.argv[2]), B=info(process.argv[3]); const dang=[...B.used.keys()].filter(n=>!B.bound.has(n)&&F.bound.has(n)).sort();
  console.log('dangling '+dang.length+(dang.length?': '+dang.join(' '):'')); }
