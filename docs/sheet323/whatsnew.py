# The "What's new" list of 3.2.3 for the app, in its four languages. [[Label]] = a name as the app shows it; it is taken from the app's own dictionaries.
#   python3 whatsnew.py DICT DICT_TR          prints the finished texts and checks every name
#   python3 whatsnew.py DICT DICT_TR rows     prints the rows for dict.txt and dict_tr.txt and the RELEASES entry for features20.js
# First field: the points of check323/PLAN323.md a line speaks of. OPEN = must be checked against the finished builders' work before it goes in.
import sys,re,json
ITEMS=[
("",
 "🔁 Please close other open tabs of the app: they still run the old version.",
 "🔁 يرجى إغلاق صفحات التطبيق الأخرى المفتوحة: ما زالت تعمل بالإصدار القديم.",
 "🔁 تکایە پەڕە کراوەکانی تری ئەپەکە دابخە: هێشتا بە وەشانە کۆنەکە کار دەکەن.",
 "🔁 Lütfen uygulamanın açık olan diğer sekmelerini kapatın: hâlâ eski sürümle çalışıyorlar."),
("speed redraw",
 "⚡ Faster and calmer: the bill opens in about half the time, apartments and floors are copied and deleted several times faster, and a page keeps its place and what you are typing when something changes. If you choose another language, every word of the page changes.",
 "⚡ أسرع وأهدأ: يُفتح جدول الكميات في نحو نصف الوقت، ونسخ الشقق والطوابق وحذفها أسرع بعدة مرات، وتبقى الصفحة في مكانها مع ما تكتبه عندما يتغيّر شيء. وعند اختيار لغة أخرى تتغيّر كل كلمات الصفحة.",
 "⚡ خێراتر و ئارامتر: خشتەی بڕەکان نزیکەی بە نیوەی کات دەکرێتەوە، لەبەرگرتنەوە و سڕینەوەی شوقە و نهۆم چەند جار خێراترە، و کاتێک شتێک دەگۆڕێت پەڕەکە لە شوێنی خۆی دەمێنێتەوە و ئەوەی دەینووسیت ون نابێت. ئەگەر زمانێکی تر هەڵبژێریت، هەموو وشەکانی پەڕەکە دەگۆڕێن.",
 "⚡ Daha hızlı ve daha sakin: metraj cetveli yaklaşık yarı sürede açılır, daire ve katlar birkaç kat daha hızlı kopyalanır ve silinir; bir şey değiştiğinde sayfa yerinde kalır ve yazdığınız kaybolmaz. Başka bir dil seçtiğinizde sayfadaki bütün sözler değişir."),
("gate form_core A1 A2 A5 S2",
 "🔒 Safer: text, links and files from other people can never run as a program inside the app or its papers. Excel files, alerts and summaries show each person only what he may open in the app. Somebody you take out of the team is out after one or two minutes.",
 "🔒 أكثر أماناً: النصوص والروابط والملفات القادمة من الآخرين لا يمكن أن تعمل كبرنامج داخل التطبيق أو في أوراقه. وملفات Excel والتنبيهات والملخصات تعرض لكل شخص فقط ما يحق له فتحه في التطبيق. ومن تُخرجه من الفريق يُغلق التطبيق أمامه بعد دقيقة أو دقيقتين.",
 "🔒 پارێزراوتر: نووسین و بەستەر و فایلی کەسانی تر هەرگیز ناتوانن وەک بەرنامە لەناو ئەپەکە یان کاغەزەکانیدا کار بکەن. فایلی Excel و ئاگادارکردنەوە و کورتەکان بە هەر کەسێک تەنها ئەوە پیشان دەدەن کە مافی کردنەوەی لە ئەپەکەدا هەیە. ئەو کەسەی لە تیمەکە دەری دەکەیت، دوای یەک یان دوو خولەک ئەپەکەی لێ دادەخرێت.",
 "🔒 Daha güvenli: başkalarından gelen metin, bağlantı ve dosyalar uygulamanın içinde veya belgelerinde asla program olarak çalışamaz. Excel dosyaları, uyarılar ve özetler herkese yalnızca uygulamada açabildiği şeyleri gösterir. Ekipten çıkardığınız kişi bir iki dakika sonra dışarıda kalır."),
("NEWS copies D3 D4 D8",
 "👥 Two devices in one project: what somebody else changes, money too, appears on your page by itself. If you both change the same entry, the app tells you. The site phones never go back to an older state.",
 "👥 جهازان في مشروع واحد: ما يغيّره شخص آخر، حتى الأموال، يظهر في صفحتك تلقائياً. وإذا غيّرتما القيد نفسه يخبرك التطبيق بذلك. ولا تعود هواتف الموقع أبداً إلى حالة أقدم.",
 "👥 دوو ئامێر لە یەک پرۆژەدا: ئەوەی کەسێکی تر دەیگۆڕێت، پارەش، خۆکارانە لە پەڕەکەتدا دەردەکەوێت. ئەگەر هەردووکتان هەمان تۆمار بگۆڕن، ئەپەکە پێت دەڵێت. مۆبایلەکانی شوێنی کار هەرگیز ناگەڕێنەوە بۆ دۆخێکی کۆنتر.",
 "👥 Bir projede iki cihaz: başkasının yaptığı değişiklik, para kayıtları da, sayfanızda kendiliğinden görünür. Aynı kaydı ikiniz de değiştirirseniz uygulama bunu söyler. Şantiye telefonları hiçbir zaman eski bir duruma dönmez."),
("undo",
 "↩️ [[Undo]] now also knows what you did while the app was saving in the background.",
 "↩️ زر [[Undo]] يعرف الآن أيضاً ما فعلته أثناء حفظ التطبيق في الخلفية.",
 "↩️ [[Undo]] ئێستا ئەوەش دەزانێت کە کردووتە کاتێک ئەپەکە لە پشتەوە پاشەکەوتی دەکرد.",
 "↩️ [[Undo]] artık uygulama arka planda kaydederken yaptıklarınızı da bilir."),
("numbers K58 T5",
 "🔢 Number boxes read 12,5 and 1,200,000 and Arabic digits. A number that cannot be read turns red and is not saved. Forms say what is wrong, stay open and keep what you typed, and the browser asks before a half-filled one is lost.",
 "🔢 تقرأ خانات الأرقام 12,5 و1,200,000 والأرقام العربية. والرقم الذي لا يمكن قراءته يصبح أحمر ولا يُحفظ. وتقول النماذج ما الخطأ وتبقى مفتوحة وتحتفظ بما كتبته، ويسأل المتصفح قبل ضياع نموذج لم يكتمل.",
 "🔢 خانەی ژمارەکان 12,5 و 1,200,000 و ژمارەی عەرەبی دەخوێننەوە. ئەو ژمارەیەی ناخوێندرێتەوە سوور دەبێت و پاشەکەوت ناکرێت. فۆڕمەکان دەڵێن هەڵەکە چییە، بە کراوەیی دەمێننەوە و ئەوەی نووسیوتە دەیپارێزن، و وێبگەڕەکە دەپرسێت پێش ئەوەی فۆڕمێکی نیوەچڵ ون ببێت.",
 "🔢 Sayı kutuları 12,5 ile 1,200,000 yazımını ve Arap rakamlarını okur. Okunamayan sayı kırmızı olur ve kaydedilmez. Formlar neyin yanlış olduğunu söyler, açık kalır ve yazdıklarınızı korur; yarım kalan bir form kaybolmadan önce tarayıcı sorar."),
("office-1 office-3 K27 K29 blob",
 "🧾 If an invoice shows another amount than the purchase, the app asks whether to correct the purchase. It also asks about an unusual or missing price; a missing one is marked [[Price missing]]. Invoices and photos open again.",
 "🧾 إذا كان مبلغ الفاتورة مختلفاً عن مبلغ الشراء يسأل التطبيق هل تُصحَّح عملية الشراء. ويسأل أيضاً عن السعر الغريب أو الناقص، والناقص يحمل علامة [[Price missing]]. وتُفتح الفواتير والصور من جديد.",
 "🧾 ئەگەر بڕی فاتوورەکە جیاواز بێت لە بڕی کڕینەکە، ئەپەکە دەپرسێت ئایا کڕینەکە ڕاست بکرێتەوە. هەروەها لەبارەی نرخی نائاسایی یان نەنووسراو دەپرسێت، و ئەوەی نرخی نییە نیشانەی [[Price missing]]ی لەسەرە. فاتوورە و وێنەکان دووبارە دەکرێنەوە.",
 "🧾 Faturadaki tutar alımdakinden farklıysa uygulama alımın düzeltilip düzeltilmeyeceğini sorar. Alışılmadık veya boş bir fiyatı da sorar; fiyatı olmayan alım [[Price missing]] işaretini taşır. Faturalar ve fotoğraflar yeniden açılır."),
("OF-17 office-4 OF-21 OF-19 OF-16",
 "💰 A supplier payment can be deleted. Every deletion of money asks first with the name and the amount, and stands in the activity list. [[Other income]] no longer counts as money from the client.",
 "💰 يمكن حذف دفعة لمورد. كل حذف لمبلغ يسأل أولاً مع الاسم والمبلغ ويظهر في قائمة النشاط. ولم تعد [[Other income]] تُحسب كأموال من العميل.",
 "💰 پارەدانێک بە دابینکەر دەتوانرێت بسڕێتەوە. هەر سڕینەوەیەکی پارە سەرەتا بە ناو و بڕەوە دەپرسێت و لە لیستی چالاکیدا دەمێنێتەوە. [[Other income]] چیتر وەک پارەی کڕیار هەژمار ناکرێت.",
 "💰 Bir tedarikçi ödemesi silinebilir. Her para kaydının silinmesi önce adı ve tutarıyla sorulur ve etkinlik listesinde görünür. [[Other income]] artık işverenden gelen para sayılmaz."),
("OF-12 F21 office-2",
 "🚜 Machines and wages: every machine entry keeps the price of its day. For a new price the app asks: [[From today]] or [[Correct all days]]. A deduction is never more than what the worker owes.",
 "🚜 الآليات والأجور: يحتفظ كل قيد لآلية بسعر يومه. وعند تغيير السعر يسأل التطبيق: [[From today]] أم [[Correct all days]]. ولا يزيد الخصم أبداً عمّا على العامل من دين.",
 "🚜 ئامێر و کرێ: هەر تۆمارێکی ئامێر نرخی ڕۆژی خۆی دەهێڵێتەوە. بۆ نرخی نوێ ئەپەکە دەپرسێت: [[From today]] یان [[Correct all days]]. لێبڕین هەرگیز لەوە زیاتر نابێت کە کرێکارەکە قەرزارە.",
 "🚜 Makineler ve yevmiyeler: her makine kaydı kendi gününün fiyatını korur. Yeni bir fiyatta uygulama sorar: [[From today]] mı, [[Correct all days]] mı. Kesinti hiçbir zaman işçinin borcundan fazla olmaz."),
("site-1 site-2 site-6 iphone-2 site-3",
 "📱 Site phone: attendance and reports go to the right day, also after midnight. A delivery marked on two phones counts once, and a half-typed daily report is still there when the phone reloads the page.",
 "📱 هاتف الموقع: يُسجَّل الحضور والتقارير في اليوم الصحيح حتى بعد منتصف الليل. والتوريد الذي يُسجَّل على هاتفين يُحتسب مرة واحدة، والتقرير اليومي الذي لم يكتمل يبقى موجوداً عندما يعيد الهاتف تحميل الصفحة.",
 "📱 مۆبایلی شوێنی کار: ئامادەبوون و ڕاپۆرتەکان دەچنە ڕۆژی دروستی خۆیان، تەنانەت دوای نیوەشەویش. گەیاندنێک کە لە دوو مۆبایلەوە تۆمار بکرێت یەک جار هەژمار دەکرێت، و ڕاپۆرتی ڕۆژانەی نیوەچڵ هەر لەوێیە کاتێک مۆبایلەکە پەڕەکە دووبارە بار دەکاتەوە.",
 "📱 Şantiye telefonu: puantaj ve raporlar gece yarısından sonra da doğru güne yazılır. İki telefonda işaretlenen teslimat bir kez sayılır; yarım kalan günlük rapor, telefon sayfayı yeniden yüklediğinde yerindedir."),
("S3 S7 S5 T2 S1",
 "📦 If two people enter the same quantity of one delivery, the app asks whether it is another one. After a new site link, work that still waits on a phone can be sent to the new link. A percent box you leave empty changes nothing.",
 "📦 إذا أدخل شخصان الكمية نفسها لتوريد واحد، يسأل التطبيق هل هي كمية أخرى. وبعد رابط موقع جديد يمكن إرسال العمل الذي ما زال ينتظر على الهاتف إلى الرابط الجديد. وخانة النسبة التي تتركها فارغة لا تغيّر شيئاً.",
 "📦 ئەگەر دوو کەس هەمان بڕ بۆ یەک گەیاندن بنووسن، ئەپەکە دەپرسێت ئایا بڕێکی ترە. دوای بەستەرێکی نوێی شوێن، ئەو کارەی هێشتا لە مۆبایلێکدا چاوەڕێیە دەتوانرێت بۆ بەستەرە نوێیەکە بنێردرێت. خانەیەکی ڕێژە کە بە بەتاڵی بەجێی دەهێڵیت هیچ ناگۆڕێت.",
 "📦 İki kişi aynı teslimat için aynı miktarı girerse uygulama bunun başka bir teslimat olup olmadığını sorar. Yeni bir şantiye bağlantısından sonra telefonda hâlâ bekleyen iş yeni bağlantıya gönderilebilir. Boş bıraktığınız yüzde kutusu hiçbir şeyi değiştirmez."),
("SI-12 SI-18 SI-19 SI-8",
 "🔔 On the phone, your messages stand above every page: late tasks, answers to your questions, open defects, and a rejected report with the reason and [[Send again]].",
 "🔔 على الهاتف تظهر رسائلك فوق كل صفحة: المهام المتأخرة، والإجابات على أسئلتك، والعيوب المفتوحة، والتقرير المرفوض مع السبب وزر [[Send again]].",
 "🔔 لە مۆبایلدا پەیامەکانت لە سەرەوەی هەموو پەڕەیەکن: ئەرکە دواکەوتووەکان، وەڵامی پرسیارەکانت، کەموکوڕییە کراوەکان، و ڕاپۆرتی ڕەتکراوە لەگەڵ هۆکارەکەی و [[Send again]].",
 "🔔 Telefonda iletileriniz her sayfanın üstünde durur: geciken görevler, sorularınızın yanıtları, açık kusurlar ve nedeniyle birlikte reddedilen rapor ile [[Send again]]."),
("OF-15 SI-21 SI-5",
 "📅 Office: a certificate the client rejected stands first in the bell with his words. If a file has the name of an existing drawing, the app asks whether it is a new version. New projects plan their work in the order of building. A client who may only look can now open his link.",
 "📅 المكتب: الشهادة التي رفضها العميل تظهر أولاً في الجرس مع كلماته. وإذا كان لملف اسم مخطط موجود يسأل التطبيق هل هو نسخة جديدة. والمشاريع الجديدة ترتّب أعمالها حسب تسلسل البناء. والعميل الذي يمكنه الاطلاع فقط يستطيع الآن فتح رابطه.",
 "📅 ئۆفیس: ئەو بڕوانامەیەی کڕیار ڕەتی کردووەتەوە لە زەنگەکەدا لە سەرەوەی هەموویانە لەگەڵ قسەکانی خۆی. ئەگەر فایلێک ناوی نەخشەیەکی هەبووی هەبێت، ئەپەکە دەپرسێت ئایا وەشانێکی نوێیە. پرۆژە نوێیەکان کارەکانیان بە ڕیزی بیناسازی ڕێک دەخەن. کڕیارێک کە تەنها دەتوانێت ببینێت، ئێستا دەتوانێت بەستەرەکەی بکاتەوە.",
 "📅 Ofis: işverenin reddettiği hakediş, onun sözleriyle birlikte zilde en üstte durur. Bir dosya var olan bir çizimin adını taşıyorsa uygulama bunun yeni bir sürüm olup olmadığını sorar. Yeni projeler işlerini yapım sırasına göre planlar. Yalnızca görüntüleyebilen işveren artık bağlantısını açabilir."),
("SI-9 SI-22 OF-14 site-7",
 "✅ Tasks can be given to everyone who uses the site app. A task without a trade has its own percent and, in the office, a [[Done]] button. Without a start date the app shows no finish date. New job in the team: [[Foreman]].",
 "✅ يمكن إسناد المهام إلى كل من يستخدم تطبيق الموقع. وللمهمة التي ليس لها اختصاص نسبتها الخاصة، وفي المكتب زر [[Done]]. ومن دون تاريخ بدء لا يعرض التطبيق تاريخ انتهاء. وظيفة جديدة في الفريق: [[Foreman]].",
 "✅ ئەرک دەتوانرێت بە هەموو ئەوانە بدرێت کە ئەپی شوێنی کار بەکار دەهێنن. ئەرکێک کە پیشەی بۆ دیاری نەکراوە ڕێژەی خۆی هەیە و لە ئۆفیسیش دوگمەی [[Done]]. بەبێ بەرواری دەستپێکردن ئەپەکە بەرواری کۆتایی پیشان نادات. کارێکی نوێ لە تیمەکەدا: [[Foreman]].",
 "✅ Görevler şantiye uygulamasını kullanan herkese verilebilir. İş kalemi olmayan bir görevin kendi yüzdesi, ofiste de [[Done]] düğmesi vardır. Başlangıç tarihi yoksa uygulama bitiş tarihi göstermez. Ekipte yeni bir unvan: [[Foreman]]."),
("limits-4 corners-5 limits-3 corners-8 corners-6 corners-7 limits-5 X15 X17 X18",
 "📥 Excel files: amounts like 1.500.000, 250,000 IQD or $5,000 come in with the right amount and currency. Every sheet of a file can be chosen, in every language. Rows that are not clear and columns that are not used are shown, not guessed. [[Undo import]] keeps workers who have days or money.",
 "📥 ملفات Excel: تُقرأ مبالغ مثل 1.500.000 أو 250,000 IQD أو $5,000 بالمبلغ والعملة الصحيحين. ويمكن اختيار كل ورقة في الملف بكل اللغات. والصفوف غير الواضحة والأعمدة غير المستخدمة تُعرض ولا تُخمَّن. ويُبقي [[Undo import]] العمال الذين لديهم أيام أو مبالغ.",
 "📥 فایلەکانی Excel: بڕی وەک 1.500.000 یان 250,000 IQD یان $5,000 بە بڕ و دراوی دروستەوە دێنە ژوورەوە. هەموو شیتێکی فایلەکە بە هەموو زمانێک هەڵدەبژێردرێت. ڕیزە ناڕوونەکان و ستوونە بەکارنەهاتووەکان پیشان دەدرێن و مەزەندە ناکرێن. [[Undo import]] ئەو کرێکارانە دەهێڵێتەوە کە ڕۆژ یان پارەیان هەیە.",
 "📥 Excel dosyaları: 1.500.000, 250,000 IQD veya $5,000 gibi tutarlar doğru tutar ve para birimiyle alınır. Dosyanın her sayfası her dilde seçilebilir. Açık olmayan satırlar ve kullanılmayan sütunlar tahmin edilmez, gösterilir. [[Undo import]] günü veya parası olan işçileri korur."),
("F33 limits-7 plan-5",
 "🏢 [[Expand repeats]] and every copy are complete or not there at all. If the connection breaks, the total stays right, and [[Finish it]] goes on where it stopped.",
 "🏢 [[Expand repeats]] وكل نسخة إما أن تكتمل أو لا تبقى أصلاً. وإذا انقطع الاتصال يبقى المجموع صحيحاً، وزر [[Finish it]] يتابع من حيث توقف.",
 "🏢 [[Expand repeats]] و هەموو لەبەرگرتنەوەیەک یان تەواو دەبێت یان هیچی لێ نامێنێتەوە. ئەگەر هێڵ پچڕا، کۆی گشتی ڕاست دەمێنێتەوە و [[Finish it]] لەو شوێنەوە بەردەوام دەبێت کە وەستاوە.",
 "🏢 [[Expand repeats]] ve her kopya ya eksiksiz olur ya da hiç kalmaz. Bağlantı koparsa toplam doğru kalır ve [[Finish it]] kaldığı yerden sürer."),
("corners-1 corners-2 corners-3 corners-4 corners-10",
 "🧮 Calculators: m² and m³ are squares and cubes, trying another material keeps your measurements, and above 63 A on one phase the app tells you to ask an electrical engineer.",
 "🧮 الحاسبات: يُحسب m² وm³ كمربع ومكعب، وتجربة مادة أخرى تحتفظ بقياساتك، وفوق 63 أمبير على فاز واحد يطلب منك التطبيق سؤال مهندس كهرباء.",
 "🧮 ژمێرەرەکان: m² و m³ وەک چوارگۆشە و سێجا هەژمار دەکرێن، تاقیکردنەوەی کەرەستەیەکی تر پێوانەکانت دەپارێزێت، و لە سەرووی 63 ئەمپێر لەسەر یەک فاز ئەپەکە دەڵێت پرس بە ئەندازیاری کارەبا بکە.",
 "🧮 Hesaplayıcılar: m² ve m³ kare ve küp olarak hesaplanır, başka bir malzeme denemek ölçülerinizi korur ve tek fazda 63 A üzerinde uygulama bir elektrik mühendisine danışmanızı söyler."),
("plan-1 plan-2 plan-5 plan-6 plan-7 F6 K37 K41 K36 P2 P5",
 "🧱 Plans: a wall you move can no longer open or overlap a room, a wall drawn on a wall adds only the new piece, doors and windows must fit their wall and stay when you join two rooms, and a copied floor keeps its walls.",
 "🧱 المخططات: لم يعد نقل جدار يفتح غرفة أو يجعل غرفتين تتداخلان، والجدار المرسوم فوق جدار يضيف الجزء الجديد فقط، ويجب أن تناسب الأبواب والشبابيك جدرانها وتبقى عند دمج غرفتين، والطابق المنسوخ يحتفظ بجدرانه.",
 "🧱 نەخشەکان: گواستنەوەی دیوارێک چیتر ژوورێک ناکاتەوە و ژوورەکان ناخاتە سەر یەک، دیوارێک کە لەسەر دیوارێکی تر بکێشرێت تەنها بەشە نوێیەکەی زیاد دەکات، دەرگا و پەنجەرەکان دەبێت لە دیوارەکەیان جێیان ببێتەوە و لە کاتی یەکخستنی دوو ژووردا دەمێننەوە، و نهۆمی لەبەرگیراوە دیوارەکانی خۆی دەهێڵێتەوە.",
 "🧱 Planlar: bir duvarı taşımak artık odayı açık bırakmaz veya odaları üst üste getirmez, duvar üstüne çizilen duvar yalnızca yeni parçayı ekler, kapı ve pencereler duvarına sığmalıdır ve iki oda birleştirildiğinde kalır, kopyalanan kat duvarlarını korur."),
("K45 K47 K49 K50 K51 K62 P3 P4",
 "🏗️ Revit files: a failed import leaves nothing behind. Round walls keep their curve, walls count with their own heights, and an open side between two rooms is not counted as a wall. Shafts and walls that run through two levels are listed before you import.",
 "🏗️ ملفات Revit: الاستيراد الفاشل لا يترك شيئاً. وتحتفظ الجدران الدائرية بانحنائها، وتُحسب الجدران بارتفاعاتها الفعلية، ولا يُحسب الجانب المفتوح بين غرفتين كجدار. وتُذكر الفتحات والجدران الممتدة عبر طابقين قبل الاستيراد.",
 "🏗️ فایلەکانی Revit: هێنانێکی سەرنەکەوتوو هیچ شتێک بەجێ ناهێڵێت. دیوارە کەوانەییەکان کەوانەی خۆیان دەهێڵنەوە، دیوارەکان بە بەرزیی خۆیان هەژمار دەکرێن، و لای کراوەی نێوان دوو ژوور وەک دیوار هەژمار ناکرێت. ئەو کون و دیوارانەی بە دوو نهۆمدا دەڕۆن پێش هێنان لیست دەکرێن.",
 "🏗️ Revit dosyaları: başarısız bir içe aktarma geride hiçbir şey bırakmaz. Yuvarlak duvarlar eğrisini korur, duvarlar kendi yükseklikleriyle hesaplanır ve iki oda arasındaki açık kenar duvar sayılmaz. Şaftlar ve iki kat boyunca süren duvarlar aktarmadan önce listelenir."),
]
Q={'en':'“%s”','ar':'«%s»','ckb':'«%s»','tr':'“%s”'}
def load(d,tr):
    W={}
    for l in open(d,encoding='utf8'):
        p=l.rstrip('\n').split('|')
        if len(p)>2: W[p[0].strip()]={'en':p[0].strip(),'ar':p[1].strip(),'ckb':p[2].strip()}
    for l in open(tr,encoding='utf8'):
        p=l.rstrip('\n').split('|')
        if len(p)>1: W.setdefault(p[0].strip(),{'en':p[0].strip()})['tr']=p[1].strip()
    return W
def texts(d,tr):
    W=load(d,tr); miss=set(); out=[]
    for it in ITEMS:
        r={}
        for i,k in enumerate(['en','ar','ckb','tr'],1):
            def f(m):
                w=W.get(m.group(1),{}).get(k)
                if not w: miss.add((m.group(1),k)); w=m.group(1)
                return Q[k]%w
            r[k]=re.sub(r'\[\[(.+?)\]\]',f,it[i]); assert '|' not in r[k]
            assert sorted(re.findall(r'\[\[(.+?)\]\]',it[i]))==sorted(re.findall(r'\[\[(.+?)\]\]',it[1])),('names differ',it[1][:40],k)
            assert r[k].split(' ')[0]==it[1].split(' ')[0],('another picture',it[1][:40],k)
        out.append(r)
    return out,miss
if __name__=='__main__':
    T,miss=texts(sys.argv[1],sys.argv[2]); left=[i[0] for i in ITEMS if i[0].startswith('OPEN')]
    if len(sys.argv)>3:
        assert not left,('still open',left)
        print('== dict.txt'); [print('|'.join([r['en'],r['ar'],r['ckb']])) for r in T]
        print('== dict_tr.txt'); [print('|'.join([r['en'],r['tr']])) for r in T]
        print('== features20.js'); print('{v:32.3,items:'+json.dumps([r['en'] for r in T],ensure_ascii=False)+'},')
    else:
        for r in T: print(*(r[k] for k in ['en','ar','ckb','tr']),sep='\n   ')
    print('lines:',len(T),'| open:',left,'| names not in the dictionaries yet:',sorted(miss),'| longest line:',max(len(r['en']) for r in T))
