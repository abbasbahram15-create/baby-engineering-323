// Shared helpers: load the reference rule (read-only) and explain which word gave the type.
const path=require('path');
const FINAL=path.join(__dirname,'..','..','final');
const R=require(path.join(FINAL,'roomrule.js'));
const {roomTypeOf,fold,W,STOP,JOIN}=R;
const LB="(?:^|[^a-z0-9])", AB="(?:^|[\\s(\\-/])(?:ال)?";
// which listed word matches the folded name, per row (same construction as the rule)
function hits(name){
  const n=fold(name), out=[];
  for(const k of Object.keys(W)){
    const w=W[k];
    for(const x of (w.la||[])) if(new RegExp(LB+"(?:"+fold(x)+")").test(n)) out.push(k+':'+x);
    for(const x of [...(w.ar||[]),...(w.ku||[])]) if(new RegExp(fold(x)).test(n)) out.push(k+':'+x);
    for(const x of (w.start||[])) if(new RegExp(AB+"(?:"+fold(x)+")").test(n)) out.push(k+':^'+x);
  }
  for(const x of STOP.la) if(new RegExp(LB+"(?:"+fold(x)+")").test(n)) out.push('STOP:'+x);
  for(const x of [...STOP.ar,...STOP.ku]) if(new RegExp(fold(x)).test(n)) out.push('STOP:'+x);
  return out;
}
const three=name=>['living','bedroom','split'].map(g=>roomTypeOf(name,g));
// one line per name: the three results (shortened when equal) and the words that hit
function show(name){ const t=three(name); const same=t[0]===t[1]&&t[1]===t[2]; return (same?t[0]:t.join('/')).padEnd(26)+' <- '+(hits(name).join(', ')||'(no word)'); }
module.exports={roomTypeOf,fold,W,STOP,JOIN,hits,three,show,FINAL};
