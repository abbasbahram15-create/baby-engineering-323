// Compare the owner's paper word table (summary.txt 107-122) with roomwords.json and the rule's own lists; then try the paper's claims on the rule.
const fs=require('fs');
const D='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/';
const {roomTypeOf,fold,W,STOP,JOIN}=require(D+'final/roomrule.js');
const J=require(D+'roomwords.json');
const L=fs.readFileSync(D+'finalcheck/summary.txt','utf8').split('\n').map(l=>l.replace(/^\d{3}  /,''));
const split=s=>s.split(/[,،]/).map(x=>x.trim()).filter(Boolean);
const rows=[];
for(let i=106;i<=117;i++){ const c=L[i].split(' | '); rows.push({label:c[0],latin:split(c[1]||''),arabic:split(c[2]||''),kurdish:split(c[3]||'')}); }
console.log('paper rows:',rows.length,' json rows:',J.rows.length);
let bad=0;
rows.forEach((r,i)=>{ const j=J.rows[i]; if(!j){console.log('NO JSON ROW',i,r.label);bad++;return;}
  for(const k of ['latin','arabic','kurdish']){ const a=r[k], b=j[k].map(w=>w.replace(/^\+/,''));
    const A=new Set(a),B=new Set(b);
    for(const w of a) if(!B.has(w)){console.log('PAPER ONLY',j.key,k,JSON.stringify(w));bad++;}
    for(const w of b) if(!A.has(w)){console.log('JSON ONLY',j.key,k,JSON.stringify(w));bad++;}
    if(a.join('|')!==b.join('|')&&a.length===b.length&&[...A].every(x=>B.has(x))) console.log('order differs',j.key,k);
  }
  console.log(' row',i+1,JSON.stringify(r.label),'<->',j.key,'/',j.label);
});
console.log('json keys:',Object.keys(J).join(','),' join:',JSON.stringify(J.join));
// stop words
const stopLine=L[119], sa=split(L[120]), sk=split(L[121]);
const m=stopLine.replace(/^.*?:\s*/,'').replace(/; and in Arabic and Kurdish:.*$/,'');
const sl=split(m);
const cmp=(name,a,b)=>{const A=new Set(a),B=new Set(b);for(const w of a)if(!B.has(w)){console.log('STOP PAPER ONLY',name,w);bad++;}for(const w of b)if(!A.has(w)){console.log('STOP RULE ONLY',name,w);bad++;}};
cmp('la',sl,STOP.la);cmp('ar',sa,STOP.ar);cmp('ku',sk,STOP.ku);
console.log('table/stop differences:',bad);
console.log('JOIN in rule:',JOIN.join(' | '),' + signs + & /');
// marked words (+) per row in the json
let plus=0; J.rows.forEach(r=>['latin','arabic','kurdish'].forEach(k=>r[k].forEach(w=>{if(w[0]==='+')plus++;}))); console.log('words marked + in json:',plus);
// claims
const t=(n,g)=>roomTypeOf(n,g);
const claims=[
 ['Master bathroom','bathroom'],['Master bedroom with bathroom','bedroom'],['صالة طعام','dining'],['Kitchen','kitchen'],['Kitchenette','kitchen'],['kit','kitchen'],
 ['حمام سباحة','other'],['غرفة ممرض','other'],['ممرض','other'],['ژووری کارەبا','other'],['ژووری کارەکەر','bedroom'],['هەولێر','other'],['نانخواردن','dining'],['ژووری نانخواردن','dining'],
 ['چوونە ژوور','corridor'],['چوونەژوور','corridor'],['Guest WC','bathroom'],['Guest bedroom','bedroom'],['misafir odası','living'],['Misafir odasi','living'],
 ['Building entrance','corridor'],['Bathroom lobby','bathroom'],['WC lobby','bathroom'],['Guest parking','living'],["Cook's room",'kitchen'],['Su deposu','store'],['ردهة المرضى','corridor'],
 ['Meeting hall','other'],['Prayer hall','other'],['Sports hall','other'],['صالة اجتماعات','other'],['هۆڵی کۆبوونەوە','other'],['Maid room',"bedroom"],["Maid's room",'bedroom'],
 ['First storey','other'],['Storey 2','other'],['Workshop','other'],['Work room','office'],['duş','bathroom'],['duşakabin','other'],['holding','other'],['Hol','corridor'],['Hall','living'],['hallway','corridor'],
 ['wic','store'],['Wicket','other'],['Shall','other'],['Bedroom and bathroom','bedroom'],['Bath + WC','bathroom'],['Kitchen / Dining','kitchen'],['غرفة نوم مع حمام','bedroom'],['نوم و حمام','bedroom'],['ژووری نوستن لەگەڵ حەمام','bedroom'],
 ['Yatak odası ve banyo','bedroom'],['Salon ile mutfak','living'],
 ['Guest room','living'],['غرفة الضيوف','living'],['ژووری میوان','living'],['غرفة ضيوف','living'],['Misafir','living'],
 ['Family room','living'],['Family bathroom','bathroom'],['Store','store'],['Laundry','store'],['Lavabo','bathroom'],['Powder room','bathroom'],
];
let cw=0; for(const [n,e] of claims){ const g=t(n); if(g!==e){cw++;console.log('CLAIM DIFFERS:',JSON.stringify(n),'got',g,'expected',e);} }
console.log('claims tried',claims.length,'differ',cw);
for(const g of ['living','bedroom','split']) console.log('GUEST='+g, ['Guest room','غرفة الضيوف','ژووری میوان','Misafir','Misafir odası','Guest WC','Guest bedroom','Guest lounge','ضيوف','مضيف','Guest suite','Guest house','غرفة نوم الضيوف','مجلس الضيوف','ژووری نوستنی میوان','حمام الضيوف'].map(n=>n+'='+t(n,g)).join(' ; '));
// look-alike letters claim: ي ى ێ ی · ك ک · ة ە ه · أ إ آ ا · ۆ و · ڵ ل · ڕ ر
const eq=(a,b)=>fold(a)===fold(b);
console.log('fold: ي=ى',eq('ي','ى'),'ي=ێ',eq('ي','ێ'),'ي=ی',eq('ي','ی'),'ك=ک',eq('ك','ک'),'ة=ە',eq('ة','ە'),'ة=ه',eq('ة','ه'),'أ=ا',eq('أ','ا'),'إ=ا',eq('إ','ا'),'آ=ا',eq('آ','ا'),'ۆ=و',eq('ۆ','و'),'ڵ=ل',eq('ڵ','ل'),'ڕ=ر',eq('ڕ','ر'));
console.log('Kurdish names typed on an Arabic keyboard:',['حمام','مطبخ','جيشتخانه','زوورى نوستن','ژوورى نوستن','ژووري نوستن','هول','هوڵ','ھۆڵ','ژووری دانیشتن','ژووری دانيشتن','كۆگا','كوگا'].map(n=>n+'='+t(n)).join(' ; '));
