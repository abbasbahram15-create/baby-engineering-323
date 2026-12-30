// newtexts.js OLD.html NEW.html [all]   texts that only the new page has and that one of the dictionaries leaves in English.
// It reads every string of the page's script, takes the readable pieces out of HTML, and asks the page's own translation for each piece.
const fs=require('fs'), path=require('path'), vm=require('vm'); const NM=path.join(__dirname,'boq/node_modules/'); const acorn=require(NM+'acorn');
const js=p=>{ const h=fs.readFileSync(p,'utf8'), out=[]; const re=/<script([^>]*)>([\s\S]*?)<\/script>/g; let m; while((m=re.exec(h))) if(!/src=/.test(m[1])&&!/json|text\/plain|x-/.test(m[1])&&m[2].length>200000) out.push(m[2]); return out.pop(); };
const walk=(n,f)=>{ if(!n||typeof n!=='object') return; if(Array.isArray(n)){ n.forEach(x=>walk(x,f)); return; } if(typeof n.type==='string') f(n); for(const k in n) if(k!=='type'&&k!=='start'&&k!=='end') walk(n[k],f); };
function strings(code){ const S=new Set(); const ast=acorn.parse(code,{ecmaVersion:2022,sourceType:'script',allowReturnOutsideFunction:true,allowAwaitOutsideFunction:true});
  walk(ast,n=>{ if(n.type==='Literal'&&typeof n.value==='string'&&n.value.length<3000) S.add(n.value); if(n.type==='TemplateElement') S.add(n.value.cooked||''); }); return S; }
const pieces=s=>{ const t=s.replace(/<style[\s\S]*?<\/style>/g,' '), out=[]; (t.match(/(?:title|placeholder|aria-label)=(['"])(.*?)\1/g)||[]).forEach(a=>out.push(a.replace(/^[^=]+=['"]|['"]$/g,'')));
  t.split(/<[^>]*>?|^[^<]*>/).forEach(x=>out.push(x)); if(!/[<>]/.test(s)) out.push(s); return out.map(x=>x.replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').trim()).filter(Boolean); };
const looks=x=>/[A-Za-z]{3}/.test(x)&&/^[^a-z]*[A-Z{0-9(“"'’·–—✓✗⚠📋＋+]|\s/.test(x)&&!/[=;{}\[\]\\$#@_]|\bvar\(|:\/\/|^\.|^[a-z]+[A-Z]|^[MLHVCSQTAZmlhvcsqtaz][\d\s.,-]+/.test(x.replace(/\{\d\}/g,''))&&!/^[a-z-]+( [a-z-]+)*$/.test(x)&&!/^[A-Z][a-zA-Z]+$/.test(x)||(/^[A-Z][a-z]{2,}$/.test(x));
const [o,n,all]=process.argv.slice(2), A=js(o), B=js(n), a=strings(A), b=strings(B);
const oldP=new Set(); a.forEach(s=>pieces(s).forEach(x=>oldP.add(x)));
// the page's own translation, run by itself
const i0=B.indexOf('const DICT_SRC'), i1=B.indexOf('function dateLocale()'); const box={console,document:{},localStorage:{getItem(){},setItem(){}}}; vm.createContext(box);
vm.runInContext(B.slice(i0,i1).replace(/const (DICT_SRC|LANGS)/g,'var $1')+'\n;this.trCore=trCore;',box);
const seen=new Map(); b.forEach(s=>{ if(a.has(s)) return; pieces(s).forEach(x=>{ if(!oldP.has(x)&&looks(x)) seen.set(x,1); }); });
const miss=[]; for(const x of seen.keys()){ const t=x.replace(/\{\d\}/g,'7'); const left=['ar','ckb','tr'].filter(l=>{ const r=box.trCore(x,l), r2=box.trCore(t,l); return r===x&&r2===t; }); if(left.length) miss.push([left.join(','),x]); }
console.log('new readable pieces:',seen.size,'| left in English in at least one language:',miss.length); miss.forEach(m=>console.log(m[0].padEnd(10),'|',m[1].slice(0,220))); if(all) for(const x of seen.keys()) console.log('+',x.slice(0,300));
