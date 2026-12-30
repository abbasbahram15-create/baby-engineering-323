// Unit tests: the type of a room from its name (line 16). Arabic, Kurdish and Turkish names as people write them.
const test = require('node:test');
const assert = require('node:assert/strict');
const {roomTypeOf} = require('../rules_core.js');

// [name, expected type]; a plain "guest room" is a living room in every language (the owner's answer, 13 Dec 2026)
const T = [
  ["Guest WC","bathroom"], ["Guest toilet","bathroom"], ["Master bathroom","bathroom"], ["Building entrance","corridor"], ["Stair landing","stair"], ["Landing","other"],
  ["Master bedroom","bedroom"], ["Living / Dining","living"], ["Dining room","dining"], ["Banyo","bathroom"], ["Mutfak","kitchen"], ["Yatak odası","bedroom"], ["صالة","living"],
  ["ژووری نوستن","bedroom"], ["چێشتخانە","kitchen"], ["حەمام","bathroom"], ["Living room","living"], ["Kitchen","kitchen"], ["Bedroom 2","bedroom"], ["Bedroom 3","bedroom"],
  ["Bathroom","bathroom"], ["Corridor","corridor"], ["Reading room","other"], ["Delivery room","other"], ["Coffee corner","other"], ["Dining hall","dining"], ["صالة طعام","dining"],
  ["صالة الطعام","dining"], ["هۆڵی نانخواردن","dining"], ["Yemek salonu","dining"], ["Salon","living"], ["هۆڵ","living"], ["Entrance hall","corridor"], ["هۆڵی چوونەژوور","corridor"],
  ["Family dining","dining"], ["Family room","living"], ["Family hall","living"], ["Master bedroom with bathroom","bedroom"], ["Master bedroom + bath","bedroom"],
  ["غرفة نوم مع حمام","bedroom"], ["ژووری نوستن لەگەڵ حەمام","bedroom"], ["Yatak odası + banyo","bedroom"], ["Bedroom with balcony","bedroom"], ["Bedroom balcony","balcony"],
  ["Dining and living","dining"], ["Living + kitchen","living"], ["حمام غرفة النوم","bathroom"], ["هۆڵ و چێشتخانە","living"], ["Kitchen balcony","balcony"], ["بالكون المطبخ","balcony"],
  ["باڵکۆنی چێشتخانە","balcony"], ["Mutfak balkonu","balcony"], ["Store under stairs","store"], ["مخزن تحت الدرج","store"], ["کۆگای ژێر پەیژە","store"], ["Merdiven altı depo","store"],
  ["Kitchen store","store"], ["Staircase","stair"], ["Store","store"], ["ژووری کارەبا","other"], ["ژووری کار","office"], ["ژووری کارکردن","office"], ["هۆڵی چوونە ژوورەوە","corridor"],
  ["غرفة الممرضات","other"], ["ممر","corridor"], ["Nurse station","other"], ["Nursery","bedroom"], ["Storey void","other"], ["WIC","store"], ["W.C.","bathroom"], ["Water closet","bathroom"],
  ["Dust room","other"], ["حمام سباحة","other"], ["هەولێر","other"], ["Meeting hall","other"], ["Prayer hall","other"], ["Spor salonu","other"], ["صالة رياضية","other"],
  ["هۆڵی کۆبوونەوە","other"], ["Main hall","living"], ["LIVING ROOM","living"], ["KITCHEN","kitchen"], ["GİRİŞ","corridor"], ["KORİDOR","corridor"], ["MERDİVEN","stair"], ["OFİS","office"],
  ["ÇAMAŞIR ODASI","store"], ["Camasir odasi","store"], ["Calisma odasi","office"], ["Dus","bathroom"], ["مکتب","office"], ["بالکون","balcony"], ["لوبی","corridor"], ["معیشة","living"],
  ["توالیت","bathroom"], ["شرفه","balcony"], ["صاله","living"], ["حمّام","bathroom"], ["چيشتخانه","kitchen"], ["ژوری نوستن","bedroom"], ["هول","living"], ["الهول","living"],
  ["كوگا","store"], ["بالکۆن","balcony"], ["Dinning room","dining"], ["Kids room","bedroom"], ["Children's room","bedroom"], ["Diwan","living"], ["Saloon","living"],
  ["Wash room","bathroom"], ["Coridor","corridor"], ["صحيات","bathroom"], ["طارمة","balcony"], ["كليدور","corridor"], ["غرفة منام","bedroom"], ["غرفة الأطفال","bedroom"], ["سلالم","stair"],
  ["صالون","living"], ["ژووری منداڵان","bedroom"], ["ژووری خواردن","dining"], ["ژووری خوێندن","office"], ["کتێبخانە","office"], ["کۆریدۆر","corridor"], ["مەخزەن","store"],
  ["تەراس","balcony"], ["دەستشۆر","bathroom"], ["ساڵۆن","living"], ["Maid room","bedroom"], ["Maid's room","bedroom"], ["غرفة الخادمة","bedroom"], ["ژووری کارەکەر","bedroom"],
  ["Guest room","living"], ["Guest","living"], ["غرفة الضيوف","living"], ["غرفة ضيوف","living"], ["ژووری میوان","living"], ["Misafir odası","living"], ["Guest bedroom","bedroom"],
  ["Guest bathroom","bathroom"], ["Misafir yatak odası","bedroom"], ["ژووری نوستنی میوان","bedroom"], ["میوانخانە","living"], ["صالة الصلاة","other"], ["صالة العمليات","other"],
  ["هۆڵی بۆنەکان","other"], ["هۆڵی تاقیکردنەوە","other"], ["هۆڵی نەشتەرگەری","other"], ["هۆڵی لەشجوانی","other"], ["هۆڵی کۆبونەوە","other"], ["Çok amaçlı salon","other"],
  ["Assembly hall","other"], ["Exam hall","other"], ["Lift hall","other"], ["صالة انتظار","other"], ["Waiting hall","other"], ["صالون حلاقة","other"], ["Beauty salon","other"],
  ["Güzellik salonu","other"], ["صالة موتمرات","other"], ["هول","living"], ["صالة 2","living"], ["الصالة الرئيسية","living"], ["Family hall","living"], ["هول الطابق الاول","living"],
  ["Family bedroom","bedroom"], ["عيادة الاطفال","other"], ["Kids play area","other"], ["Kidney dialysis","other"], ["رياض الاطفال","other"], ["باخچەی منداڵان","other"],
  ["غرفة الاطفال","bedroom"], ["ژووری منداڵان","bedroom"], ["Kids room","bedroom"], ["Nursery","bedroom"], ["Nursery class","other"], ["Master control room","other"], ["نۆمی دووەم","other"],
  ["پارکینگی نۆمی یەکەم","other"], ["غرفة المشرفة","other"], ["مكتب المشرفة","office"], ["الشرفة","balcony"], ["غرفة مسلم","other"], ["شقة سلمان","other"], ["مدرج","other"],
  ["السلم","stair"], ["الدرج الخارجي","stair"], ["نەردیوان","other"], ["الديوانية","living"], ["قاعة الدراسة","other"], ["غرفة الدراسة","office"], ["المرافق الصحية","bathroom"],
  ["دورة المياه","bathroom"], ["دورات مياه","bathroom"], ["مغسلة","bathroom"], ["مرافق","bathroom"], ["حمام السباحة","other"], ["حمامات السباحة","other"], ["غرفة المرافقين","other"],
  ["غرفة نوم وحمام","bedroom"], ["هول ومطبخ","living"], ["مكتب ومخزن","office"], ["هۆڵی وەرزش","other"], ["Room with bathroom","other"], ["غرفة مع حمام","other"], ["Shop with WC","other"],
  ["Room 3 + WC","other"], ["Men and women WC","bathroom"], ["Block A / Bathroom","bathroom"], ["غرفة نوم - حمام","bedroom"], ["Bed, bath","bedroom"], ["Bedroom-Bathroom","bedroom"],
  ["Bedroom w bath","bedroom"], ["ژووری نوستن لە گەڵ حەمام","bedroom"], ["غرفة نوم بحمام","bedroom"], ["غرفة نوم (حمام داخلي)","bedroom"], ["Banyolu yatak odası","bedroom"],
  ["Balkonlu oda","other"], ["Walk-in closet","store"], ["W/C","bathroom"], ["ھۆڵ","living"], ["ھەیوان","balcony"], ["ژووری نووستن","bedroom"], ["نوسینگە","office"],
  ["چونە ژوورەوە","corridor"], ["ژووری مناڵان","bedroom"], ["ژووری ماستەر","bedroom"], ["بەلکۆن","balcony"], ["ئەمبار","store"], ["چێشت خانە","kitchen"], ["حه مام","bathroom"],
  ["ته والێت","bathroom"], ["غرفة الاولاد","bedroom"], ["غرفة البنات","bedroom"], ["ژووری کچان","bedroom"], ["Servant room","bedroom"], ["MBR","bedroom"], ["غرفة المدير","office"],
  ["الادارة","office"], ["ژووری بەڕێوەبەر","office"], ["Müdür odası","office"], ["Kütüphane","office"], ["مجلس الادارة","other"], ["Enterance","corridor"], ["Kichen","kitchen"],
  ["Loby","corridor"], ["Amerikan mutfağı","kitchen"], ["مخازن","store"], ["مكاتب","office"], ["مطابخ","kitchen"], ["ردهة الطوارئ","other"], ["دەروازەی سەرەکی","other"],
  ["Su deposu","other"], ["Guest parking","other"], ["Kitaplık","other"], ["Antrenman salonu","other"], ["پۆلی خوێندن","other"], ["تحضير الطعام","other"], ["وحدة غسيل الكلى","other"],
  ["Cook's room","other"], ["Misafir odaları","living"], ["غرفة الضيف","living"], ["غرفة ضيوف A","living"]
];
test('every name of the table gets its type ('+T.length+' names)', () => {
  const bad=T.filter(([n,e])=>roomTypeOf(n)!==e).map(([n,e])=>n+': '+roomTypeOf(n)+', not '+e);
  assert.deepEqual(bad,[]); assert.ok(T.length>=262);
});
// a room that has its own bathroom is that room; "ensuite" alone, or beside a bathroom word, is the bathroom
const OWN = [
  ["En-suite bedroom","bedroom"], ["Ensuite bedroom 2","bedroom"], ["Master bedroom ensuite","bedroom"], ["Bedroom ensuite","bedroom"], ["Bedroom 1 en-suite","bedroom"], ["En suite master","bedroom"],
  ["Bedroom (en-suite)","bedroom"], ["Bedroom - ensuite","bedroom"], ["Master bedroom + ensuite","bedroom"], ["Kids room en suite","bedroom"], ["ENSUITE BEDROOM","bedroom"], ["Yatak odası ensuite","bedroom"],
  ["Guest room ensuite","living"], ["Ensuite room","other"], ["Room 3 ensuite","other"],
  ["Ensuite","bathroom"], ["En-suite","bathroom"], ["En suite 2","bathroom"], ["Ensuite bathroom","bathroom"], ["Master ensuite bathroom","bathroom"], ["Bedroom 2 en-suite bathroom","bathroom"], ["En-suite WC","bathroom"],
  ["Ensuite shower room","bathroom"], ["Guest ensuite","bathroom"], ["Flat 3 ensuite","bathroom"], ["Ensuite of bedroom 2","bathroom"], ["Ensuite to master bedroom","bathroom"], ["Ensuite - Bedroom 1","bathroom"], ["Ensuite (Master bedroom)","bathroom"],
  ["غرفة نوم ذات حمام","bedroom"], ["غرفة نوم رئيسية ذات حمام خاص","bedroom"], ["غرفة نوم فيها حمام","bedroom"], ["غرفة نوم وفيها حمام","bedroom"], ["غرفة نوم بها حمام","bedroom"], ["غرفة نوم وبها حمام","bedroom"], ["غرفة نوم به حمام","bedroom"],
  ["غرفة ذات حمام","other"], ["غرفة فيها حمام","other"], ["صالة ذات بلكون","living"],
  ["ژووری نوستنی حەمامدار","bedroom"], ["ژووری نوستنی حه مامدار","bedroom"], ["ژووری نوستن بە حەمام","bedroom"], ["ژووری نوستنی بەحەمام","bedroom"], ["ژووری نوستن خاوەن حەمام","bedroom"],
  ["ژووری حەمامدار","other"], ["هۆڵی باڵکۆندار","living"], ["حەمامی ژووری نوستن","bathroom"]
];
test('a bedroom with its own bathroom is a bedroom, the ensuite itself a bathroom ('+OWN.length+' names)', () => {
  assert.deepEqual(OWN.filter(([n,e])=>roomTypeOf(n)!==e).map(([n,e])=>n+': '+roomTypeOf(n)+', not '+e),[]);
});
// the name says bedroom: whose it is, or what else is done in it, does not make it an office
const BED = [
  ["Manager bedroom","bedroom"], ["Manager's bedroom","bedroom"], ["Study bedroom","bedroom"], ["Bedroom study","bedroom"], ["Admin bed room","bedroom"], ["Müdür yatak odası","bedroom"], ["Çalışma yatak odası","bedroom"],
  ["غرفة نوم المدير","bedroom"], ["غرفة النوم والمكتب","bedroom"], ["ژووری نوستنی بەڕێوەبەر","bedroom"],
  ["Manager room","office"], ["Study","office"], ["Study / Bedroom","office"], ["Müdür odası","office"], ["غرفة المدير","office"], ["ژووری بەڕێوەبەر","office"]
];
test('a name that says bedroom is a bedroom, also with a manager or a study in it ('+BED.length+' names)', () => {
  assert.deepEqual(BED.filter(([n,e])=>roomTypeOf(n)!==e).map(([n,e])=>n+': '+roomTypeOf(n)+', not '+e),[]);
});
test('the names of the demo keep their type, except Guest WC', () => {
  assert.deepEqual(['Living room','Kitchen','Master bedroom','Bedroom 2','Bedroom 3','Bathroom','Corridor','Guest WC'].map(roomTypeOf),
    ['living','kitchen','bedroom','bedroom','bedroom','bathroom','corridor','bathroom']);
});
test('no name, a number, a sign: no type, and the same answer the second time', () => {
  for(const n of [undefined,null,'','  ',12,'101','-','+','(','ژووری']){ assert.equal(roomTypeOf(n),'other',String(n)); assert.equal(roomTypeOf(n),'other'); }
  assert.equal(roomTypeOf('GUEST WC'),'bathroom'); assert.equal(roomTypeOf('YATAK ODASI'),'bedroom'); assert.equal(roomTypeOf('Yatak Odası 2'),'bedroom');
});
