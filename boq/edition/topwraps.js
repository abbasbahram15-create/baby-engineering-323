// top-level statements (not inside functions) that assign to names or ACT/window props
const fs=require('fs'),path=require('path');const acorn=require('../node_modules/acorn');
const files=process.argv.slice(2);
for(const f of files){ const s=fs.readFileSync(path.join(__dirname,'..',f),'utf8'); const ast=acorn.parse(s,{ecmaVersion:'latest',locations:true});
  const out=[];
  for(const st of ast.body){ if(st.type==='FunctionDeclaration'||st.type==='ClassDeclaration') continue;
    const txt=s.slice(st.start,Math.min(st.end,st.start+70)).replace(/\s+/g,' ');
    if(st.type==='VariableDeclaration'){ // only report if init references a function name being wrapped: const _x=foo;
      const d=st.declarations.find(x=>x.init&&x.init.type==='Identifier'); if(d) out.push(st.loc.start.line+":"+txt); continue; }
    out.push(st.loc.start.line+":"+txt); }
  console.log("## "+f+" "+out.length+"\n"+out.join("\n")); }
