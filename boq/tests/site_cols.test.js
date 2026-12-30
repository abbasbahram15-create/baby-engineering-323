// "Reset the site link" moves the lists named in SITE_COLS (features3.js). Every list the app keeps under the site link must stand there, or its records are left behind
const test=require('node:test'), assert=require('node:assert'), fs=require('fs'), path=require('path'), D=path.join(__dirname,'..');
test('SITE_COLS names every list under the site link',()=>{ const src=fs.readdirSync(D).filter(f=>/^(features\d*|app|actions)\.js$/.test(f)).map(f=>fs.readFileSync(path.join(D,f),'utf8')).join('\n');
  const cols=JSON.parse(/const SITE_COLS=(\[[^\]]*\])/.exec(src)[1]), used=new Set(); let m;
  const w=/"w\/"\+[^;"]*\+"\/x\/([a-z]+)/g; while(m=w.exec(src)) used.add(m[1]);
  const sb=/(?:siteBase\(\)\+|mrSiteCol\(|mrSiteGet\(|\bqAdd\(|\bqUpd\()"([a-z]+)/g; while(m=sb.exec(src)) used.add(m[1]);
  const qs=/\[("qc"[^\]]*)\]\.map\(async k=>/.exec(src); JSON.parse('['+qs[1]+']').forEach(k=>used.add(k));
  ['meta','c','b'].forEach(k=>used.delete(k)); assert.ok(used.size>=12,[...used].join()); assert.deepStrictEqual([...used].filter(k=>!cols.includes(k)),[]); });
