// Read-only check of the paper's room-name statements against the reference rule (design321/final/roomrule.js).
const {roomTypeOf,fold}=require('../../final/roomrule.js');
const G=['living','bedroom','split'];
const show=(n)=>console.log(JSON.stringify(n).padEnd(44), G.map(g=>roomTypeOf(n,g).padEnd(9)).join(' | '));
console.log('name'.padEnd(44),'living    | bedroom   | split');
const groups={
 'paper: examples in the rule paragraph':['Master bathroom','Master bedroom with bathroom','صالة طعام','Kitchen','Kitchenette','kit'],
 'paper: question 5':['Guest room','غرفة الضيوف','ژووری میوان','Guest WC','Guest bedroom','misafir odası','Misafir odası','MİSAFİR ODASI','misafir','Guest','غرفة ضيوف','میوان','Guest bathroom','Guest toilet','غرفة نوم الضيوف','حمام الضيوف'],
 'paper: row 16 today-column names':['Building entrance','Guest WC','Master bathroom'],
 'paper: six rare names':['Bathroom lobby','WC lobby','Guest parking',"Cook's room",'Su deposu','ردهة المرضى'],
 'paper: small rules':['حمام','حمام سباحة','ممر','ممرض','غرفة الممرضات','ژووری کار','ژووری کارەبا','ژووری کارەکەر','هول','هۆڵ','هەولێر','الهول','خواردن','نانخواردن','ژووری نانخواردن','چوونە ژوور','چوونەژوور','duş','Dus','duşakabin','hol','Hol','holding','hall','Hall','Hallway','wic','WIC','wicker','work','Workshop','Work room','stor','Store','Storage','Storey','Story','First storey'],
 'paper: joining words':['Bedroom with balcony','Bedroom and bathroom','Bedroom + bath','Bedroom & bathroom','Bedroom / bathroom','غرفة نوم مع حمام','غرفة نوم و حمام','غرفة نوم وحمام','ژووری نوستن لەگەڵ حەمام','ژووری نوستن و حەمام','Yatak odası ve banyo','Yatak odası ile banyo','Living / Dining','Dining and living','Kitchen and dining','مطبخ وطعام','صالة وطعام','صالة و طعام','مطبخ و مخزن','Bath with WC','with bathroom','Room with bathroom','Room 1 with bathroom','غرفة مع حمام'],
 'design pair rows (not in the paper)':['Kitchen balcony','بالكون المطبخ','Store under stairs','مخزن تحت الدرج','Kitchen store','Understairs store','Balcony kitchen','Laundry kitchen','Kitchen pantry','Pantry','Staircase store'],
 'hall words with stop words':['Meeting hall','Prayer hall','Gym hall','Sport hall','صالة رياضية','صالة العرض','صالة اجتماعات','هۆڵی کۆبوونەوە','هۆڵی وەرزش','Multi-purpose hall','Wedding hall','Family meeting room','Guest meeting hall','Dining hall','صالة','صالون','Salon','Saloon','Family room','هۆڵی نانخواردن','Yemek salonu','Spor salonu'],
 'look-alike letters':['مكتب','مکتب','بالكون','بالکون','لوبي','لوبی','معيشة','معیشة','تواليت','توالیت','شرفه','صاله','هۆل','هول','باڵکون','بالکۆن','چيشتخانه','حمّام','سلّم','GİRİŞ','Giris','KORİDOR','MERDİVEN','ÇAMAŞIR ODASI','Camasir odasi'],
 'maid':["Maid's room",'Maid room','غرفة الخادمة','ژووری کارەکەر'],
 'common Iraqi names':['هول','الهول','كليدور','صحيات','مرافق صحية','طارمة','منام','غرفة منام','سلالم','غرفة الأطفال','ماستر','استقبال','مخزن','كراج','حديقة','مطبخ','غرفة نوم','غرفة نوم رئيسية','بيت الدرج','مدرج','غرفة التسليم','مسلم'],
};
for(const k in groups){ console.log('\n== '+k); groups[k].forEach(show); }
