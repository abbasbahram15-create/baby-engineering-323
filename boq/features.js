/* ============================================================
   ACCOUNTS — every user signs up once (name, username, age, terms)
   ============================================================ */
const TERMS_VERSION = 2;
const TERMS = {
en:`<h4>B.A.B.Y Engineering — Terms &amp; Agreement</h4>
<p class='t-upd'>Version 2 · updated November 2026</p>
<p><b>1. Who we are.</b> B.A.B.Y Engineering ("the app") is a quantity takeoff and cost estimating tool created and owned by Bawar Abbas and operated under the name B.A.B.Y Engineering, Iraq ("we"). By creating an account you agree to these terms.</p>
<p><b>2. Your account.</b> You must give your real name and age and keep your username to yourself. You are responsible for everything done under your account. One account per person.</p>
<p><b>3. Your data.</b> Your projects, rates and drawings belong to you. They are private to you, except that the app administrator can view all accounts and projects to run, support and protect the service.</p>
<p><b>4. Sharing.</b> When you share a project you choose who receives the link. Anyone holding a view link can see that project; anyone holding a team invite link can edit it. Stop sharing or reset the link to remove access.</p>
<p><b>5. Confidentiality.</b> You must not copy, screenshot, record, export or pass on projects shared with you without the owner's written permission. Every screen carries a watermark with your username to trace leaks.</p>
<p><b>6. Estimates only.</b> Quantities, consumption figures, prices and AI-read dimensions are estimates. Check them before using them for tenders, contracts, payments or purchasing. B.A.B.Y Engineering is not liable for losses caused by errors in estimates.</p>
<p><b>7. Acceptable use.</b> Do not misuse the app, attempt to access other users' data, or use it for anything unlawful.</p>
<p><b>8. Ownership of the app.</b> The app is the product and exclusive property of Bawar Abbas. Its code, design, screens, texts, translations, material catalogue, calculation methods, AI instructions, user guides, and the name and logo “B.A.B.Y Engineering” belong to Bawar Abbas and are protected by copyright and other intellectual property laws. All rights are reserved. You receive only a personal right, which you cannot transfer, to use the app for your own projects and for the projects you are invited to. You do not own any part of the app, and no one may take, claim, copy or sell the app, or any part of it, as their own.</p>
<p><b>9. No copying.</b> You must not do any of the following, or help anyone else to do them:</p>
<ul>
<li>copy, download, save, extract or reproduce the app's code, design, screens, texts, catalogue or AI instructions, in whole or in part;</li>
<li>reverse-engineer, decompile, unscramble or modify the app's code;</li>
<li>build, publish, sell or offer an app, website or service that copies or imitates the app, its screens or the way it works;</li>
<li>use the name, logo or watermark “B.A.B.Y Engineering”, or anything confusingly similar, for another product;</li>
<li>remove or hide the watermark, the copyright notice or these terms;</li>
<li>sell, rent, lend or give access to the app itself to others, except the people you add to your own projects;</li>
<li>paste, upload or give the app's code, screens, texts or documents to any AI tool or chatbot (for example ChatGPT, Claude, Gemini or Copilot) to analyse, explain, unscramble, copy, rebuild or imitate the app. Using the AI features built into the app, as intended, is allowed;</li>
<li>use bots, scrapers, AI agents or other automated tools to read or copy the app, or use the app or any of its content to train or improve an AI model.</li>
</ul>
<p><b>10. Suspension and legal action.</b> If these terms are broken we may suspend or remove the account at once, without notice, and take legal action to stop the copying and to claim compensation for the damage.</p>
<p><b>11. Changes.</b> We may update these terms; you will be asked to accept the new version before continuing.</p>
<p><b>12. Law.</b> These terms are governed by the laws of the Republic of Iraq, and disputes fall under the jurisdiction of the Iraqi courts.</p>`,
ar:`<h4>B.A.B.Y Engineering — الشروط والاتفاقية</h4>
<p class='t-upd'>الإصدار 2 · حُدّثت في تشرين الثاني 2026</p>
<p><b>1. من نحن.</b> B.A.B.Y Engineering ("التطبيق") أداة لحساب الكميات وتقدير الكلف أنشأها ويملكها Bawar Abbas وتُدار باسم B.A.B.Y Engineering، العراق («نحن»). بإنشائك حساباً فإنك توافق على هذه الشروط.</p>
<p><b>2. حسابك.</b> يجب أن تُدخل اسمك وعمرك الحقيقيين وأن تحافظ على اسم المستخدم الخاص بك. أنت مسؤول عن كل ما يتم من خلال حسابك. حساب واحد لكل شخص.</p>
<p><b>3. بياناتك.</b> مشاريعك وأسعارك ومخططاتك ملك لك وهي خاصة بك، باستثناء أن مدير التطبيق يمكنه الاطلاع على جميع الحسابات والمشاريع لتشغيل الخدمة ودعمها وحمايتها.</p>
<p><b>4. المشاركة.</b> عند مشاركة مشروع فأنت تختار من يستلم الرابط. من يملك رابط العرض يمكنه رؤية ذلك المشروع، ومن يملك رابط دعوة الفريق يمكنه تعديله. أوقف المشاركة أو أعد إنشاء الرابط لإزالة الصلاحية.</p>
<p><b>5. السرية.</b> يُمنع نسخ المشاريع المُشارَكة معك أو تصويرها أو تسجيلها أو تصديرها أو نقلها دون إذن كتابي من مالكها. كل شاشة تحمل علامة مائية باسم المستخدم لتتبع أي تسريب.</p>
<p><b>6. تقديرات فقط.</b> الكميات ومعدلات الاستهلاك والأسعار والأبعاد المقروءة بالذكاء الاصطناعي هي تقديرات. تحقق منها قبل استخدامها في المناقصات أو العقود أو الدفعات أو الشراء. لا تتحمل B.A.B.Y Engineering مسؤولية أي خسائر ناتجة عن أخطاء في التقديرات.</p>
<p><b>7. الاستخدام المقبول.</b> لا تُسئ استخدام التطبيق ولا تحاول الوصول إلى بيانات مستخدمين آخرين ولا تستخدمه لأي غرض غير قانوني.</p>
<p><b>8. ملكية التطبيق.</b> التطبيق منتَج وملكية حصرية لـ Bawar Abbas. شفرته وتصميمه وشاشاته ونصوصه وترجماته وقائمة المواد وطرق الحساب وتعليمات الذكاء الاصطناعي وأدلة المستخدم والاسم والشعار «B.A.B.Y Engineering» كلها ملك لـ Bawar Abbas ومحمية بقوانين حق المؤلف والملكية الفكرية. جميع الحقوق محفوظة. تحصل فقط على حق شخصي غير قابل للنقل في استخدام التطبيق لمشاريعك وللمشاريع التي تُدعى إليها، ولا تملك أي جزء من التطبيق، ولا يجوز لأي شخص أخذ التطبيق أو أي جزء منه أو ادعاء ملكيته أو نسخه أو بيعه على أنه له.</p>
<p><b>9. يُمنع النسخ.</b> لا يجوز لك القيام بأي مما يلي، ولا مساعدة أي شخص آخر على القيام به:</p>
<ul>
<li>نسخ شفرة التطبيق أو تصميمه أو شاشاته أو نصوصه أو قائمة مواده أو تعليمات الذكاء الاصطناعي فيه، أو تنزيلها أو حفظها أو استخراجها أو إعادة إنتاجها، كلياً أو جزئياً؛</li>
<li>إجراء هندسة عكسية لشفرة التطبيق أو تفكيكها أو فك تمويهها أو تعديلها؛</li>
<li>بناء أو نشر أو بيع أو تقديم تطبيق أو موقع أو خدمة تنسخ التطبيق أو تقلّد شاشاته أو طريقة عمله؛</li>
<li>استخدام اسم «B.A.B.Y Engineering» أو شعاره أو علامته المائية، أو أي شيء مشابه قد يسبب الالتباس، لمنتج آخر؛</li>
<li>إزالة العلامة المائية أو إشعار حقوق النشر أو هذه الشروط، أو إخفاؤها؛</li>
<li>بيع التطبيق نفسه أو تأجيره أو إعارته أو منح الوصول إليه للآخرين، باستثناء الأشخاص الذين تضيفهم إلى مشاريعك؛</li>
<li>لصق شفرة التطبيق أو شاشاته أو نصوصه أو مستنداته أو رفعها أو تقديمها لأي أداة ذكاء اصطناعي أو روبوت محادثة (مثل ChatGPT أو Claude أو Gemini أو Copilot) لتحليل التطبيق أو شرحه أو فك تمويهه أو نسخه أو إعادة بنائه أو تقليده. يُسمح باستخدام ميزات الذكاء الاصطناعي المدمجة في التطبيق للغرض المخصص لها؛</li>
<li>استخدام برامج آلية أو أدوات سحب البيانات أو وكلاء ذكاء اصطناعي لقراءة التطبيق أو نسخه، أو استخدام التطبيق أو أي من محتواه لتدريب نموذج ذكاء اصطناعي أو تحسينه.</li>
</ul>
<p><b>10. الإيقاف والإجراءات القانونية.</b> عند مخالفة هذه الشروط يحق لنا إيقاف الحساب أو حذفه فوراً ودون إشعار مسبق، واتخاذ الإجراءات القانونية لوقف النسخ والمطالبة بالتعويض عن الضرر.</p>
<p><b>11. التعديلات.</b> قد نحدّث هذه الشروط، وسيُطلب منك قبول النسخة الجديدة قبل المتابعة.</p>
<p><b>12. القانون.</b> تخضع هذه الشروط لقوانين جمهورية العراق، وتختص المحاكم العراقية بالنظر في أي نزاع.</p>`,
ckb:`<h4>B.A.B.Y Engineering — مەرج و ڕێککەوتن</h4>
<p class='t-upd'>وەشانی 2 · نوێکراوەتەوە لە تشرینی دووەمی 2026</p>
<p><b>1. ئێمە کێین.</b> B.A.B.Y Engineering ("ئەپەکە") ئامرازێکە بۆ هەژمارکردنی بڕ و خەمڵاندنی تێچوو، کە Bawar Abbas دروستی کردووە و خاوەنیەتی و بە ناوی B.A.B.Y Engineering، عێراق بەڕێوە دەبرێت («ئێمە»). بە دروستکردنی هەژمار ڕازی دەبیت بەم مەرجانە.</p>
<p><b>2. هەژمارەکەت.</b> دەبێت ناو و تەمەنی ڕاستەقینەت بنووسیت و ناوی بەکارهێنەرەکەت بپارێزیت. تۆ بەرپرسیت لە هەموو ئەوەی بە هەژمارەکەت دەکرێت. هەر کەسێک یەک هەژمار.</p>
<p><b>3. داتاکانت.</b> پرۆژە و نرخ و نەخشەکانت هی خۆتن و تایبەتن بە تۆ، جگە لەوەی بەڕێوەبەری ئەپەکە دەتوانێت هەموو هەژمار و پرۆژەکان ببینێت بۆ بەڕێوەبردن و پشتگیری و پاراستنی خزمەتگوزارییەکە.</p>
<p><b>4. هاوبەشکردن.</b> کاتێک پرۆژەیەک هاوبەش دەکەیت، خۆت هەڵدەبژێریت کێ بەستەرەکە وەربگرێت. هەر کەسێک بەستەری بینینی هەبێت دەتوانێت ئەو پرۆژەیە ببینێت؛ هەر کەسێک بەستەری بانگهێشتی تیمی هەبێت دەتوانێت دەستکاری بکات. هاوبەشکردن ڕابگرە یان بەستەرەکە نوێ بکەرەوە بۆ لابردنی دەسەڵات.</p>
<p><b>5. نهێنی.</b> نابێت پرۆژە هاوبەشکراوەکان بەبێ ڕەزامەندی نووسراوی خاوەنەکەی لەبەر بگریتەوە، وێنەی بگریت، تۆماری بکەیت، هەناردەی بکەیت یان بیدەیت بە کەسی تر. هەموو شاشەیەک واتەرمارکی ناوی بەکارهێنەرەکەتی لەسەرە بۆ دۆزینەوەی دزەکردن.</p>
<p><b>6. تەنها خەمڵاندن.</b> بڕەکان، ڕێژەکانی بەکارهێنان، نرخەکان و ئەو ڕەهەندانەی زیرەکی دەستکرد دەیخوێنێتەوە خەمڵاندنن. پێش بەکارهێنانیان بۆ تەندەر، گرێبەست، پارەدان یان کڕین بیانپشکنە. B.A.B.Y Engineering بەرپرس نییە لە زیانی هەڵەی خەمڵاندن.</p>
<p><b>7. بەکارهێنانی گونجاو.</b> ئەپەکە بە خراپی بەکارمەهێنە، هەوڵی دەستگەیشتن بە داتای بەکارهێنەرانی تر مەدە و بۆ هیچ کارێکی نایاسایی بەکاری مەهێنە.</p>
<p><b>8. خاوەندارێتی ئەپەکە.</b> ئەپەکە بەرهەمێکی Bawar Abbas و موڵکی تایبەتی ئەوە. کۆد، دیزاین، شاشەکان، دەقەکان، وەرگێڕانەکان، لیستی کەرەستە، ڕێگاکانی هەژمارکردن، ڕێنماییەکانی زیرەکی دەستکرد، ڕێبەرەکانی بەکارهێنەر و ناو و لۆگۆی «B.A.B.Y Engineering» هەموویان موڵکی ئەون و بە یاساکانی مافی لەبەرگرتنەوە و موڵکی هزری پارێزراون. هەموو مافەکان پارێزراون. تەنها مافێکی کەسیت پێدەدرێت، کە ناتوانیت بیگوازیتەوە، بۆ بەکارهێنانی ئەپەکە بۆ پرۆژەکانی خۆت و ئەو پرۆژانەی بانگهێشت کراویت بۆیان. هیچ بەشێکی ئەپەکە موڵکی تۆ نییە، و هیچ کەسێک بۆی نییە ئەپەکە یان هیچ بەشێکی ببات، بیکاتە هی خۆی، لەبەری بگرێتەوە یان بیفرۆشێت.</p>
<p><b>9. لەبەرگرتنەوە قەدەغەیە.</b> نابێت هیچ یەکێک لەمانە بکەیت، و نابێت یارمەتی کەسی تر بدەیت بۆ کردنیان:</p>
<ul>
<li>لەبەرگرتنەوە، داگرتن، پاشەکەوتکردن، دەرهێنان یان دووبارە دروستکردنەوەی کۆد، دیزاین، شاشەکان، دەقەکان، لیستی کەرەستە یان ڕێنماییەکانی زیرەکی دەستکردی ئەپەکە، بە تەواوی یان بەشێکی؛</li>
<li>ئەندازیاریی پێچەوانە، هەڵوەشاندنەوە، لابردنی شاردنەوە یان گۆڕینی کۆدی ئەپەکە؛</li>
<li>دروستکردن، بڵاوکردنەوە، فرۆشتن یان پێشکەشکردنی ئەپ، ماڵپەڕ یان خزمەتگوزارییەک کە ئەپەکە لەبەر بگرێتەوە یان لاسایی شاشەکان یان شێوازی کارکردنی بکاتەوە؛</li>
<li>بەکارهێنانی ناو، لۆگۆ یان واتەرمارکی «B.A.B.Y Engineering»، یان هەر شتێکی هاوشێوە کە تێکەڵی بکات، بۆ بەرهەمێکی تر؛</li>
<li>لابردن یان شاردنەوەی واتەرمارک، ئاگاداری مافی لەبەرگرتنەوە یان ئەم مەرجانە؛</li>
<li>فرۆشتن، بەکرێدان، قەرزدان یان پێدانی دەستگەیشتن بە خودی ئەپەکە بە کەسانی تر، جگە لەو کەسانەی بۆ پرۆژەکانی خۆتیان زیاد دەکەیت؛</li>
<li>لکاندن، بارکردن یان دانی کۆد، شاشەکان، دەقەکان یان بەڵگەنامەکانی ئەپەکە بە هەر ئامرازێکی زیرەکی دەستکرد یان چاتبۆتێک (بۆ نموونە ChatGPT، Claude، Gemini یان Copilot) بۆ شیکردنەوە، ڕوونکردنەوە، لابردنی شاردنەوە، لەبەرگرتنەوە، دووبارە دروستکردنەوە یان لاسایی کردنەوەی ئەپەکە. بەکارهێنانی تایبەتمەندییەکانی زیرەکی دەستکردی ناو ئەپەکە بۆ مەبەستی خۆیان ڕێگەپێدراوە؛</li>
<li>بەکارهێنانی بۆت، ئامرازی کۆکردنەوەی داتا، بریکاری زیرەکی دەستکرد یان ئامرازی خۆکاری تر بۆ خوێندنەوە یان لەبەرگرتنەوەی ئەپەکە، یان بەکارهێنانی ئەپەکە یان هەر بەشێک لە ناوەڕۆکەکەی بۆ ڕاهێنان یان باشترکردنی مۆدێلێکی زیرەکی دەستکرد.</li>
</ul>
<p><b>10. ڕاگرتن و ڕێوشوێنی یاسایی.</b> ئەگەر ئەم مەرجانە شکێنران، دەتوانین هەژمارەکە یەکسەر و بەبێ ئاگادارکردنەوە ڕابگرین یان بیسڕینەوە، و ڕێوشوێنی یاسایی بگرینەبەر بۆ ڕاگرتنی لەبەرگرتنەوەکە و داوای قەرەبووی زیانەکە.</p>
<p><b>11. گۆڕانکاری.</b> لەوانەیە ئەم مەرجانە نوێ بکەینەوە؛ پێش بەردەوامبوون داوات لێدەکرێت وەشانە نوێیەکە قبوڵ بکەیت.</p>
<p><b>12. یاسا.</b> ئەم مەرجانە ملکەچی یاساکانی کۆماری عێراقن و دادگاکانی عێراق تایبەتن بە هەر ناکۆکییەک.</p>`,
tr:`<h4>B.A.B.Y Engineering — Şartlar ve Sözleşme</h4>
<p class='t-upd'>Sürüm 2 · Kasım 2026'da güncellendi</p>
<p><b>1. Biz kimiz.</b> B.A.B.Y Engineering ("uygulama"), Bawar Abbas tarafından geliştirilen, ona ait olan ve Irak'ta B.A.B.Y Engineering adıyla işletilen ("biz") bir metraj ve maliyet tahmini aracıdır. Hesap oluşturarak bu şartları kabul etmiş olursunuz.</p>
<p><b>2. Hesabınız.</b> Gerçek adınızı ve yaşınızı vermeli, kullanıcı adınızı kendinize saklamalısınız. Hesabınız altında yapılan her şeyden siz sorumlusunuz. Kişi başına bir hesap.</p>
<p><b>3. Verileriniz.</b> Projeleriniz, fiyatlarınız ve çizimleriniz size aittir. Size özeldir; ancak uygulama yöneticisi hizmeti yürütmek, desteklemek ve korumak için tüm hesapları ve projeleri görüntüleyebilir.</p>
<p><b>4. Paylaşım.</b> Bir projeyi paylaştığınızda bağlantıyı kimin alacağını siz seçersiniz. Görüntüleme bağlantısına sahip herkes o projeyi görebilir; ekip davet bağlantısına sahip herkes düzenleyebilir. Erişimi kaldırmak için paylaşımı durdurun veya bağlantıyı sıfırlayın.</p>
<p><b>5. Gizlilik.</b> Sizinle paylaşılan projeleri sahibinin yazılı izni olmadan kopyalayamaz, ekran görüntüsü alamaz, kaydedemez, dışa aktaramaz veya başkasına iletemezsiniz. Sızıntıları izlemek için her ekranda kullanıcı adınızla bir filigran bulunur.</p>
<p><b>6. Yalnızca tahmindir.</b> Miktarlar, sarfiyat değerleri, fiyatlar ve yapay zekânın okuduğu ölçüler tahminidir. İhale, sözleşme, ödeme veya satın alma için kullanmadan önce kontrol edin. B.A.B.Y Engineering, tahminlerdeki hatalardan doğan kayıplardan sorumlu değildir.</p>
<p><b>7. Kabul edilebilir kullanım.</b> Uygulamayı kötüye kullanmayın, diğer kullanıcıların verilerine erişmeye çalışmayın ve hukuka aykırı herhangi bir amaçla kullanmayın.</p>
<p><b>8. Uygulamanın mülkiyeti.</b> Uygulama, Bawar Abbas'ın ürünü ve münhasır mülküdür. Kodu, tasarımı, ekranları, metinleri, çevirileri, malzeme kataloğu, hesaplama yöntemleri, yapay zekâ talimatları, kullanım kılavuzları ve “B.A.B.Y Engineering” adı ve logosu Bawar Abbas'a aittir ve telif hakkı ile diğer fikri mülkiyet yasalarıyla korunmaktadır. Tüm hakları saklıdır. Size yalnızca uygulamayı kendi projeleriniz ve davet edildiğiniz projeler için kullanma konusunda kişisel ve devredilemez bir hak verilir. Uygulamanın hiçbir bölümü size ait değildir ve hiç kimse uygulamayı veya herhangi bir bölümünü alamaz, sahiplenemez, kopyalayamaz ya da kendisininmiş gibi satamaz.</p>
<p><b>9. Kopyalama yasaktır.</b> Aşağıdakilerin hiçbirini yapamaz ve başkasının yapmasına yardım edemezsiniz:</p>
<ul>
<li>uygulamanın kodunu, tasarımını, ekranlarını, metinlerini, kataloğunu veya yapay zekâ talimatlarını tamamen ya da kısmen kopyalamak, indirmek, kaydetmek, çıkarmak veya çoğaltmak;</li>
<li>uygulamanın koduna tersine mühendislik uygulamak, derlemesini açmak, karartmasını kaldırmak veya kodu değiştirmek;</li>
<li>uygulamayı, ekranlarını veya çalışma şeklini kopyalayan ya da taklit eden bir uygulama, web sitesi veya hizmet geliştirmek, yayımlamak, satmak veya sunmak;</li>
<li>“B.A.B.Y Engineering” adını, logosunu veya filigranını ya da karışıklığa yol açacak kadar benzerini başka bir ürün için kullanmak;</li>
<li>filigranı, telif hakkı bildirimini veya bu şartları kaldırmak ya da gizlemek;</li>
<li>uygulamanın kendisini satmak, kiralamak, ödünç vermek veya başkalarına erişim vermek (kendi projelerinize eklediğiniz kişiler hariç);</li>
<li>uygulamanın kodunu, ekranlarını, metinlerini veya belgelerini; uygulamayı analiz etmek, açıklamak, karartmasını kaldırmak, kopyalamak, yeniden oluşturmak veya taklit etmek amacıyla herhangi bir yapay zekâ aracına veya sohbet botuna (örneğin ChatGPT, Claude, Gemini veya Copilot) yapıştırmak, yüklemek veya vermek. Uygulamaya yerleşik yapay zekâ özelliklerini amacına uygun kullanmak serbesttir;</li>
<li>uygulamayı okumak veya kopyalamak için bot, veri kazıma aracı, yapay zekâ ajanı veya başka otomatik araçlar kullanmak ya da uygulamayı veya içeriğinin herhangi bir bölümünü bir yapay zekâ modelini eğitmek veya geliştirmek için kullanmak.</li>
</ul>
<p><b>10. Askıya alma ve yasal işlem.</b> Bu şartlar ihlal edilirse hesabı derhal ve önceden bildirimde bulunmaksızın askıya alabilir veya kaldırabilir, kopyalamayı durdurmak ve zararın tazminini talep etmek için yasal yollara başvurabiliriz.</p>
<p><b>11. Değişiklikler.</b> Bu şartları güncelleyebiliriz; devam etmeden önce yeni sürümü kabul etmeniz istenir.</p>
<p><b>12. Hukuk.</b> Bu şartlar Irak Cumhuriyeti kanunlarına tabidir ve uyuşmazlıklar Irak mahkemelerinin yetkisindedir.</p>`
};
function termsHtml(){ return "<div class='terms notr' dir='"+(isRTL()?"rtl":"ltr")+"'>"+(TERMS[LANG]||TERMS.en)+"</div>"; }
function showTerms(){ const m=modalShell("Terms & Agreement",termsHtml(),{ok:"Close",cancel:false,wide:true}); m.box.querySelector("[data-ok]").onclick=m.close; m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); }

async function loadProfile(){ try{ const s=await db.doc("u/"+uid).get(); profile=s.exists?s.data():null; }catch(e){ profile=null; } }
function needsSignup(){ return !profile || !profile.username || !profile.termsAcceptedAt || (profile.termsVersion||0)<TERMS_VERSION; }
function renderSignup(){
  const renew = profile && profile.username;
  document.getElementById("tbActions").innerHTML="";
  document.getElementById("tbCrumb").textContent="";
  document.getElementById("main").innerHTML="<section class='signup'>"+
    "<div class='su-art' aria-hidden='true'><div class='bp'></div><div class='su-mark'>B.A.B.Y<br>Engineering</div></div>"+
    "<form class='su-card' id='suForm' novalidate>"+
    "<h1>"+(renew?"Updated terms":"Create your B.A.B.Y Engineering account")+"</h1>"+
    "<p class='muted'>"+(renew?"Please read and accept the updated Terms & Agreement to continue.":"You're signed in with your Claude account. Tell us who you are to start measuring.")+"</p>"+
    (renew?"":"<label class='fld'><span>Full name</span><input id='suName' autocomplete='name' required></label>"+
    "<label class='fld'><span>Username</span><input id='suUser' autocomplete='username' placeholder='e.g. ahmed.eng' required></label><em class='hint'>3–20 characters: letters, numbers, dot or underscore. It appears on your watermark.</em>"+
    "<label class='fld w-sm'><span>Age</span><input id='suAge' type='number' min='1' max='120' required></label>")+
    "<label class='chk'><input type='checkbox' id='suTerms'> I have read and agree to the <button type='button' class='linkbtn' id='suReadTerms'>Terms & Agreement</button></label>"+
    "<p class='su-err' id='suErr' role='alert'></p>"+
    "<button class='btn big' type='submit'>"+(renew?"Accept and continue":"Create account")+"</button>"+
    "</form></section>";
  document.getElementById("suReadTerms").onclick=showTerms;
  document.getElementById("suForm").addEventListener("submit",e=>{ e.preventDefault(); guard(()=>submitSignup(renew)); });
}
async function submitSignup(renew){
  const err=document.getElementById("suErr"); const fail=t=>{ err.textContent=T(t); };
  if(!document.getElementById("suTerms").checked) return fail("Please accept the Terms & Agreement.");
  const now=Date.now();
  if(renew){ await db.doc("u/"+uid).update({termsAcceptedAt:now,termsVersion:TERMS_VERSION}); profile.termsAcceptedAt=now; profile.termsVersion=TERMS_VERSION; return afterSignup(); }
  const name=document.getElementById("suName").value.trim(); const user=document.getElementById("suUser").value.trim().toLowerCase(); const age=parseInt(document.getElementById("suAge").value,10);
  if(name.length<2) return fail("Please enter your full name.");
  if(!/^[a-z0-9._]{3,20}$/.test(user)) return fail("Username must be 3–20 characters: letters, numbers, dot or underscore.");
  if(!(age>=1 && age<=120)) return fail("Please enter your age.");
  const taken=await db.doc("names/"+user).get();
  if(taken.exists && taken.data().uid!==uid) return fail("That username is taken. Try another.");
  await db.doc("names/"+user).set({uid,createdAt:now});
  profile={name,username:user,age,termsAcceptedAt:now,termsVersion:TERMS_VERSION,createdAt:now,lastSeenAt:now,lang:LANG};
  await db.doc("u/"+uid).set(profile);
  afterSignup();
}
let afterSignup=()=>{};
async function editAccount(){
  const f=await openModal({title:"My account", ok:"Save", message:"@"+h(profile.username)+" · "+T("joined")+" "+h(fmtDate(profile.createdAt)), fields:[{name:"name",label:"Full name",value:profile.name},{name:"age",label:"Age",type:"number",value:profile.age}]});
  if(!f) return;
  const patch={name:f.name.trim()||profile.name, age:parseInt(f.age,10)||profile.age};
  await db.doc("u/"+uid).update(patch); Object.assign(profile,patch); updateWatermark(); toast("Saved");
}

/* ============================================================
   ADMIN — the app owner sees every account and project (read-only)
   ============================================================ */
let adminUsers=[], adminSel=null, adminProjects=[];
async function openAdmin(){
  if(!isOwnerUser) return;
  view="admin"; viewUid=null; adminSel=null;
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> "+h(T("Loading accounts…"))+"</div>";
  const s=await db.collection("u").get();
  adminUsers=s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(u=>u.username).sort((a,b)=>(b.lastSeenAt||0)-(a.lastSeenAt||0));
  await Promise.all(adminUsers.map(async u=>{ try{ const q=await db.collection("u/"+u.id+"/p").get(); const ps=q.docs.map(d=>d.data()); u.pc=ps.length; u.value=ps.reduce((a,p)=>a+(p.currency==="USD"?num(p.grandTotal)*1310:num(p.grandTotal)),0); }catch(e){ u.pc=0; u.value=0; } }));
  render();
}
function renderAdmin(){
  const now=Date.now(); const active=adminUsers.filter(u=>now-(u.lastSeenAt||0)<7*864e5).length;
  let s="<section class='intro'><h1>Admin</h1><p>Every B.A.B.Y Engineering account and project. You can open any project read-only.</p></section>";
  s+="<div class='sum-strip'><div><span>Accounts</span><b class='num'>"+adminUsers.length+"</b></div><div><span>Active this week</span><b class='num'>"+active+"</b></div><div><span>Projects</span><b class='num'>"+adminUsers.reduce((a,u)=>a+(u.pc||0),0)+"</b></div><div><span>Value estimated</span><b class='num'>"+h(moneyIn("IQD",adminUsers.reduce((a,u)=>a+(u.value||0),0)))+"</b></div></div>";
  if(adminSel){
    const u=adminUsers.find(x=>x.id===adminSel);
    s+="<div class='card'><div class='card-h'><h3>@"+h(u.username)+" — "+h(u.name)+"</h3><button class='btn small ghost' data-act='adminBack'>All accounts</button></div>"+
      "<p class='muted small'>"+T("Age")+" "+h(u.age)+" · "+T("joined")+" "+h(fmtDate(u.createdAt))+" · "+T("last seen")+" "+h(fmtDate(u.lastSeenAt))+"</p>";
    if(!adminProjects.length) s+="<p class='hint'>No projects yet.</p>";
    else{ s+="<div class='tbl-wrap'><table><thead><tr><th>Project</th><th>Type</th><th class='r'>Area</th><th class='r'>Tender price</th><th>Updated</th></tr></thead><tbody>";
      adminProjects.forEach(p=>{ s+="<tr class='click' data-act='adminOpen' data-id='"+h(p.id)+"'><td><b>"+h(p.name||"—")+"</b>"+(p.shareKey?" <span class='chip ok'>Shared</span>":"")+(p.kind==="teamref"?" <span class='chip'>Team</span>":"")+"</td><td>"+h(SCOPES[p.scope]||"—")+"</td><td class='r num'>"+fmt(p.totalArea,1)+" m²</td><td class='r num'>"+h(moneyIn(p.currency==="USD"?"USD":"IQD",p.grandTotal||0))+"</td><td class='num small'>"+h(fmtDate(p.updatedAt))+"</td></tr>"; });
      s+="</tbody></table></div>"; }
    return s+"</div>";
  }
  s+="<div class='card'><div class='tbl-wrap'><table><thead><tr><th>User</th><th>Name</th><th class='r'>Age</th><th class='r'>Projects</th><th class='r'>Value (IQD)</th><th>Joined</th><th>Last seen</th></tr></thead><tbody>";
  adminUsers.forEach(u=>{ s+="<tr class='click' data-act='adminUser' data-id='"+h(u.id)+"'><td><b>@"+h(u.username)+"</b>"+(u.id===uid?" <span class='chip'>You</span>":"")+"</td><td>"+h(u.name)+"</td><td class='r num'>"+h(u.age)+"</td><td class='r num'>"+(u.pc||0)+"</td><td class='r num'>"+fmt(u.value,0)+"</td><td class='num small'>"+h(fmtDate(u.createdAt))+"</td><td class='num small'>"+h(fmtDate(u.lastSeenAt))+"</td></tr>"; });
  return s+"</tbody></table></div></div>";
}
async function adminUser(id){
  adminSel=id; viewUid=id;
  const q=await db.collection("u/"+id+"/p").get();
  adminProjects=q.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project"||p.kind==="teamref");
  await Promise.all(adminProjects.filter(p=>p.kind==="teamref").map(async p=>{ try{ const m=await db.doc(rootOf(p)).get(); if(m.exists) Object.assign(p,m.data(),{kind:"teamref",key:p.key}); }catch(e){} }));
  viewUid=null; render();
}
async function adminOpen(pid){
  const p=adminProjects.find(x=>x.id===pid); if(!p) return;
  viewUid=adminSel; projects=adminProjects.slice();
  adminViewing={uid:adminSel, username:(adminUsers.find(u=>u.id===adminSel)||{}).username};
  canWrite=false; canExport=true;
  await openProject(pid);
}
let adminViewing=null;

/* ============================================================
   THEME, WATERMARK, SCREEN SHIELD, MOTION
   ============================================================ */
let THEME="system"; try{ THEME=localStorage.getItem("bios_theme")||"system"; }catch(e){}
function applyTheme(){
  const r=document.documentElement;
  if(THEME==="system") r.removeAttribute("data-theme"); else r.setAttribute("data-theme",THEME);
  const sw=document.getElementById("themeSw"); if(sw){ sw.dataset.v=THEME; sw.setAttribute("aria-label",T("Theme")); sw.querySelectorAll("[data-theme-v]").forEach(b=>{ const on=b.dataset.themeV===THEME; b.setAttribute("aria-checked",on?"true":"false"); b.tabIndex=on?0:-1; const l=T({light:"Day mode",system:"Auto (device)",dark:"Night mode"}[b.dataset.themeV]); b.title=l; b.setAttribute("aria-label",l); }); }
}
// smooth change: a circle of the new theme grows out of the button that was pressed
function setThemeAnimated(v,btn){
  const reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches; const root=document.documentElement;
  if(reduce){ setTheme(v); return; }
  if(document.startViewTransition&&btn){ const r=btn.getBoundingClientRect(); const x=r.left+r.width/2, y=r.top+r.height/2; const R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    try{ const t=document.startViewTransition(()=>setTheme(v)); t.ready.then(()=>{ root.animate({clipPath:["circle(0px at "+x+"px "+y+"px)","circle("+R+"px at "+x+"px "+y+"px)"]},{duration:650,easing:"cubic-bezier(.2,.7,.2,1)",pseudoElement:"::view-transition-new(root)"}); }).catch(()=>{}); return; }catch(e){} }
  root.classList.add("theme-fade"); setTheme(v); setTimeout(()=>root.classList.remove("theme-fade"),600);
}
function setTheme(v){ THEME=(v==="dark"||v==="light")?v:"system"; try{ localStorage.setItem("bios_theme",THEME); }catch(e){} applyTheme(); }
function cycleTheme(){ THEME = THEME==="system"?"dark":THEME==="dark"?"light":"system"; try{ localStorage.setItem("bios_theme",THEME); }catch(e){} applyTheme(); toast(T("Theme")+": "+T(THEME==="system"?"Auto":THEME==="dark"?"Night":"Day")); }
function updateWatermark(){
  const wm=document.querySelector(".wm"); if(!wm) return;
  const who = profile&&profile.username ? "@"+profile.username : "";
  const d=new Date(); const date=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const esc=s=>String(s).replace(/[<>&'"]/g,"");
  const svg="<svg xmlns='http://www.w3.org/2000/svg' width='420' height='260'><g transform='rotate(-24 210 130)' font-family='Arial,sans-serif' fill='#778899' text-anchor='middle'><text x='210' y='118' font-size='28' font-weight='800' letter-spacing='4'>B.A.B.Y Engineering</text><text x='210' y='150' font-size='14' font-weight='600'>"+esc(who)+"  "+date+"</text></g></svg>";
  wm.style.backgroundImage="url(\"data:image/svg+xml,"+encodeURIComponent(svg)+"\")";
  wm.style.backgroundSize="420px 260px";
}
let shieldTimer=null;
function shield(on, ms){ document.body.classList.toggle("shield",on); clearTimeout(shieldTimer); if(on&&ms) shieldTimer=setTimeout(()=>document.body.classList.remove("shield"),ms); }
function initShield(){
  window.addEventListener("blur",()=>shield(true));
  window.addEventListener("focus",()=>shield(false));
  document.addEventListener("visibilitychange",()=>shield(document.hidden));
  const hit=e=>{ const k=e.key||""; const mac=e.metaKey&&e.shiftKey&&/^[345]$/.test(k); const win=e.metaKey&&e.shiftKey&&/^s$/i.test(k);
    if(k==="PrintScreen"||mac||win){ shield(true,2500); toast(T("Screenshots are watermarked with your username.")); } };
  document.addEventListener("keydown",hit); document.addEventListener("keyup",hit);
  document.addEventListener("pointerdown",()=>{ if(document.hasFocus()) shield(false); });
}
function countUp(){
  if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("[data-count]").forEach(el=>{
    const to=num(el.dataset.count); const cc=el.dataset.cc; const fmtFn=el.dataset.fmt==="area"?(v=>fmt(v,1)+" m²"):(v=>cc?moneyIn(cc,v):money(v));
    const t0=performance.now(), dur=700; el.dataset.count="";
    const step=t=>{ const k=Math.min(1,(t-t0)/dur); const e=1-Math.pow(1-k,3); el.textContent=fmtFn(to*e); if(k<1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ============================================================
   1. OVERHEADS, PROFIT, CONTINGENCY
   ============================================================ */
function tenderOf(direct){
  const cp=num(P&&P.contPct), op=num(P&&P.ohPct), pp=num(P&&P.profitPct);
  const c=direct*cp/100, o=(direct+c)*op/100, p=(direct+c+o)*pp/100;
  return {direct,c,o,p,total:direct+c+o+p,cp,op,pp,factor:direct>0?(direct+c+o+p)/direct:1};
}
function renderMarkups(dP){
  const t=tenderOf(1); const S={IQD:tenderOf(num(dP.IQD)),USD:tenderOf(num(dP.USD))}; const money=k=>fmtPair(pk(S,k)); const inp=(k,v)=>"<input class='pct-in num' type='number' step='0.5' min='0' value='"+h(v)+"' data-chg='markup' data-k='"+k+"' aria-label='%'>";
  return "<div class='card tender'><div class='card-h'><h3>Tender price</h3><span class='muted small'>Contingency is added to direct cost, overhead to the result, then profit.</span></div>"+
    "<div class='tender-grid'>"+
    "<div class='tg-row'><span>Direct cost (materials + labour)</span><span></span><b class='num'>"+money("direct")+"</b></div>"+
    "<div class='tg-row'><span>Contingency</span><span>"+inp("contPct",t.cp)+" %</span><b class='num'>"+money("c")+"</b></div>"+
    "<div class='tg-row'><span>Overheads</span><span>"+inp("ohPct",t.op)+" %</span><b class='num'>"+money("o")+"</b></div>"+
    "<div class='tg-row'><span>Profit</span><span>"+inp("profitPct",t.pp)+" %</span><b class='num'>"+money("p")+"</b></div>"+
    "<div class='tg-row total'><span>Tender price</span><span></span><b class='num'>"+money("total")+"</b></div>"+
    "</div></div>";
}

/* ============================================================
   2–3. VERSIONS, COMPARISON, ALTERNATIVES
   ============================================================ */
let versions=[], cmpA="current", cmpB=null, wiFrom=null, wiTo=null, wiMat="", wiLab="";
function lineKey(e){ return e.trade+"|"+e.desc+"|"+e.unit; }
function snapshotNow(){
  const rows=boqRows(items); const trades=aggregateByTrade(rows); const direct=rows.reduce((a,x)=>a+x.amt,0); const t=tenderOf(direct);
  const lines=[]; trades.forEach(tr=>tr.lines.forEach(e=>lines.push({trade:e.trade,surface:e.surface,desc:e.desc,unit:e.unit,q:r2(e.gq),amt:r2(e.amt),amtP:pR(e.amtP),mat:r2(e.mat),lab:r2(e.labAmt)})));
  const dP=rows.reduce((a,x)=>pAdd(a,x.amtP),pZ());
  return {lines, directP:pR(dP), tenderP:pR(pMul(dP,t.factor)), direct:r2(direct), tender:r2(t.total), currency:curCode(), curs:cursNow().slice(), markups:{contPct:t.cp,ohPct:t.op,profitPct:t.pp}};
}
async function loadVersions(){ const on=here(); let L=[]; try{ L=(await getAll("versions")).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)); }catch(e){} if(on()) versions=L; }
async function saveVersion(){
  const f=await openModal({title:"Save version", ok:"Save version", message:"Saves a frozen copy of today's bill so you can compare later changes against it.", fields:[{name:"name",label:"Version name",value:"Tender v"+(versions.length+1)}]});
  if(!f) return;
  const snap=snapshotNow(); snap.name=f.name.trim()||("Version "+(versions.length+1)); snap.createdAt=Date.now(); snap.by=profile?profile.username:"";
  const ref=await pcol("versions").add(snap); versions.unshift(Object.assign({id:ref.id},snap)); cmpB=ref.id; render(); toast("Version saved");
}
function vP(v,k){ return v[k+"P"]||pOf(v[k],v.currency); }
function lP(l,v){ return l.amtP||pOf(l.amt,v.currency); }
function verData(id){ if(id==="current") return Object.assign({name:T("Current"),createdAt:Date.now()},snapshotNow()); return versions.find(v=>v.id===id)||null; }
function renderVersions(){
  if(!P.__vloaded){ P.__vloaded=true; loadVersions().then(()=>{ if(!cmpB && versions[0]) cmpB=versions[0].id; render(); }); }
  let s="<div class='toolbar'><div class='grow'><h2 class='sec-h'>Versions & comparison</h2><p class='hint'>Save the bill at key moments (tender, after value engineering, revised drawings) and see exactly what changed.</p></div><button class='btn' data-act='saveVersion'>Save version</button></div>";
  if(versions.length){
    s+="<div class='card'><div class='tbl-wrap'><table><thead><tr><th>Version</th><th>Saved</th><th>By</th><th class='r'>Direct cost</th><th class='r'>Tender price</th><th></th></tr></thead><tbody>";
    versions.forEach(v=>{ s+=withCurs(v.curs||null,()=>"<tr><td><b>"+h(v.name)+"</b></td><td class='num small'>"+h(fmtDate(v.createdAt))+"</td><td>"+h(v.by?("@"+v.by):"")+"</td><td class='r num'>"+h(fmtPair(vP(v,"direct")))+"</td><td class='r num strong'>"+h(fmtPair(vP(v,"tender")))+"</td><td class='acts'><button class='icon-btn danger' title='Delete' data-act='delVersion' data-id='"+h(v.id)+"'>×</button></td></tr>"); });
    s+="</tbody></table></div></div>";
    const opts=sel=>"<option value='current'"+(sel==="current"?" selected":"")+">"+h(T("Current"))+"</option>"+versions.map(v=>"<option value='"+h(v.id)+"'"+(sel===v.id?" selected":"")+">"+h(v.name)+"</option>").join("");
    const A=verData(cmpA), Bv=verData(cmpB||versions[0].id);
    s+="<div class='card'><div class='card-h'><h3>Compare</h3><div class='row-fields'><label class='fld'><span>From</span><select data-chg='cmpA'>"+opts(cmpB||versions[0].id===cmpA?cmpA:cmpA)+"</select></label><label class='fld'><span>To</span><select data-chg='cmpB'>"+opts(cmpB||versions[0].id)+"</select></label></div></div>";
    const sameCur=!A||!Bv||projCurs({curs:A.curs||cursNow()}).join()===projCurs({curs:Bv.curs||cursNow()}).join();
    if(!sameCur) s+="<p class='hint'>"+h(T("These two versions are in different currencies, so amounts are not directly comparable."))+"</p>";
    const _cc=CUR_CTX; if(A&&A.curs) CUR_CTX=projCurs({curs:A.curs});
    if(A&&Bv&&sameCur){
      // compare: older (A) → newer (B)
      const map=new Map(); A.lines.forEach(l=>map.set(lineKey(l),{l,a:l,b:null})); Bv.lines.forEach(l=>{ const k=lineKey(l); const e=map.get(k)||{l,a:null,b:null}; e.b=l; map.set(k,e); });
      const rows=[...map.values()].map(e=>{ const aa=e.a?lP(e.a,A):pZ(), ab=e.b?lP(e.b,Bv):pZ(); const d=pAdd(ab,pMul(aa,-1)); return {trade:e.l.trade,desc:e.l.desc,unit:e.l.unit,qa:e.a?e.a.q:0,qb:e.b?e.b.q:0,aa,ab,d,mag:Math.abs(d.IQD)+Math.abs(d.USD)*fxRate()}; }).filter(r=>!pZero(r.d)||Math.abs(r.qb-r.qa)>0.005);
      const dT=pAdd(vP(Bv,"tender"),pMul(vP(A,"tender"),-1)); const sg=x=>x>0.004?"+":""; const dTxt=(Math.abs(dT.IQD)>=0.5?sg(dT.IQD)+moneyIn("IQD",dT.IQD):"")+(Math.abs(dT.IQD)>=0.5&&Math.abs(dT.USD)>=0.005?" · ":"")+(Math.abs(dT.USD)>=0.005?sg(dT.USD)+moneyIn("USD",dT.USD):"")||moneyIn(curCode(),0); const dc=(dT.IQD+dT.USD*fxRate());
      s+="<div class='cmp-sum'><div><span>"+h(A.name)+"</span><b class='num'>"+h(fmtPair(vP(A,"tender")))+"</b></div><div class='arrow' aria-hidden='true'>→</div><div><span>"+h(Bv.name)+"</span><b class='num'>"+h(fmtPair(vP(Bv,"tender")))+"</b></div><div class='"+(dc>0?"up":dc<0?"down":"")+"'><span>Difference</span><b class='num'>"+h(dTxt)+"</b></div></div>";
      if(!rows.length) s+="<p class='hint'>No differences between these two.</p>";
      else{ s+="<div class='tbl-wrap'><table><thead><tr><th>Trade</th><th>Item</th><th>Unit</th><th class='r'>Qty before</th><th class='r'>Qty after</th><th class='r'>Amount before</th><th class='r'>Amount after</th><th class='r'>Change</th></tr></thead><tbody>";
        rows.sort((x,y)=>y.mag-x.mag).forEach(r=>{ const d=r.d.IQD+r.d.USD*fxRate(); s+="<tr><td class='muted small'>"+h(r.trade)+"</td><td>"+h(r.desc)+(r.qa===0?" <span class='chip ok'>New</span>":r.qb===0?" <span class='chip warn'>Removed</span>":"")+"</td><td>"+h(r.unit)+"</td><td class='r num'>"+fmt(r.qa,2)+"</td><td class='r num'>"+fmt(r.qb,2)+"</td><td class='r num'>"+cellPair(r.aa)+"</td><td class='r num'>"+cellPair(r.ab)+"</td><td class='r num "+(d>0?"up":"down")+"'>"+cellPair(r.d)+"</td></tr>"; });
        s+="</tbody></table></div>"; }
    }
    s+="</div>"; CUR_CTX=_cc;
  } else s+="<div class='empty-card'><h3>No saved versions yet</h3><p>Save one now, then save again after changes to compare them.</p></div>";
  s+=renderWhatIf();
  return s;
}
function usedItems(){ const m=new Map(); items.forEach(li=>{ const it=CAT_BY_ID[li.itemId]; if(it && !m.has(it.id)) m.set(it.id,it); }); return [...m.values()]; }
function swapPreview(fromId,toId,mat,lab){
  const to=CAT_BY_ID[toId]; const lis=items.filter(li=>li.itemId===fromId);
  const cur=lis.reduce((a,li)=>a+liTotal(li),0);
  const g=libNative(toId)||{mat:0,lab:0,cur:curCode(),labCur:curCode()}; const rm=mat!==""?num(mat):g.mat, rl=lab!==""?num(lab):g.lab, rc=mat!==""?curCode():g.cur, lc=lab!==""?curCode():g.labCur;
  const alt=lis.reduce((a,li)=>{ const d=Object.assign({},li,{itemId:to.id,basis:to.basis,opts:mergedOpts(to,{}),unitCost:rm,labourRate:rl,cur:rc,labCur:lc});
    if(to.basis==="manual") d.qtyMode="manual"; else if(li.qtyMode==="auto") d.qtyMode="auto"; return a+liTotal(d); },0);
  return {n:lis.length,cur,alt,rm,rl,rc,lc};
}
function renderWhatIf(){
  const used=usedItems();
  let s="<div class='card'><div class='card-h'><h3>What if… compare another material</h3></div><p class='hint'>Pick a material you have used and a replacement, for example porcelain against marble across the whole project, and see the cost difference before you commit.</p>";
  if(!used.length) return s+"<p class='hint'>Add materials to rooms first.</p></div>";
  if(!wiFrom || !used.find(u=>u.id===wiFrom)) wiFrom=used[0].id;
  const from=CAT_BY_ID[wiFrom]; const cands=CATALOG.filter(c=>c.surface===from.surface && c.id!==from.id && c.unit===from.unit);
  if(!wiTo || !cands.find(c=>c.id===wiTo)) wiTo=cands[0]?cands[0].id:null;
  s+="<div class='row-fields'><label class='fld'><span>Currently used</span><select data-chg='wiFrom'>"+used.map(u=>"<option value='"+u.id+"'"+(u.id===wiFrom?" selected":"")+">"+h(u.name)+"</option>").join("")+"</select></label>"+
    "<label class='fld'><span>Replace with</span><select data-chg='wiTo'>"+cands.map(c=>"<option value='"+c.id+"'"+(c.id===wiTo?" selected":"")+">"+h(c.name)+"</option>").join("")+"</select></label>"+
    "<label class='fld w-sm'><span>Material rate ("+curOf(curCode())+" / unit)</span><input type='number' step='0.01' value='"+h(wiMat)+"' placeholder='"+h(libGet(wiTo)?r2(libGet(wiTo).mat):"0")+"' data-chg='wiMat'></label>"+
    "<label class='fld w-sm'><span>Labour rate ("+curOf(curCode())+" / unit)</span><input type='number' step='0.01' value='"+h(wiLab)+"' placeholder='"+h(libGet(wiTo)?r2(libGet(wiTo).lab):"0")+"' data-chg='wiLab'></label></div>";
  if(wiTo){ const pv=swapPreview(wiFrom,wiTo,wiMat,wiLab); const PS=pots(()=>{ const x=swapPreview(wiFrom,wiTo,wiMat,wiLab); return {cur:x.cur,alt:x.alt,d:x.alt-x.cur}; }); const d=pv.alt-pv.cur;
    s+="<div class='cmp-sum'><div><span>"+h(from.name)+"</span><b class='num'>"+fmtPair(pk(PS,"cur"))+"</b></div><div class='arrow' aria-hidden='true'>→</div><div><span>"+h(CAT_BY_ID[wiTo].name)+"</span><b class='num'>"+fmtPair(pk(PS,"alt"))+"</b></div><div class='"+(d>0?"up":d<0?"down":"")+"'><span>Difference</span><b class='num'>"+(d>0?"+":"")+fmtPair(pk(PS,"d"))+"</b></div></div>"+
      ((!pv.rm&&!pv.rl)?"<p class='hint warn-t'>The replacement has no rate yet. Enter its rates above or in the Rate library.</p>":"")+
      "<div class='btn-row'><button class='btn ghost' data-act='wiApply'>Apply to all "+pv.n+" lines in the project</button></div>"; }
  return s+"</div>";
}
async function wiApply(){
  const to=CAT_BY_ID[wiTo]; const pv=swapPreview(wiFrom,wiTo,wiMat,wiLab);
  if(!await confirmBox("Replace material?",h(T(CAT_BY_ID[wiFrom].name))+" → "+h(T(to.name))+"<br>"+pv.n+" "+h(T("lines"))+". "+h(T("Tip: save a version first so you can compare."))+"","Replace")) return;
  for(const li of items.filter(x=>x.itemId===wiFrom)){
    const patch={itemId:to.id,item:to.name,unit:to.unit,category:to.trade,surface:to.surface,basis:to.basis,opts:mergedOpts(to,{}),unitCost:pv.rm,labourRate:pv.rl,cur:pv.rc,labCur:pv.lc};
    if(to.basis==="manual") patch.qtyMode="manual";
    await pdoc("lineItems",li.id).update(patch); Object.assign(li,patch);
  }
  wiFrom=to.id; wiMat=""; wiLab=""; await refreshTotals(); render(); toast("Material replaced");
}

/* ============================================================
   4. MARKET PRICE UPDATE
   ============================================================ */
async function adjustRates(){
  const f=await openModal({title:"Update prices by a percentage", ok:"Apply", message:"Use this after a market change, for example cement up 8% or a new dollar rate. Enter a negative number to lower prices.", fields:[
    {name:"pct",label:"Change (%)",type:"number",step:"0.5",value:"5"},
    {name:"what",label:"Apply to",type:"select",value:"mat",options:[{value:"mat",label:"Material rates"},{value:"lab",label:"Labour rates"},{value:"both",label:"Material and labour"}]},
    {name:"where",label:"Where",type:"select",value:"proj",options:[{value:"proj",label:"This project"},{value:"lib",label:"My rate library"},{value:"both",label:"This project and my library"}]}]});
  if(!f) return; const k=1+num(f.pct)/100; if(k<=0) return;
  const doM=f.what!=="lab", doL=f.what!=="mat"; let n=0;
  if(f.where!=="lib" && P && canWrite){ for(const li of items){ const patch={}; if(doM&&num(li.unitCost)) patch.unitCost=r2(num(li.unitCost)*k); if(doL&&num(li.labourRate)) patch.labourRate=r2(num(li.labourRate)*k); if(Object.keys(patch).length){ await pdoc("lineItems",li.id).update(patch); Object.assign(li,patch); n++; } } }
  if(f.where!=="proj"){ for(const id of Object.keys(lib)){ const x=lib[id]; const M=Object.assign({},x.mat), L=Object.assign({},x.lab); if(doM) Object.keys(M).forEach(c=>M[c]=r2(num(M[c])*k)); if(doL) Object.keys(L).forEach(c=>L[c]=r2(num(L[c])*k)); lib[id]={mat:M,lab:L}; await libWrite(id).catch(()=>{}); n++; } }
  if(P) await refreshTotals(); render(); toast(n+" "+T("prices updated"));
}

//@{full
/* ============================================================
   5–6. PROGRESS, PAYMENT CERTIFICATES, ACTUAL COSTS
   ============================================================ */
let certs=[], actuals=[], certSel=null;
// "could not be read" is not "there are none": P.__cBad keeps the difference (see conBad)
async function loadSite(){ const p=P; let bad=false, C=[], A=[], K=null, R=null; const g=async(n,must)=>{ try{ return await getAll(n); }catch(e){ if(must) bad=true; return []; } };
  [C,A,K,R]=await Promise.all([g("certs",true),g("actuals"),g("contract",true),getAll("receipts").catch(()=>null)]); if(P!==p) return; gotReceipts(R);
  certs=C.sort((a,b)=>a.no-b.no); actuals=A.sort((a,b)=>(b.date||"").localeCompare(a.date||"")); try{ contract=conRead(K); }catch(e){ contract=null; bad=bad||certs.some(c=>c.status==="issued"); } // half a contract left over from before anything was issued counts for nothing
  p.__cBad=bad; p.__sOk=true; await conOld(); }
function contractLines(){
  const rows=boqRows(items); const trades=aggregateByTrade(rows); const f=tenderOf(rows.reduce((a,x)=>a+x.amt,0)).factor;
  const out=[]; trades.forEach(t=>t.lines.forEach(e=>out.push({key:lineKey(e),trade:t.trade,desc:e.desc,unit:e.unit,amt:e.amt*f})));
  return out;
}
function certCalc(c){
  const lines=contractLines(); const prev=certs.filter(x=>x.no<c.no).sort((a,b)=>b.no-a.no)[0];
  let toDate=0, prevVal=0;
  const rows=lines.map(l=>{ const pc=Math.min(100,Math.max(0,num((c.pct||{})[l.key]))); const pp=prev?Math.min(100,num((prev.pct||{})[l.key])):0; const v=l.amt*pc/100, pv=l.amt*pp/100; toDate+=v; prevVal+=pv; return Object.assign({},l,{pc,pp,v,pv,period:v-pv}); });
  const ret=num(c.retentionPct,5)/100; const netToDate=toDate*(1-ret); const prevNet=prev?num(prev.netToDate):0;
  const contract=lines.reduce((a,l)=>a+l.amt,0);
  return {rows,toDate,ret,retention:toDate*ret,netToDate,prevNet,due:netToDate-prevNet,contract,overall:contract>0?toDate/contract*100:0};
}
function renderSite(){
  if(!P.__sloaded){ P.__sloaded=true; loadSite().then(()=>{ certSel=certs.length?certs[certs.length-1].id:null; render(); }); }
  let s="<div class='toolbar'><div class='grow'><h2 class='sec-h'>Progress & payments</h2><p class='hint'>Record work done each month. B.A.B.Y Engineering prices it at your tender rates (including overheads and profit) and produces the interim payment certificate.</p></div>"+
    (certs.find(c=>c.status==="draft")?"":"<button class='btn' data-act='newCert'>New payment certificate</button>")+"</div>";
  if(certs.length){
    s+="<div class='cert-tabs'>"+certs.map(c=>"<button class='"+(c.id===certSel?"on":"")+"' data-act='certSel' data-id='"+h(c.id)+"'>IPC "+c.no+(c.status==="draft"?" · "+T("draft"):"")+"</button>").join("")+"</div>";
    const c=certs.find(x=>x.id===certSel)||certs[certs.length-1]; const k=certCalc(c); const draft=c.status==="draft"&&canWrite;
    s+="<div class='card'><div class='card-h'><h3>Interim payment certificate No. "+c.no+"</h3><div class='btn-row'>"+(draft?"<button class='btn small' data-act='issueCert' data-id='"+h(c.id)+"'>Issue certificate</button><button class='btn small danger-ghost' data-act='delCert' data-id='"+h(c.id)+"'>Delete draft</button>":"<span class='chip ok'>Issued "+h(fmtDate(c.issuedAt))+"</span>")+(canExport?"<button class='btn small ghost' data-act='exportCert' data-id='"+h(c.id)+"'>Export to Excel</button>":"")+"</div></div>"+
      "<div class='progress-bar' role='img' aria-label='"+fmt(k.overall,1)+"%'><i style='width:"+Math.min(100,k.overall).toFixed(1)+"%'></i><span class='num'>"+fmt(k.overall,1)+"% "+T("complete")+"</span></div>"+
      "<div class='row-fields'><label class='fld w-sm'><span>Date</span><input type='date' value='"+h(c.date||"")+"' data-chg='certField' data-k='date' data-id='"+h(c.id)+"'"+(draft?"":" disabled")+"></label><label class='fld w-sm'><span>Retention %</span><input type='number' step='0.5' value='"+h(num(c.retentionPct,5))+"' data-chg='certField' data-k='retentionPct' data-id='"+h(c.id)+"'"+(draft?"":" disabled")+"></label></div>"+
      "<div class='tbl-wrap'><table class='cert'><thead><tr><th>Item</th><th class='r'>Contract amount</th><th class='r'>Previous %</th><th class='r'>Complete to date %</th><th class='r'>Value to date</th><th class='r'>This period</th></tr></thead><tbody>";
    let lastT=null;
    k.rows.forEach(r=>{ if(r.trade!==lastT){ lastT=r.trade; s+="<tr class='bill-h'><td colspan='6'>"+h(r.trade)+"</td></tr>"; }
      s+="<tr><td>"+h(r.desc)+" <span class='muted small'>"+h(r.unit)+"</span></td><td class='r num'>"+fmt(r.amt,2)+"</td><td class='r num muted'>"+fmt(r.pp,1)+"%</td><td class='r'>"+(draft?"<input class='pct-in num' type='number' min='0' max='100' step='5' value='"+h(r.pc)+"' data-chg='certPct' data-id='"+h(c.id)+"' data-key='"+h(r.key)+"' aria-label='%'>":"<span class='num'>"+fmt(r.pc,1)+"%</span>")+"</td><td class='r num'>"+fmt(r.v,2)+"</td><td class='r num strong'>"+fmt(r.period,2)+"</td></tr>"; });
    s+="</tbody></table></div>"+
      "<div class='tender-grid cert-sum'>"+
      "<div class='tg-row'><span>Gross value of work done to date</span><span></span><b class='num'>"+money(k.toDate)+"</b></div>"+
      "<div class='tg-row'><span>Less retention</span><span class='num'>"+fmt(k.ret*100,1)+"%</span><b class='num'>− "+money(k.retention)+"</b></div>"+
      "<div class='tg-row'><span>Net value to date</span><span></span><b class='num'>"+money(k.netToDate)+"</b></div>"+
      "<div class='tg-row'><span>Less previously certified</span><span></span><b class='num'>− "+money(k.prevNet)+"</b></div>"+
      "<div class='tg-row total'><span>Amount due this certificate</span><span></span><b class='num'>"+money(k.due)+"</b></div></div></div>";
  } else s+="<div class='empty-card'><h3>No certificates yet</h3><p>Start the first one when work begins on site.</p></div>";
  // actuals
  const rows=boqRows(items); const trades=aggregateByTrade(rows);
  const est={}; trades.forEach(t=>est[t.trade]=t.amt); const act={}; actuals.forEach(a=>act[a.trade]=(act[a.trade]||0)+num(a.amount));
  const all=[...new Set(Object.keys(est).concat(Object.keys(act)))];
  s+="<div class='card'><div class='card-h'><h3>Actual costs against estimate</h3>"+(canWrite?"<button class='btn small' data-act='addActual'>+ Record a purchase or payment</button>":"")+"</div>";
  if(all.length){
    s+="<div class='tbl-wrap'><table><thead><tr><th>Trade</th><th class='r'>Estimate (direct)</th><th class='r'>Actual to date</th><th class='r'>Remaining</th><th>Used</th></tr></thead><tbody>";
    all.forEach(t=>{ const e=est[t]||0, a=act[t]||0, pct=e>0?a/e*100:(a>0?999:0);
      s+="<tr><td>"+h(t)+"</td><td class='r num'>"+fmt(e,2)+"</td><td class='r num'>"+fmt(a,2)+"</td><td class='r num "+(e-a<0?"up":"")+"'>"+fmt(e-a,2)+"</td><td><span class='mini-bar "+(pct>100?"over":pct>85?"near":"")+"'><i style='width:"+Math.min(100,pct).toFixed(0)+"%'></i></span> <span class='num small'>"+(pct>=999?"—":fmt(pct,0)+"%")+"</span></td></tr>"; });
    const te=Object.values(est).reduce((a,b)=>a+b,0), ta=Object.values(act).reduce((a,b)=>a+b,0);
    s+="</tbody><tfoot><tr><td>Total</td><td class='r num'>"+money(te)+"</td><td class='r num'>"+money(ta)+"</td><td class='r num'>"+money(te-ta)+"</td><td></td></tr></tfoot></table></div>";
  }
  if(actuals.length){
    s+="<h4 class='sub-h'>Recorded costs</h4><div class='tbl-wrap'><table><thead><tr><th>Date</th><th>Trade</th><th>Description</th><th>Supplier</th><th class='r'>Amount</th><th></th></tr></thead><tbody>";
    actuals.forEach(a=>{ s+="<tr><td class='num small'>"+h(a.date)+"</td><td>"+h(a.trade)+"</td><td>"+h(a.desc)+"</td><td>"+h(a.supplier||"")+"</td><td class='r num'>"+fmt(a.amount,2)+"</td><td class='acts'>"+(canWrite?"<button class='icon-btn danger' title='Delete' data-act='delActual' data-id='"+h(a.id)+"'>×</button>":"")+"</td></tr>"; });
    s+="</tbody></table></div>";
  } else s+="<p class='hint'>Record what you actually spend per trade to see where the project is over or under budget.</p>";
  return s+"</div>";
}
// Have the certificates changed on another device since this page read them? Then the page is drawn again and nothing is done. No answer = go on: what waits is looked at
// again before it is sent (oqPaper)
const certSig=L=>oqMark(L.map(c=>[c.id,num(c.no),c.status,c.status==="issued"?0:[c.pct||{},c.date||"",certTerms(c,null)]]).sort((a,b)=>a[0]<b[0]?-1:1));
async function certsMoved(){ const p=P; if(!navigator.onLine||OQ.length) return false; const was=netOnline; netOnline=true; let L; try{ L=await getAll("certs"); }catch(e){ if(!readErr(e)) throw e; netOnline=was&&netOnline; return false; }finally{ paintNet(); }   // asked also when the last question had no answer
  if(P!==p) return true; if(!netOnline||certSig(L)===certSig(certs)) return false; await movedOn(); return true; }
async function newCert(){ if(await certsMoved()) return;
  const prev=certBefore({no:Infinity});   // the terms go on: they are totals to date
  const c=Object.assign({no:certs.reduce((a,x)=>Math.max(a,num(x.no)),0)+1,status:"draft",date:new Date().toISOString().slice(0,10),pct:prev?Object.assign({},prev.pct):{},createdAt:Date.now()},certTerms({},prev));
  const ref=await pcol("certs").add(c); certs.push(Object.assign({id:ref.id},c)); certSel=ref.id; render();
}
const OTHER_ISSUED="Another person issued a certificate at the same time. Look at the certificates again.";
async function issueCert(id){
  const c=certs.find(x=>x.id===id), p=P, root=projRoot; if(!c||c.status==="issued") return; const stop=t=>infoBox(T("The certificate was not issued"),"<p>"+h(T(t))+"</p>");
  if(conBad()) return stop(CON_BAD);
  const first=!certs.some(x=>x.status==="issued"), net=()=>navigator.onLine&&!OQ.length; let con=null;
  if(first&&!net()) return stop("The first certificate also fixes the contract. Connect to the internet to issue it.");
  if(first) con=conMake("cert",c);
  else{ if(!conOn()) await conOld(true); if(P!==p) return; if(!conOn()) return stop("The contract is not fixed yet. Connect to the internet to issue this certificate."); }
  const K=certPairs(c,con); if(first&&pZero(K.S.gross)) return stop("This certificate has no value yet. Enter the work done first.");
  // materials on site are measured again for every certificate: work went up and they did not change = ask
  const t=certTerms(c,certBefore(c)), b=certBefore(c), up=K.rows.reduce((a,r)=>pAdd(a,r.perP),pZ()), stay=b&&t.mos>0&&t.mos===num(b.mos)&&t.mosCur===normCur(b.mosCur)&&up.IQD+up.USD*fxRate()>0&&!pZero(up);
  if(!await confirmBox("Issue certificate?","IPC "+c.no+": "+h(fmtPair(K.S.payable))+". "+h(T("After issuing, its percentages are locked."))+(stay?"<br><br>"+h(T("Materials on site are still {0}. Correct?").replace("{0}",fmtPair(pOf(t.mos,t.mosCur)))):"")+(con?"<br><br>"+h(T("This also fixes the contract at {0}. Later changes to the bill do not change it; use a variation order.").replace("{0}",fmtPair(conTotal(con)))):""),"Issue")) return;
  const n=certs.filter(x=>x.status==="issued").length; if(await certsMoved()) return certs.filter(x=>x.status==="issued").length>n?stop(OTHER_ISSUED):undefined;   // the figures above rest on what this page read
  if(first){ try{ // the contract first, straight to the database and read back; only then the certificate
      const other=(await rawGet(root+"/certs")).some(x=>x.status==="issued"); const kept=other?null:await conSave(root,con); if(P!==p) return;
      if(other||kept.key!==con.key){ await loadSite(); render(); return stop(OTHER_ISSUED); }
      contract=kept;
    }catch(e){ if(!netErr(e)) throw e; return stop("The first certificate also fixes the contract. Connect to the internet to issue it."); } }
  const patch=certPatch(c,K);
  await pdoc("certs",id).update(patch); Object.assign(c,patch); scheduleShareSync(); render(); toast("Certificate issued");
}
async function addActual(){
  const tr=[...new Set(aggregateByTrade(boqRows(items)).map(t=>t.trade))];
  const f=await openModal({title:"Record actual cost", ok:"Save", fields:[
    {name:"date",label:"Date",type:"date",value:new Date().toISOString().slice(0,10)},
    {name:"trade",label:"Trade",type:"select",value:tr[0]||"Other",options:tr.concat(["Other"])},
    {name:"desc",label:"Description",placeholder:"e.g. 200 bags cement"},{name:"supplier",label:"Supplier (optional)"},
    {name:"amount",label:"Amount",type:"number",step:"any"},curField(),fxField()]});
  if(!f||!num(f.amount)) return;
  const a={date:f.date,trade:f.trade,desc:f.desc,supplier:f.supplier,amount:num(f.amount),cur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),createdAt:Date.now(),by:profile?profile.username:""};
  const ref=await pcol("actuals").add(a); actuals.unshift(Object.assign({id:ref.id},a)); render(); toast("Saved");
}
async function exportCert(id){
  if(typeof XLSX==="undefined"||!downloadsCap) return toast("Downloads aren't available in this view");
  const c=certs.find(x=>x.id===id); const k=certCalc(c);
  const aoa=[["B.A.B.Y Engineering — "+P.name],["Interim payment certificate No. "+c.no,"","Date: "+(c.date||"")],[],["Trade","Item","Unit","Contract amount","Previous %","To date %","Value to date","This period"]];
  k.rows.forEach(r=>aoa.push([r.trade,r.desc,r.unit,r2(r.amt),r.pp,r.pc,r2(r.v),r2(r.period)]));
  aoa.push([],["","Gross value of work done to date","","","","","",r2(k.toDate)],["","Less retention "+fmt(k.ret*100,1)+"%","","","","","",-r2(k.retention)],["","Net value to date","","","","","",r2(k.netToDate)],["","Less previously certified","","","","","",-r2(k.prevNet)],["","AMOUNT DUE ("+curCode()+")","","","","","",r2(k.due)],[],["Prepared with B.A.B.Y Engineering. Confidential — not for redistribution."]);
  const wb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(aoa); ws["!cols"]=[{wch:22},{wch:50},{wch:7},{wch:15},{wch:10},{wch:10},{wch:15},{wch:15}]; XLSX.utils.book_append_sheet(wb,ws,"IPC "+c.no);
  try{ await downloadsCap.save({filename:"B.A.B.Y Engineering - "+P.name.replace(/[\\/:*?"<>|]/g,"_")+" - IPC "+c.no+".xlsx",data:new Blob([XLSX.write(latinBook(wb),{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}); toast("Excel file ready"); }catch(e){ toast("Download was cancelled"); }
}
//@}

/* ============================================================
   9. REBAR CALCULATOR — bar schedule from element sizes
   ============================================================ */
function rebarCalc(cfg){
  const kgm=d=>BAR_KGM[String(d)]||(d*d/162); const cov=0.025, hook=d=>2*10*d/1000, lap=d=>40*d/1000, BL=C("bar_len")||12;
  const bars=[]; const add=(mark,d,n,len)=>{ if(n<=0||len<=0) return; const laps=len>BL?Math.ceil(len/BL)-1:0; const L=len+laps*lap(d); bars.push({mark,d,n,len:L,tot:n*L,kg:n*L*kgm(d)}); };
  const N=Math.max(1,parseInt(cfg.count,10)||1);
  if(cfg.type==="slab"||cfg.type==="footing"){
    const L=num(cfg.L), W=num(cfg.W), d=num(cfg.dia,12), s=num(cfg.sp,0.2);
    add(T("Bottom")+" X",d,N*(Math.floor((W-2*cov)/s)+1),L-2*cov+hook(d));
    add(T("Bottom")+" Y",d,N*(Math.floor((L-2*cov)/s)+1),W-2*cov+hook(d));
    if(cfg.type==="slab" && num(cfg.tdia)>0){ const td=num(cfg.tdia), ts=num(cfg.tsp,0.2);
      add(T("Top")+" X",td,N*(Math.floor((W-2*cov)/ts)+1),L-2*cov+hook(td)); add(T("Top")+" Y",td,N*(Math.floor((L-2*cov)/ts)+1),W-2*cov+hook(td)); }
  } else if(cfg.type==="beam"){
    const L=num(cfg.L), b=num(cfg.b,0.25), dp=num(cfg.dp,0.5);
    add(T("Bottom"),num(cfg.bd,16),N*num(cfg.bn,3),L+hook(num(cfg.bd,16)));
    add(T("Top"),num(cfg.td,12),N*num(cfg.tn,2),L+hook(num(cfg.td,12)));
    const sd=num(cfg.sd,8), ss=num(cfg.ss,0.15); add(T("Stirrups"),sd,N*(Math.floor(L/ss)+1),2*(b+dp-4*cov)+0.2);
  } else if(cfg.type==="column"){
    const H=num(cfg.H,3), a=num(cfg.a,0.3), b=num(cfg.b,0.3), vd=num(cfg.vd,16);
    add(T("Vertical"),vd,N*num(cfg.vn,8),H+lap(vd));
    const sd=num(cfg.sd,8), ss=num(cfg.ss,0.15); add(T("Ties"),sd,N*(Math.floor(H/ss)+1),2*(a+b-4*cov)+0.2);
  }
  return bars;
}
function rebarModal(target){
  const types={slab:"Slab",beam:"Beam",column:"Column",footing:"Footing"};
  const F_={slab:[["count","Number of identical slabs",1],["L","Length (m)",6],["W","Width (m)",5],["dia","Bottom bar Ø (mm)",12],["sp","Bottom spacing (m)",0.15],["tdia","Top bar Ø (mm), 0 = none",10],["tsp","Top spacing (m)",0.2]],
    beam:[["count","Number of identical beams",1],["L","Length (m)",5],["b","Width (m)",0.25],["dp","Depth (m)",0.5],["bn","Bottom bars (no.)",3],["bd","Bottom bar Ø (mm)",16],["tn","Top bars (no.)",2],["td","Top bar Ø (mm)",12],["sd","Stirrup Ø (mm)",8],["ss","Stirrup spacing (m)",0.15]],
    column:[["count","Number of identical columns",1],["H","Height (m)",3],["a","Side a (m)",0.3],["b","Side b (m)",0.3],["vn","Vertical bars (no.)",8],["vd","Vertical bar Ø (mm)",16],["sd","Tie Ø (mm)",8],["ss","Tie spacing (m)",0.15]],
    footing:[["count","Number of identical footings",1],["L","Length (m)",1.8],["W","Width (m)",1.8],["dia","Bar Ø (mm)",14],["sp","Spacing (m)",0.15]]};
  let type="slab"; const vals={};
  const m=modalShell("Rebar calculator","<div class='surf-pick'>"+Object.keys(types).map(k=>"<button type='button' class='sp"+(k===type?" on":"")+"' data-rt='"+k+"'>"+h(types[k])+"</button>").join("")+"</div><label class='fld'><span>Element name</span><input id='rbName' placeholder='e.g. First floor slab'></label><div id='rbF' class='row-fields'></div><div id='rbOut'></div>",{ok:"Add to project",wide:true});
  const $=q=>m.box.querySelector(q);
  function fields(){ $("#rbF").innerHTML=F_[type].map(f=>"<label class='fld w-sm'><span>"+h(f[1])+"</span><input type='number' step='any' data-rf='"+f[0]+"' value='"+h(vals[type+f[0]]!=null?vals[type+f[0]]:f[2])+"'></label>").join(""); $("#rbF").querySelectorAll("[data-rf]").forEach(el=>el.addEventListener("input",()=>{ vals[type+el.dataset.rf]=el.value; calc(); })); calc(); }
  function cfg(){ const c={type}; F_[type].forEach(f=>{ c[f[0]]=vals[type+f[0]]!=null?vals[type+f[0]]:f[2]; }); return c; }
  function calc(){ const b=rebarCalc(cfg()); const byD={}; b.forEach(x=>byD[x.d]=(byD[x.d]||0)+x.kg);
    $("#rbOut").innerHTML=b.length?"<div class='tbl-wrap'><table><thead><tr><th>Mark</th><th class='r'>Ø mm</th><th class='r'>No. of bars</th><th class='r'>Length each (m)</th><th class='r'>Total length (m)</th><th class='r'>Weight (kg)</th></tr></thead><tbody>"+b.map(x=>"<tr><td>"+h(x.mark)+"</td><td class='r num'>"+x.d+"</td><td class='r num'>"+x.n+"</td><td class='r num'>"+fmt(x.len,2)+"</td><td class='r num'>"+fmt(x.tot,1)+"</td><td class='r num'>"+fmt(x.kg,1)+"</td></tr>").join("")+"</tbody><tfoot><tr><td colspan='5'>Total</td><td class='r num'>"+fmt(b.reduce((a,x)=>a+x.kg,0),1)+" kg</td></tr></tfoot></table></div><p class='hint'>"+Object.keys(byD).map(d=>"Ø"+d+": "+fmt(byD[d],1)+" kg").join(" · ")+". "+h(T("Includes 25 mm cover, hooks and 40Ø laps on bars longer than one bar length."))+"</p>":"";
  }
  m.box.querySelectorAll("[data-rt]").forEach(b=>b.addEventListener("click",()=>{ type=b.dataset.rt; m.box.querySelectorAll("[data-rt]").forEach(x=>x.classList.toggle("on",x===b)); fields(); }));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  fields();
  m.box.querySelector("[data-ok]").onclick=()=>{ const b=rebarCalc(cfg()); const name=$("#rbName").value.trim()||T(types[type]); m.close();
    guard(async()=>{ const byD={}; b.forEach(x=>byD[x.d]=(byD[x.d]||0)+x.kg); const it=CAT_BY_ID.s_rebar;
      for(const d of Object.keys(byD)){ const data=newItemData(it,{dia:String(d)},target); data.qtyMode="manual"; data.quantity=r2(byD[d]); data.details=T("Rebar calculator")+": "+name; data.total=r2(data.quantity*data.unitCost); await saveItem(data); }
      await refreshTotals(); render(); toast("Rebar added"); }); };
}

/* ============================================================
   10. TENDER DOCUMENT (downloadable, print to PDF from your browser)
   ============================================================ */
// the heading of a column of numbers: "No." in the dictionary is the unit "pieces"
const thNo=()=>"<th>"+(({ar:"ت",ckb:"ژ",tr:"Sıra"})[LANG]||"No.")+"</th>";
// the trades and printed lines of the tender document, their amounts and the Rounding that ends them on the tender price (also the WhatsApp message)
function tenderPaper(){ const rows=boqRows(items), dir=()=>tenderOf(boqRows(items).reduce((a,x)=>a+x.amt,0)), d=c=>CUR_INFO[curOf(c)].dec;
  return tenderSums(aggregateByTrade(rows),dir().factor,{IQD:d("IQD"),USD:d("USD")},pk(pots(dir),"total")); }
async function exportTender(){
  if(!canExport||!downloadsCap) return toast("Downloads aren't available in this view");
  // asked for every document and never stored, so the breakdown cannot stay on by accident
  let split=false; if(canWrite){ const f=await openModal({title:"Tender document",ok:"Download",fields:[{name:"see",label:"What the client sees",type:"select",value:"final",options:[{value:"final",label:"Final price only"},{value:"split",label:"With direct cost, overheads, profit and wastage %"}],hint:"The client's copy shows the final price only. Turn the breakdown on only when you mean to send it."}]}); if(!f) return; split=f.see==="split"; }
  const paper=tenderPaper(); const t=tenderOf(1);
  const rtl=isRTL(); const tt=s=>h(T(s)); const TS=pots(()=>tenderOf(boqRows(items).reduce((a,x)=>a+x.amt,0))); const mny=k=>h(fmtPair(pk(TS,k)));
  const area=rooms.reduce((s,r)=>s+num(r.floorAreaM2)*roomMult(r),0);
  const cols=split?5:4;
  let bill=""; paper.trades.forEach((tr,i)=>{ bill+="<tr class='th'><td>"+(i+1)+"</td><td colspan='"+cols+"'>"+h(T(tr.trade))+"</td><td class='n'>"+h(fmtPair(tr.amt))+"</td></tr>";
    tr.lines.forEach((l,j)=>{ const e=l.e; bill+="<tr><td>"+(i+1)+"."+(j+1)+"</td><td>"+h(T(e.desc))+"</td><td>"+h(T(e.unit))+"</td><td class='n'>"+nf(l.qty,l.dq,l.dq)+"</td><td class='n'>"+h(fmtPair(l.rate))+"</td>"+(split?"<td class='n'>"+fmt(e.wp,1)+"%</td>":"")+"<td class='n'>"+h(fmtPair(l.amt))+"</td></tr>"; }); });
  const sum=paper.trades.map((tr,i)=>"<tr><td>"+(i+1)+"</td><td>"+h(T(tr.trade))+"</td><td class='n'>"+h(fmtPair(tr.amt))+"</td></tr>").join("");
  const foot=span=>"<tfoot>"+(pZero(paper.rounding)?"":"<tr><td></td><td"+span+">"+tt("Rounding")+"</td><td class='n'>"+h(fmtPair(paper.rounding))+"</td></tr>")+"<tr class='tot'><td></td><td"+span+">"+tt("Tender price")+"</td><td class='n'>"+mny("total")+"</td></tr></tfoot>";
  const doc="<!doctype html><html lang='"+(LANG==="ckb"?"ckb":LANG)+"' dir='"+(rtl?"rtl":"ltr")+"'><head><meta charset='utf-8'><title>"+h(P.name)+" — "+tt("Tender document")+"</title><style>"+
    "body{font-family:"+(rtl?"'Noto Sans Arabic',":"")+"'Segoe UI',Arial,sans-serif;color:#14202C;margin:0}@page{size:A4;margin:16mm}.pg{padding:28px 36px;page-break-after:always;position:relative}"+
    ".cover{min-height:92vh;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(#fff,#fff),repeating-linear-gradient(0deg,#e6eef7 0 1px,transparent 1px 24px);border:2px solid #0B5CAD}"+
    ".brand{font-weight:800;letter-spacing:.2em;color:#0B5CAD}h1{font-size:34px;margin:8px 0}h2{font-size:18px;border-bottom:2px solid #14202C;padding-bottom:6px}table{width:100%;border-collapse:collapse;font-size:11.5px}th,td{border:1px solid #c9d2dc;padding:5px 7px;text-align:start}th{background:#eef3f8}.n{text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}.th td{background:#f3f5f8;font-weight:700}"+
    ".tot td{font-weight:800;font-size:13px}.meta td{border:0;padding:3px 0}.sig{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:60px}.sig div{border-top:1px solid #14202C;padding-top:6px;font-size:12px}"+
    LH_CSS+".wm{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-size:64px;font-weight:800;color:rgba(11,92,173,.06);transform:rotate(-24deg);pointer-events:none}.foot{font-size:10px;color:#5A6878;margin-top:18px}</style></head><body>"+
    "<div class='wm'>"+h(brandName())+"</div>"+
    "<section class='pg cover'><div>"+letterheadHtml()+"<p class='brand'>"+tt("Tender document")+"</p></div><div><h1>"+h(P.name)+"</h1><table class='meta'><tr><td>"+tt("Client")+":</td><td>"+h(P.client||"—")+"</td></tr><tr><td>"+tt("Location")+":</td><td>"+h(P.location||"—")+"</td></tr><tr><td>"+tt("Built area")+":</td><td>"+fmt(area,1)+" "+tt("m²")+"</td></tr><tr><td>"+tt("Date")+":</td><td>"+h(fmtDate(Date.now()))+"</td></tr><tr><td>"+tt("Prepared by")+":</td><td>"+h(profile?profile.name+" (@"+profile.username+")":"")+"</td></tr></table></div>"+
    "<div><p style='font-size:13px'>"+tt("Tender price")+"</p><div style='font-size:30px;font-weight:800'>"+mny("total")+"</div></div></section>"+
    "<section class='pg'>"+letterheadHtml()+"<h2>"+tt("Summary")+"</h2><table><thead><tr>"+thNo()+"<th>"+tt("Trade")+"</th><th class='n'>"+tt("Amount")+"</th></tr></thead><tbody>"+sum+"</tbody>"+foot("")+"</table>"+
    (split?"<table style='margin-top:16px;width:60%'><tr><td>"+tt("Direct cost (materials + labour)")+"</td><td class='n'>"+mny("direct")+"</td></tr><tr><td>"+tt("Contingency")+" "+t.cp+"%</td><td class='n'>"+mny("c")+"</td></tr><tr><td>"+tt("Overheads")+" "+t.op+"%</td><td class='n'>"+mny("o")+"</td></tr><tr><td>"+tt("Profit")+" "+t.pp+"%</td><td class='n'>"+mny("p")+"</td></tr><tr class='tot'><td>"+tt("Tender price")+"</td><td class='n'>"+mny("total")+"</td></tr></table>":"")+
    "<p class='foot'>"+tt("Rates include materials, labour, wastage, contingency, overheads and profit. Quantities are net measured quantities.")+"</p></section>"+
    "<section class='pg'><h2>"+tt("Bill of quantities")+"</h2><table><thead><tr>"+thNo()+"<th>"+tt("Description")+"</th><th>"+tt("Unit")+"</th><th class='n'>"+tt("Quantity")+"</th><th class='n'>"+tt("Rate")+"</th>"+(split?"<th class='n'>"+tt("Waste %")+"</th>":"")+"<th class='n'>"+tt("Amount")+"</th></tr></thead><tbody>"+bill+"</tbody>"+foot(" colspan='"+cols+"'")+"</table>"+
    "<div class='sig'><div>"+tt("Prepared by")+"</div><div>"+tt("Checked by")+"</div><div>"+tt("Client approval")+"</div></div>"+
    "<p class='foot'>"+tt("Prepared with B.A.B.Y Engineering. Confidential — not for redistribution.")+"</p></section></body></html>";
  try{ await downloadsCap.save({filename:"B.A.B.Y Engineering - "+P.name.replace(/[\\/:*?"<>|]/g,"_")+" - Tender"+(split?" - with breakdown":"")+".html",data:new Blob([latinDigits(doc)],{type:"text/html"})}); toast("Tender document ready. Open it and print to PDF."); }catch(e){ toast("Download was cancelled"); }
}

/* ============================================================
   11. SUPPLIER QUOTATION REQUEST
   ============================================================ */
let rfqSel=new Set();
//@{full
function rfqOk(){ return canWrite||(typeof hasPerm==="function"&&!sharedMode&&hasPerm("buy")); }
//@}
//@{boq
function rfqOk(){ return canWrite; }
//@}
async function rfqDialog(){
  const list=()=>purchaseList(scopedItems()).filter(e=>concOpen(e.mat)==null&&(rfqSel.size===0||rfqSel.has(e.mat+"|"+e.unit))); let pl=list();
  if(!pl.length&&!concNote()) return toast("Tick materials in the list first");
  const f=await openModal({title:"Request a quotation", ok:"Create request", fields:[
    {name:"sup",label:"Supplier name",placeholder:"e.g. Al-Rafidain Building Materials"},{name:"loc",label:"Delivery to",value:P.location||""},
    {name:"by",label:"Needed by",type:"date"},{name:"lg",label:"Language",type:"select",value:LANG,options:[{value:"en",label:"English"},{value:"ar",label:"عربي"},{value:"ckb",label:"کوردی"},{value:"tr",label:"Türkçe"}]}],after:b=>{ if(!rfqSel.size) concInForm(b,b.querySelector("select"),null); }});
  if(!f) return; pl=list(); if(!pl.length) return toast(T("The office has not chosen yet: ready-mix or mixed on site."));
  const lg=f.lg, t=s=>trTo(s,lg,true);
  const lines=pl.map((e,i)=>(i+1)+". "+t(e.mat)+" — "+qtyOut(e.qty,e.unit)+" "+t(e.unit)).join("\n");
  const head={en:"Dear "+(f.sup||"Supplier")+",\n\nPlease quote your best price and delivery time for the following materials for our project \""+P.name+"\".",
    ar:"السادة "+(f.sup||"المورد")+" المحترمين،\n\nيرجى تزويدنا بأفضل سعر ومدة توريد للمواد التالية لمشروعنا \""+P.name+"\".",
    ckb:"بەڕێز "+(f.sup||"دابینکەر")+"،\n\nتکایە باشترین نرخ و ماوەی گەیاندن بۆ ئەم کەرەستانەی خوارەوە بۆ پرۆژەکەمان \""+P.name+"\" بنێرن.",
    tr:"Sayın "+(f.sup||"Tedarikçi")+",\n\n\""+P.name+"\" projemiz için aşağıdaki malzemelerin en iyi fiyatını ve teslim süresini bildirmenizi rica ederiz."}[lg];
  const tail={en:"\n\nDelivery to: "+(f.loc||"—")+"\nNeeded by: "+(f.by||"—")+"\nPrices in "+curOf(curCode())+", including delivery. Please state the validity of your offer.\n\nRegards,\n"+(profile?profile.name:""),
    ar:"\n\nمكان التسليم: "+(f.loc||"—")+"\nالمطلوب قبل: "+(f.by||"—")+"\nالأسعار بـ "+curOf(curCode())+" شاملة التوصيل. يرجى ذكر مدة صلاحية العرض.\n\nمع التقدير،\n"+(profile?profile.name:""),
    ckb:"\n\nشوێنی گەیاندن: "+(f.loc||"—")+"\nپێویستە پێش: "+(f.by||"—")+"\nنرخەکان بە "+curOf(curCode())+" بە گەیاندنەوە. تکایە ماوەی کارپێکردنی پێشنیارەکەتان دیاری بکەن.\n\nبە ڕێزەوە،\n"+(profile?profile.name:""),
    tr:"\n\nTeslim yeri: "+(f.loc||"—")+"\nGerekli tarih: "+(f.by||"—")+"\nFiyatlar "+curOf(curCode())+" cinsinden, nakliye dahil olmalıdır. Lütfen teklifinizin geçerlilik süresini belirtin.\n\nSaygılarımızla,\n"+(profile?profile.name:"")}[lg];
  const text=head+"\n\n"+lines+tail;
  const m=modalShell("Quotation request","<textarea id='rfqText' class='notr' rows='14' dir='"+(isRTL(lg)?"rtl":"ltr")+"'>"+h(text)+"</textarea><div class='btn-row'><button class='btn' id='rfqCopy'>Copy text</button>"+(canExport?"<button class='btn ghost' id='rfqDl'>Download as file</button>":"")+"</div>",{ok:"Done",cancel:false,wide:true});
  m.box.querySelector("[data-ok]").onclick=m.close; m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  m.box.querySelector("#rfqCopy").onclick=()=>{ const ta=m.box.querySelector("#rfqText"); try{ navigator.clipboard.writeText(ta.value).then(()=>toast("Copied"),()=>{ ta.select(); toast("Press Ctrl+C to copy"); }); }catch(e){ ta.select(); toast("Press Ctrl+C to copy"); } };
  const dl=m.box.querySelector("#rfqDl"); if(dl) dl.onclick=async()=>{ try{ await downloadsCap.save({filename:"RFQ - "+(f.sup||"Supplier").replace(/[\\/:*?"<>|]/g,"_")+".txt",data:new Blob(["﻿"+latinDigits(m.box.querySelector("#rfqText").value)],{type:"text/plain"})}); toast("Saved"); }catch(e){} };
}

//@{full
/* ============================================================
   12. TEAM EDITING — invite others to edit one project
   ============================================================ */
async function makeTeam(silent){
  if(!silent && !await confirmBox("Invite editors?","Anyone you send the invite link to can edit this project with you, after signing in. It stays private to the people you invite. You can reset the link at any time to remove everyone.","Create invite link")) return;
  toast("Setting up team project…");
  const key=newKey(), from=projRoot;
  await teamMove(key,{teamOwner:uid,teamKey:key,teamSince:Date.now()},()=>db.doc(from).set({kind:"teamref",key,name:P.name,joinedAt:Date.now(),clear:[from]}));
}
async function resetTeam(){
  if(!await confirmBox("Reset invite link?","Everyone who joined loses access. You get a new link to invite people again.","Reset link")) return;
  const key=newKey(), me=ownRoot(P.id), s=await db.doc(me).get(); if(s.queueOnly||!s.exists) throw noAnswer();
  const ok=await teamMove(key,{teamKey:key},()=>db.doc(me).update({key,clear:(s.data().clear||[]).concat(projRoot)}));
  toast(T(ok?"New invite link created":"New invite link created. The old link is not fully closed yet: the app finishes this when the connection is back."),ok?undefined:7000);
}
/* The project goes to a new place: it is copied and counted there, then the list of projects points to it, then this page works there, and only then the old place is
   emptied (teamClear). A signal that drops on the way loses nothing, and none of it is a step for Undo. Returns whether the old place is empty. */
async function teamMove(key,t,point){ const to="t/"+key+"/x/meta", from=projRoot; ugMute++;
  try{ try{ await copyProject(from,to,t); await point(); }catch(e){ await wipeProject(to).catch(()=>{}); throw e; }   // not copied, or refused: everything stays where it was
    projRoot=to; Object.assign(P,t); ugForget(); const pl=projects.find(x=>x.id===P.id); if(pl) Object.assign(pl,{kind:"teamref",key,teamOwner:P.teamOwner,clear:[from]}); }finally{ ugMute--; }
  const ok=await teamClear(P.id).catch(e=>{ console.warn("old place",e); return false; });
  scheduleShareSync();   // a copy that was due during the move was left out (linkNow in actions.js)
  try{ await loadProjects(); }catch(e){ if(!readErr(e)) throw e; } return ok; }
/* The places a project has left stand in the owner's own entry (clear). They are emptied once the server knows the new place; the record of the project goes first, so that nobody
   gets in any more. What a dropped signal leaves over follows when the waiting list is sent or the project is opened again (restClear in features3.js) */
let teamClearing=false;
async function teamClear(id){ const me=ownRoot(id); if(teamClearing||OQ.length||!navigator.onLine||!netOnline) return false; teamClearing=true;
  try{ for(let n=0;n<9;n++){ const s=await db.doc(me).get(), d=s.exists&&!s.queueOnly?s.data():{}, L=d.kind==="teamref"&&Array.isArray(d.clear)?d.clear:[]; if(!L.length) return true; const r=L[0];
      if(r===me) await wipeProject(me,true); else if(r!=="t/"+d.key+"/x/meta"&&/^t\/[^/]+\/x\/meta$/.test(r)){ await db.doc(r).delete(); await wipeProject(r,true); }
      if(OQ.length) return false; await db.doc(me).update({clear:L.length>1?L.slice(1):null}); if(OQ.length) return false; } return false; }
  catch(e){ if(!netErr(e)) throw e; return false; }finally{ teamClearing=false; } }
async function joinTeam(key){
  const root="t/"+key+"/x/meta"; const m=await db.doc(root).get();
  if(!m.exists){ document.getElementById("main").innerHTML="<div class='empty-card'><h3>This invite link doesn't work any more</h3><p>Ask the project owner for a new invite link.</p><button class='btn' data-act='home'>Go to my projects</button></div>"; return; }
  await loadProjects();
  let ref=projects.find(p=>p.kind==="teamref"&&p.key===key);
  if(!ref){ const r=await db.collection(SPACE()+"/p").add({kind:"teamref",key,name:m.data().name,joinedAt:Date.now()}); await loadProjects(); ref=projects.find(p=>p.id===r.id); toast("You joined "+m.data().name); }
  try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){}
  await openProject(ref.id);
}
function teamSection(){
  if(!P.teamKey) return "<div class='share-sec'><h4>Edit together</h4><p class='hint'>Invite colleagues to edit this project with you. Each person needs a B.A.B.Y Engineering account.</p><button class='btn small ghost' id='teamMake'>Create invite link</button></div>";
  const url=APP_URL+"#t-"+P.teamKey; const mine=P.teamOwner===uid;
  return "<div class='share-sec'><h4>Edit together</h4><p class='hint'>People who open this link can edit the project.</p><div class='copy-row'><input id='teamUrl' readonly value='"+h(url)+"'><button class='btn' id='teamCopy'>Copy</button></div>"+(mine?"<button class='btn small danger-ghost' id='teamReset'>Reset link (remove all editors)</button>":"")+"</div>";
}
//@}
