// Unit tests: what people typed stays as they typed it; the names and counts the app writes itself are translated
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const B = path.join(__dirname, '..');
const ctx = {localStorage:{getItem:()=>null,setItem(){}},document:{documentElement:{},body:{},getElementById:()=>null},navigator:{},console,MutationObserver:function(){},NodeFilter:{}}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(B,'i18n.js'),'utf8').replace('%%DICT%%',()=>JSON.stringify(fs.readFileSync(path.join(B,'dict.txt'),'utf8')))+'\n;globalThis.__tr=trTo;', ctx);
const tr = ctx.__tr;

test('a row that counts something is found with its {0}, so that a number can be put in later', () => {
  for(const s of ['{0} days left','{0} projects','{0} prices saved','{0} open actions','{0} rooms','{0} coats']) for(const lg of ['ar','ckb']){ const x = tr(s,lg);
    assert.ok(x.includes('{0}') && !/[A-Za-z]/.test(x), lg+': '+s+' -> '+x);
    assert.equal(x.replace('{0}','7'), tr(s.replace('{0}','7'),lg), 'the same words as for the finished text'); }
});
test('a typed name is never half translated', () => {
  for(const s of ['Living room','Ali room','Type A – 3 bedrooms','Type of stone','Apartment north side','Apartment Dr. Azad','Floor type with shops']) for(const lg of ['ar','ckb']) assert.equal(tr(s,lg), s);
});
test("the app's own names are translated", () => {
  const X = {'Type A':['نموذج A','جۆری A'],'Type B2':['نموذج B2','جۆری B2'],'Apartment B':['شقة B','شوقە B'],'Apartment G-B':['شقة G-B','شوقە G-B'],'Apartment 12-C':['شقة 12-C','شوقە 12-C'],'Apartment 12':['شقة 12','شوقە 12'],'Floor type 2':['نوع الطابق 2','جۆری نهۆم 2'],'Floor type {0}':['نوع الطابق {0}','جۆری نهۆم {0}'],'2 rooms':['2 غرفة','2 ژوور']};
  for(const s in X) assert.deepEqual([tr(s,'ar'),tr(s,'ckb')], X[s]);
});
test('a measured size with a remark in brackets is translated to its end', () => {
  for(const lg of ['ar','ckb']) assert.ok(!/[A-Za-z]{3}/.test(tr('Floor area 24.75 m² (preview room; each room is measured separately)',lg)), tr('Floor area 24.75 m² (preview room; each room is measured separately)',lg));
});
test('two columns that stand side by side never have the same heading', () => {
  for(const [a,b] of [['Quantity','Amount'],['Qty','Amount'],['Rate','Amount'],['Quantity','Rate'],['Net qty','Total qty']]) for(const lg of ['ar','ckb']) assert.notEqual(tr(a,lg), tr(b,lg), lg+': '+a+' / '+b);
});
