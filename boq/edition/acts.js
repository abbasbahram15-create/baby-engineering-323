// Static check of a built file: every data-act / data-chg value written in the code has a handler in ACT / CHG.
const path=require('path'); const acorn=require(path.join(__dirname,'../node_modules/acorn')); const {scripts}=require('./jsinfo.js'); const fs=require('fs');
function check(file){ const html=fs.readFileSync(file,'utf8'); const H={ACT:new Set(),CHG:new Set()}; const used={ACT:new Map(),CHG:new Map()};
  const keys=(o,set)=>o&&o.type==='ObjectExpression'&&o.properties.forEach(p=>{ if(p.key) set.add(p.key.name||p.key.value); });
  for(const s of scripts(html)){ const ast=acorn.parse(s,{ecmaVersion:'latest'});
    (function walk(n){ if(!n||typeof n.type!=='string') return;
      if(n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&H[n.id.name]) keys(n.init,H[n.id.name]);
      if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='Object'&&n.callee.property.name==='assign'&&n.arguments[0]&&H[n.arguments[0].name]) keys(n.arguments[1],H[n.arguments[0].name]);
      if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&H[n.left.object.name]&&!n.left.computed) H[n.left.object.name].add(n.left.property.name);
      if((n.type==='Literal'&&typeof n.value==='string')||n.type==='TemplateElement'){ const t=n.type==='Literal'?n.value:n.value.cooked||'';
        for(const [attr,k] of [['data-act','ACT'],['data-chg','CHG']]){ const re=new RegExp(attr+"=['\"]?([A-Za-z0-9_]+)",'g'); let m; while((m=re.exec(t))) used[k].set(m[1],(used[k].get(m[1])||0)+1); } }
      for(const k in n){ const v=n[k]; if(Array.isArray(v)) v.forEach(walk); else if(v&&typeof v.type==='string') walk(v); } })(ast); }
  // markup outside the scripts (shell)
  const body=html.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<style[\s\S]*?<\/style>/g,''); for(const [attr,k] of [['data-act','ACT'],['data-chg','CHG']]){ const re=new RegExp(attr+"=['\"]?([A-Za-z0-9_]+)",'g'); let m; while((m=re.exec(body))) used[k].set(m[1],(used[k].get(m[1])||0)+1); }
  const dead=[]; for(const k of ['ACT','CHG']) for(const a of used[k].keys()) if(!H[k].has(a)) dead.push(k+'.'+a);
  return {dead,nAct:used.ACT.size,nChg:used.CHG.size,handlers:H}; }
module.exports={check};
if(require.main===module){ const r=check(process.argv[2]); console.log('buttons '+r.nAct+', fields '+r.nChg+', without handler: '+(r.dead.join(' ')||'none')); }
