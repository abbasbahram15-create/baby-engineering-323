// A new invite link, "Create invite link", deleting a project and the backup go through the lists named in SUBCOLS (actions.js).
// Every list the app keeps in a project must stand there, or its records are left behind when the project moves
const test=require('node:test'), assert=require('node:assert'), fs=require('fs'), path=require('path'), D=path.join(__dirname,'..');
test('SUBCOLS names every list of a project',()=>{ const src=fs.readdirSync(D).filter(f=>/^(features\d*|app|actions|boq_[a-z]+|mreq_[a-z]+)\.js$/.test(f)).map(f=>fs.readFileSync(path.join(D,f),'utf8')).join('\n');
  const cols=new Set(JSON.parse(/const SUBCOLS=(\[[^\]]*\])/.exec(src)[1])); let m;
  assert.ok(!/SUBCOLS\.push|BK_COLS\.push/.test(src),'the whole list stands in actions.js: the BOQ apps leave whole files out, and a name added there would be missing in their backups');
  const used=new Set(), u=/\b(?:pcol|pdoc|getAll|getWhole)\("([A-Za-z]+)"/g; while(m=u.exec(src)) used.add(m[1]);
  assert.ok(used.size>=20,[...used].join()); assert.deepStrictEqual([...used].filter(k=>!cols.has(k)),[]); });
