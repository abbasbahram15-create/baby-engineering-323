// Unit tests for the small pure rules of 3.2.2 (run: node --test boq/tests/*.test.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rules_core.js');

test('the rules file loads in node', () => { assert.equal(typeof R, 'object'); });

// a large project looks up its rooms, apartments and floors tens of thousands of times for one screen
test('finder: the record with this id, as list.find gives it, whatever happens to the list', () => {
  let list = []; const get = R.finder(() => list), same = m => { for (const id of ['a', 'b', 'c', 'd', 'e', 'x9', '', null, undefined, 0]) assert.equal(get(id), id == null ? undefined : list.find(x => x.id === id), m + ': ' + id); };
  same('empty'); list.push({ id: 'a' }, { id: 'b' }, { id: 'c' }); same('added in place'); list.push({ id: 'd', v: 1 }); same('one more'); list[3] = { id: 'd', v: 2 }; same('replaced by a newer record'); assert.equal(get('d').v, 2);
  list[0] = { id: 'e' }; same('another record in its place'); list.reverse(); same('turned round'); list.sort((a, b) => a.id < b.id ? -1 : 1); same('sorted'); list.splice(1, 1); same('one taken out'); list = list.filter(x => x.id !== 'd'); same('a new list'); list = [{ id: 'd' }, { id: 'a' }]; same('another project');
  list = [{ id: 'a', v: 1 }, { id: 'a', v: 2 }]; assert.equal(get('a').v, 1, 'the first one with this id'); same('twice the same id'); list = []; same('emptied');
});
test('finder: 2,000 rooms are not searched through each time', () => {
  let looked = 0; const list = Array.from({ length: 2000 }, (_, i) => ({ get id() { looked++; return 'r' + i; } })), get = R.finder(() => list);
  for (let k = 0; k < 20; k++) for (let i = 0; i < 2000; i += 7) assert.equal(get('r' + i), list[i]);
  assert.ok(looked < 25000, 'ids read: ' + looked);
});
