# The "What's new" list of 3.2.2 for the app, in its four languages. [[Label]] = a name as the app shows it; it is taken from the app's own dictionaries.
#   python3 whatsnew.py DICT DICT_TR          prints the finished texts and checks every name
#   python3 whatsnew.py DICT DICT_TR rows     prints the rows for dict.txt and dict_tr.txt and the RELEASES entry for features20.js
# The first field names the repairs each line speaks of: all 48 must be named (checked below). Check every line against design322/COLLECTED.md before it goes in.
import sys,re,json
ITEMS=[
("",
 "🔁 Please close other open tabs of the app: they still run the old version.",
 "🔁 يرجى إغلاق صفحات التطبيق الأخرى المفتوحة: ما زالت تعمل بالإصدار القديم.",
 "🔁 تکایە پەڕە کراوەکانی تری ئەپەکە دابخە: هێشتا بە وەشانە کۆنەکە کار دەکەن.",
 "🔁 Lütfen uygulamanın açık olan diğer sekmelerini kapatın: hâlâ eski sürümle çalışıyorlar."),
("8 6 5 3 1 NC-2 NC-3 NC-4 C2-1",
 "📶 Nothing you enter gets lost: work without signal waits on your device and is sent in order, also with two tabs open. A refused change stands under [[Not saved]] with the reason.",
 "📶 لا يضيع شيء مما تدخله: العمل دون إشارة ينتظر على جهازك ويُرسل بالترتيب، حتى لو كان التطبيق مفتوحاً في صفحتين. والتغيير المرفوض يظهر تحت [[Not saved]] مع السبب.",
 "📶 هیچ شتێک کە دەینووسیت ون نابێت: کاری بەبێ هێڵ لەسەر ئامێرەکەت چاوەڕێ دەکات و بە ڕیزبەندی دەنێردرێت، تەنانەت ئەگەر ئەپەکە لە دوو پەڕەشدا کرابێتەوە. گۆڕانکاریی ڕەتکراوە لە ژێر [[Not saved]] لەگەڵ هۆکارەکەی دەردەکەوێت.",
 "📶 Girdiğiniz hiçbir şey kaybolmaz: sinyal yokken yaptığınız iş cihazınızda bekler ve sırayla gönderilir, iki sekme açık olsa bile. Reddedilen değişiklik, nedeniyle birlikte [[Not saved]] altında durur."),
("OF-1 SI-2",
 "🔏 Your first payment certificate fixes the contract. Later changes to rooms, prices or profit no longer change the contract or a certificate you issued.",
 "🔏 شهادة الدفع الأولى تثبّت العقد. التغييرات اللاحقة في الغرف أو الأسعار أو الربح لم تعد تغيّر العقد ولا شهادة أصدرتها.",
 "🔏 یەکەم بڕوانامەی پارەدان گرێبەستەکە جێگیر دەکات. گۆڕانکارییەکانی دواتری ژوور و نرخ و قازانج چیتر نە گرێبەستەکە و نە بڕوانامە دەرکراوەکانت ناگۆڕن.",
 "🔏 İlk hakediş sözleşmeyi sabitler. Odalarda, fiyatlarda veya kârda sonradan yapılan değişiklikler artık ne sözleşmeyi ne de düzenlenmiş bir hakedişi değiştirir."),
("OF-2 OF-3 OF-7 OF-4 OF-5 31",
 "🧾 Certificates: the advance, the penalties and the tax stay from one to the next, part payments show what is still owed, and work taken out of the contract is no longer billed.",
 "🧾 الشهادات: تبقى السلفة والغرامات والضريبة من شهادة إلى التي بعدها، وتُظهر الدفعات الجزئية ما بقي، ولم تعد الأعمال المحذوفة من العقد تُحتسب.",
 "🧾 بڕوانامەکان: پێشەکی و سزا و باج لە یەکێکەوە بۆ ئەوی دوای دەمێننەوە، پارەدانی بەشی پیشان دەدات چەند ماوە، و کارێک کە لە گرێبەستەکە دەرهێنراوە چیتر هەژمار ناکرێت.",
 "🧾 Hakedişler: avans, cezalar ve vergi bir sonrakine taşınır, kısmi ödemeler kalan borcu gösterir ve sözleşmeden çıkarılan iş artık hesaba girmez."),
("OF-8 SI-7",
 "✍️ A variation the client approved goes back to him when you change it, and he can approve a corrected one after he refused it.",
 "✍️ الأمر التغييري الذي وافق عليه العميل يعود إليه إذا غيّرته، ويمكنه الموافقة على أمر مصحّح بعد أن رفضه.",
 "✍️ گۆڕانکارییەک کە کڕیارەکە پەسەندی کردووە، ئەگەر بیگۆڕیت دەگەڕێتەوە بۆ لای، و دەتوانێت دوای ڕەتکردنەوە گۆڕانکارییە ڕاستکراوەکە پەسەند بکات.",
 "✍️ İşverenin onayladığı bir değişiklik emrini değiştirirseniz yeniden ona gider; reddettiği bir değişiklik emrinin düzeltilmiş halini de onaylayabilir."),
("23 OF-9 OF-6",
 "💱 A debt in dollars can be paid in dinars, and the other way round, at the rate you enter. Correct a wrong rate with [[Change rate]]. Changing a project's currencies now misses nothing.",
 "💱 يمكن دفع دين بالدولار بالدينار والعكس، بالسعر الذي تدخله. صحّح السعر الخاطئ بزر [[Change rate]]. وتغيير عملات المشروع يشمل الآن كل المبالغ.",
 "💱 قەرزی دۆلار دەتوانرێت بە دینار بدرێتەوە و بە پێچەوانەشەوە، بەو نرخەی کە دەینووسیت. نرخی هەڵە بە [[Change rate]] ڕاست بکەرەوە. گۆڕینی دراوەکانی پرۆژە ئێستا هەموو بڕەکان دەگرێتەوە.",
 "💱 Dolar borcu dinarla, dinar borcu dolarla, girdiğiniz kurdan ödenebilir. Yanlış kuru [[Change rate]] ile düzeltin. Projenin para birimlerini değiştirmek artık tüm tutarları kapsar."),
("12 OF-10 OF-11",
 "👷 Workers who left stay on the payroll until they are paid. If days are added after a week was paid, press [[Pay the difference]].",
 "👷 العمال الذين تركوا العمل يبقون في كشف الرواتب إلى أن يُدفع لهم. وإذا أُضيفت أيام بعد دفع الأسبوع فاضغط [[Pay the difference]].",
 "👷 ئەو کرێکارانەی ڕۆیشتوون لە لیستی مووچەدا دەمێننەوە تا پارەیان دەدرێت. ئەگەر دوای پارەدانی هەفتەیەک ڕۆژی بۆ زیاد کرا، [[Pay the difference]] دابگرە.",
 "👷 Ayrılan işçiler ödemeleri yapılana kadar bordroda kalır. Ödenmiş bir haftaya sonradan gün eklenirse [[Pay the difference]] düğmesine basın."),
("SI-6 SI-1",
 "🏗️ On site: a daily report can be corrected or withdrawn for 3 days, concrete is asked for once (ready-mix or mixed on site), and a new site link takes all site records along.",
 "🏗️ في الموقع: يمكن تصحيح التقرير اليومي أو سحبه خلال 3 أيام، وتُطلب الخرسانة مرة واحدة (جاهزة أو بخلط في الموقع)، ورابط الموقع الجديد ينقل معه كل سجلات الموقع.",
 "🏗️ لە شوێنی کار: ڕاپۆرتی ڕۆژانە تا 3 ڕۆژ ڕاست دەکرێتەوە یان دەکشێنرێتەوە، کۆنکریت یەک جار داوا دەکرێت (ئامادە یان تێکەڵکراو لە شوێنی کار)، و بەستەری نوێی شوێنی کار هەموو تۆمارەکان لەگەڵ خۆی دەبات.",
 "🏗️ Şantiyede: günlük rapor 3 gün içinde düzeltilebilir veya geri çekilebilir, beton bir kez istenir (hazır veya şantiyede karışım) ve yeni saha bağlantısı tüm saha kayıtlarını yanında götürür."),
("SI-4 13",
 "📊 Progress and the site's lists of materials count repeated apartments as often as they are built. The progress figure can drop once, for the client too.",
 "📊 نسبة الإنجاز وقوائم المواد في الموقع تحتسب الشقق المتكررة بعدد مرات بنائها. قد تنخفض نسبة الإنجاز مرة واحدة، لدى العميل أيضاً.",
 "📊 پێشکەوتن و لیستی کەرەستەکانی شوێنی کار شوقەی دووبارە بەو ژمارەیە هەژمار دەکەن کە دروست دەکرێت. ڕەنگە ڕێژەی پێشکەوتن یەک جار دابەزێت، لای کڕیارەکەش.",
 "📊 İlerleme ve şantiyenin malzeme listeleri, tekrarlanan daireleri yapıldıkları sayı kadar sayar. İlerleme yüzdesi bir kez düşebilir, işverende de."),
("10 24 11 22",
 "📄 [[Tender document]]: quantity × rate gives the amount on every line, and the client sees the final price only. The Excel bill is for inside the company.",
 "📄 [[Tender document]]: الكمية × السعر يساوي المبلغ في كل سطر، ويرى العميل السعر النهائي فقط. جدول إكسل للاستخدام داخل الشركة.",
 "📄 [[Tender document]]: لە هەموو دێڕێکدا بڕ × نرخ دەکاتە بڕی پارەکە، و کڕیار تەنها نرخی کۆتایی دەبینێت. خشتەی ئێکسڵ بۆ ناو کۆمپانیایە.",
 "📄 [[Tender document]]: her satırda miktar × birim fiyat tutarı verir ve işveren yalnızca son fiyatı görür. Excel metrajı şirket içi kullanım içindir."),
("35 38 39 46 57",
 "🧱 Plans: rooms keep their size, doors and windows stay on their walls, and on a phone one slide no longer moves a wall. Press [[Edit]] once on each plan changed in version 3.2: the app repairs it.",
 "🧱 المخططات: تحافظ الغرف على قياساتها، وتبقى الأبواب والشبابيك على جدرانها، ولم تعد حركة إصبع واحدة على الهاتف تنقل جداراً. اضغط [[Edit]] مرة واحدة في كل مخطط عُدّل في الإصدار 3.2 ليصلحه التطبيق.",
 "🧱 نەخشەکان: ژوورەکان قەبارەی خۆیان دەپارێزن، دەرگا و پەنجەرەکان لەسەر دیوارەکانیان دەمێننەوە، و لە مۆبایلدا یەک جووڵەی پەنجە چیتر دیوار ناجوڵێنێت. لە هەر نەخشەیەکدا کە لە وەشانی 3.2 گۆڕدراوە یەک جار [[Edit]] دابگرە، تا ئەپەکە چاکی بکاتەوە.",
 "🧱 Planlar: odalar ölçülerini korur, kapı ve pencereler duvarlarında kalır ve telefonda tek bir kaydırma artık duvarı oynatmaz. 3.2 sürümünde değiştirilen her planda bir kez [[Edit]] düğmesine basın; uygulama planı onarır."),
("43 40",
 "📏 New projects measure walls along their centre lines. Older projects keep their rule until the manager changes it in [[Wall settings]]. The walls of a floor with a duplicated apartment count again.",
 "📏 تقيس المشاريع الجديدة الجدران على خط المحور. وتحتفظ المشاريع السابقة بقاعدتها حتى يغيّرها المدير في [[Wall settings]]. وتُحتسب من جديد جدران الطابق الذي نُسخت فيه شقة.",
 "📏 پرۆژە نوێیەکان دیوارەکان بە هێڵی ناوەند دەپێون. پرۆژە کۆنەکان ڕێسای خۆیان دەهێڵنەوە تا بەڕێوەبەر لە [[Wall settings]] دەیگۆڕێت. دیوارەکانی ئەو نهۆمەی شوقەیەکی تێدا لەبەرگیراوەتەوە دووبارە هەژمار دەکرێن.",
 "📏 Yeni projeler duvarları eksen çizgisinden ölçer. Eski projeler, yönetici [[Wall settings]] penceresinde değiştirene kadar kendi kuralını korur. İçinde bir dairesi çoğaltılmış katın duvarları yeniden sayılır."),
("17 70 26 16 54 18 25",
 "🔢 Numbers, dates and exchange rates look the same on every phone, late work is called [[Late]] everywhere, and room names are read in Arabic, Kurdish and Turkish too.",
 "🔢 الأرقام والتواريخ وأسعار الصرف بالشكل نفسه على كل هاتف، والعمل المتأخر يحمل كلمة [[Late]] في كل مكان، وتُقرأ أسماء الغرف بالعربية والكردية والتركية أيضاً.",
 "🔢 ژمارە و بەروار و نرخی ئاڵوگۆڕەکان لە هەموو مۆبایلێکدا وەک یەکن، کاری دواکەوتوو لە هەموو شوێنێک وشەی [[Late]]ی لەسەرە، و ناوی ژوورەکان بە عەرەبی و کوردی و تورکیش دەخوێندرێنەوە.",
 "🔢 Sayılar, tarihler ve döviz kurları her telefonda aynı görünür, geciken iş her yerde [[Late]] adını taşır, oda adları Arapça, Kürtçe ve Türkçe de okunur."),
("",
 "⚡ Large projects open many times faster, and the app also opens when its Excel part cannot be loaded.",
 "⚡ تفتح المشاريع الكبيرة أسرع بكثير، ويفتح التطبيق حتى لو تعذّر تحميل جزء Excel.",
 "⚡ پرۆژە گەورەکان زۆر خێراتر دەکرێنەوە، و ئەپەکە دەکرێتەوە تەنانەت ئەگەر بەشی Excel بار نەبێت.",
 "⚡ Büyük projeler çok daha hızlı açılır; Excel bölümü yüklenemese bile uygulama açılır."),
("30 20 NC-1",
 "🔒 Money on [[My projects]] is shown only to people who may see it, a person you remove from a team sees nothing of the project, and a link you close stays closed.",
 "🔒 لا تظهر المبالغ في [[My projects]] إلا لمن يحق له رؤيتها، ومن تحذفه من الفريق لا يرى شيئاً من المشروع، والرابط الذي تغلقه يبقى مغلقاً.",
 "🔒 پارە لە [[My projects]] تەنها پیشانی ئەوانە دەدرێت کە مۆڵەتی بینینیان هەیە، ئەوەی لە تیم لای دەبەیت هیچ شتێکی پرۆژەکە نابینێت، و ئەو بەستەرەی دایدەخەیت بە داخراوی دەمێنێتەوە.",
 "🔒 [[My projects]] sayfasındaki tutarları yalnızca görme izni olanlar görür; ekipten çıkardığınız kişi projeden hiçbir şey görmez; kapattığınız bağlantı kapalı kalır."),
]
ALL="1 3 5 6 8 10 11 12 13 16 17 18 20 22 23 24 25 26 30 31 35 38 39 40 43 46 54 57 70 OF-1 OF-2 OF-3 OF-4 OF-5 OF-6 OF-7 OF-8 OF-9 OF-10 SI-1 SI-4 SI-6 SI-7 NC-1 NC-2 NC-3 NC-4 C2-1".split()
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
    named=set(' '.join(i[0] for i in ITEMS).split()); lost=[x for x in ALL if x not in named]; assert len(ALL)==48
    T,miss=texts(sys.argv[1],sys.argv[2])
    if len(sys.argv)>3:
        print('== dict.txt'); [print('|'.join([r['en'],r['ar'],r['ckb']])) for r in T]
        print('== dict_tr.txt'); [print('|'.join([r['en'],r['tr']])) for r in T]
        print('== features20.js'); print('{v:32.2,items:'+json.dumps([r['en'] for r in T],ensure_ascii=False)+'},')
    else:
        for r in T: print(*(r[k] for k in ['en','ar','ckb','tr']),sep='\n   ')
    print('repairs not named:',lost,'| names not in the dictionaries yet:',sorted(miss),'| longest line:',max(len(r['en']) for r in T))
