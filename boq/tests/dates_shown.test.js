// A day is stored as "2026-12-01". On a screen, a paper or in a message it is written like every other day: dayTx, fmtDate, mrDay, datePair or daysIn (app.js, i18n.js).
// This test reads the code: no page puts a stored day on the screen as it is.
const test=require('node:test'), assert=require('node:assert'), fs=require('fs'), path=require('path'), D=path.join(__dirname,'..');
const OK=[/^features\.js .*h\(a\.date\)/,        // an older copy of the list of costs that no longer runs (features2.js draws it)
 /^features12\.js .*h\(x\.date\)/];              // the import window shows what will be stored
test('no stored day is shown raw',()=>{ const bad=[], F='(?:date|start|end|exp|issue|from|to|due|needBy|next)';
  const a=new RegExp('(?<![\\w.])h\\((?:[\\w.]+\\.)?'+F+'(?:\\|\\|"[^"]*")?\\)','g'), b=new RegExp('\\b[a-z]\\w*\\.'+F+'\\+" → "|" → "\\+[a-z]\\w*\\.'+F+'\\b','g');
  for(const f of fs.readdirSync(D).filter(f=>/^(features\d*|app|actions|web_[a-z]+|mreq_[a-z]+)\.js$/.test(f))) fs.readFileSync(path.join(D,f),'utf8').split('\n').forEach((l,i)=>{ for(const re of [a,b]) for(const m of l.matchAll(re)){
    if(/(?:value|data-[\w-]+)='"\+$/.test(l.slice(0,m.index))||/logAct\([^;]*$/.test(l.slice(0,m.index))) continue; const s=f+' '+(i+1)+': '+l.slice(Math.max(0,m.index-40),m.index+m[0].length+10); if(!OK.some(r=>r.test(s))) bad.push(s); }
    // in a list that becomes one line ([a,b,x.date].filter(Boolean).join(" · ")), in a pair of days, and after a label ("Date: ")
    for(const m of l.matchAll(/\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\.filter\(Boolean\)\.join\(/g)) for(const k of m[1].matchAll(new RegExp('(?:^|,)\\s*(?:\\w+\\.)?\\w+\\.'+F+'\\s*(?=,|$)','g'))){ if(/m\.to|r\.from/.test(k[0])) continue; bad.push(f+' '+(i+1)+': in a line: '+k[0]); }   // there "to" and "from" are people
    for(const m of l.matchAll(/datePair\((?!dayTx|fmtDate|mrDay)[^)]*\)/g)) if(!/^function/.test(l)) bad.push(f+' '+(i+1)+': '+m[0]);
    for(const m of l.matchAll(/": "\+\(\w+\.date\|\|""\)/g)) if(f!=='features.js') bad.push(f+' '+(i+1)+': '+m[0]); });   // features.js holds an older copy of the certificate's Excel file that no longer runs
  assert.deepStrictEqual(bad,[]); });
