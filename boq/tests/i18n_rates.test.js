// Unit tests: an exchange rate is read from left to right in every language. On a right-to-left page "1 EUR = 1.08 USD" without its two marks is drawn
// as "EUR = 1.08 USD 1", and read from the right that is the opposite rate
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const B = path.join(__dirname, '..');
const load = nums => { const ctx = {localStorage:{getItem:k=>k==='bios_nums'?(nums?'1':'0'):k==='bios_lang'?'ar':null,setItem(){}},document:{documentElement:{},body:{},getElementById:()=>null},navigator:{},console,MutationObserver:function(){},NodeFilter:{},toArDigits:s=>s.replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d])}; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(B,'i18n.js'),'utf8').replace('%%DICT%%',()=>JSON.stringify(fs.readFileSync(path.join(B,'dict.txt'),'utf8')))+'\n;globalThis.__tr=trTo;', ctx); return ctx.__tr; };
const tr = load(false), L = '\u2066', R = '\u2069';

test('a rate alone keeps its order in Arabic and Kurdish', () => {
  for(const lg of ['ar','ckb']) for(const s of ['1 EUR = … USD','1 USD = 1,310 IQD','1 USD = 1,310.5 IQD','1 TRY = 0.0291 USD']) assert.equal(tr(s,lg), L+s+R, lg);
});
test('a rate inside a sentence keeps its order, and the sentence is translated', () => {
  for(const lg of ['ar','ckb']){
    for(const [s,rate] of [['Exchange rate that day: 1 EUR = … USD','1 EUR = … USD'],["Also change the project's exchange rate from 1 USD = 1,310 IQD to 1,315 IQD",'1 USD = 1,310 IQD']]){ const x = tr(s,lg);
      assert.ok(x.includes(L+rate+R), lg+': '+x); assert.ok(!/[a-z]{3}/.test(x), lg+' is translated: '+x); }
    assert.equal(tr('… (1 USD = 1,310 IQD).',lg), '… ('+L+'1 USD = 1,310 IQD'+R+').', 'in brackets'); }
});
test('a finished text is not marked twice, and the left-to-right languages get no marks', () => {
  for(const lg of ['ar','ckb']){ const once = tr('1 EUR = … USD',lg); assert.equal(tr(once,lg), once); }
  for(const lg of ['en','tr']) assert.equal(tr('1 EUR = 1.08 USD',lg), '1 EUR = 1.08 USD');
});
test('the usual pair is said in words, other texts with "=" stay as they are', () => {
  assert.equal(tr('Exchange rate that day: 1 USD = … IQD','ar'), 'سعر الصرف في ذلك اليوم: 1 دولار = … دينار');
  for(const s of ['A = 1 m²','11 USD = 2','x1 USD = 3']) assert.equal(tr(s,'ar').includes(L), false, s);
});
test('with Arabic digits the rate keeps its order too', () => {
  const x = load(true)('1 USD = 1,310 IQD','ar'); assert.ok(x.startsWith(L) && x.endsWith(R) && !/\d/.test(x), x);
});
