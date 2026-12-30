// The unit table for roomTypeOf (guest room = living, the recommended answer). Each row: [name, expected type].
// Run: node roomtable.js [living|bedroom|split]
const {roomTypeOf}=require('./roomrule.js');
const G=process.argv[2]||'living';
const guest=(en)=> G==='living'?'living':G==='bedroom'?'bedroom':(en?'bedroom':'living');
const T=[
 // the reader's table (line 16)
 ['Guest WC','bathroom'],['Guest toilet','bathroom'],['Master bathroom','bathroom'],['Building entrance','corridor'],['Stair landing','stair'],['Landing','other'],
 ['Master bedroom','bedroom'],['Living / Dining','living'],['Dining room','dining'],['Banyo','bathroom'],['Mutfak','kitchen'],['Yatak odası','bedroom'],
 ['صالة','living'],['ژووری نوستن','bedroom'],['چێشتخانە','kitchen'],['حەمام','bathroom'],
 // the eight demo names
 ['Living room','living'],['Kitchen','kitchen'],['Bedroom 2','bedroom'],['Bedroom 3','bedroom'],['Bathroom','bathroom'],['Corridor','corridor'],
 // names the old rule typed by accident
 ['Reading room','other'],['Delivery room','other'],['Coffee corner','other'],
 // decision 26: hall words after dining words
 ['Dining hall','dining'],['صالة طعام','dining'],['صالة الطعام','dining'],['هۆڵی نانخواردن','dining'],['Yemek salonu','dining'],['Salon','living'],['هۆڵ','living'],
 ['Entrance hall','corridor'],['هۆڵی چوونەژوور','corridor'],['Family dining','dining'],['Family room','living'],['Family hall','living'],
 // joining words: the part before decides
 ['Master bedroom with bathroom','bedroom'],['Master bedroom + bath','bedroom'],['غرفة نوم مع حمام','bedroom'],['ژووری نوستن لەگەڵ حەمام','bedroom'],['Yatak odası + banyo','bedroom'],
 ['Bedroom with balcony','bedroom'],['Bedroom balcony','balcony'],['Dining and living','dining'],['Living + kitchen','living'],['حمام غرفة النوم','bathroom'],['هۆڵ و چێشتخانە','living'],
 // pair rows
 ['Kitchen balcony','balcony'],['بالكون المطبخ','balcony'],['باڵکۆنی چێشتخانە','balcony'],['Mutfak balkonu','balcony'],
 ['Store under stairs','store'],['مخزن تحت الدرج','store'],['کۆگای ژێر پەیژە','store'],['Merdiven altı depo','store'],['Kitchen store','store'],['Staircase','stair'],['Store','store'],
 // word edges
 ['ژووری کارەبا','other'],['ژووری کار','office'],['ژووری کارکردن','office'],['هۆڵی چوونە ژوورەوە','corridor'],['غرفة الممرضات','other'],['ممر','corridor'],
 ['Nurse station','other'],['Nursery','bedroom'],['Storey void','other'],['WIC','store'],['W.C.','bathroom'],['Water closet','bathroom'],['Dust room','other'],['حمام سباحة','other'],['هەولێر','other'],
 // a hall that is no living room
 ['Meeting hall','other'],['Prayer hall','other'],['Spor salonu','other'],['صالة رياضية','other'],['هۆڵی کۆبوونەوە','other'],['Main hall','living'],
 // capitals and plain letters
 ['LIVING ROOM','living'],['KITCHEN','kitchen'],['GİRİŞ','corridor'],['KORİDOR','corridor'],['MERDİVEN','stair'],['OFİS','office'],['ÇAMAŞIR ODASI','store'],['Camasir odasi','store'],['Calisma odasi','office'],['Dus','bathroom'],
 // look-alike letters (Kurdish keyboard, ه for ة, no marks, plain Kurdish letters)
 ['مکتب','office'],['بالکون','balcony'],['لوبی','corridor'],['معیشة','living'],['توالیت','bathroom'],['شرفه','balcony'],['صاله','living'],['حمّام','bathroom'],
 ['چيشتخانه','kitchen'],['ژوری نوستن','bedroom'],['هول','living'],['الهول','living'],['كوگا','store'],['بالکۆن','balcony'],
 // words added after the second check
 ['Dinning room','dining'],['Kids room','bedroom'],["Children's room",'bedroom'],['Diwan','living'],['Saloon','living'],['Wash room','bathroom'],['Coridor','corridor'],
 ['صحيات','bathroom'],['طارمة','balcony'],['كليدور','corridor'],['غرفة منام','bedroom'],['غرفة الأطفال','bedroom'],['سلالم','stair'],['صالون','living'],
 ['ژووری منداڵان','bedroom'],['ژووری خواردن','dining'],['ژووری خوێندن','office'],['کتێبخانە','office'],['کۆریدۆر','corridor'],['مەخزەن','store'],['تەراس','balcony'],['دەستشۆر','bathroom'],['ساڵۆن','living'],
 // maid's room (designer's call: bedroom) and guest room (owner's answer)
 ['Maid room','bedroom'],["Maid's room",'bedroom'],['غرفة الخادمة','bedroom'],['ژووری کارەکەر','bedroom'],
 ['Guest room',guest(true)],['Guest',guest(true)],['غرفة الضيوف',guest(false)],['غرفة ضيوف',guest(false)],['ژووری میوان',guest(false)],['Misafir odası','living'],
 ['Guest bedroom','bedroom'],['Guest bathroom','bathroom'],['Misafir yatak odası','bedroom'],['ژووری نوستنی میوان','bedroom'],['میوانخانە','living']
];
let bad=0; for(const [n,e] of T){ const g=roomTypeOf(n,G); if(g!==e){ bad++; console.log('FAIL',n,'got',g,'want',e); } }
console.log('guest='+G,'rows',T.length,'failed',bad);
module.exports={T};
