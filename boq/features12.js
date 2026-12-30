/* ============================================================
   v26 — bring your old Google Sheet / Excel into the cash book,
   the workers list and past wage payments. Paste cells copied from
   Google Sheets, or upload .xlsx / .csv. Every import can be undone.
   ============================================================ */
let imports=[];
const IMP_KINDS={cash:["Cash book entries",[["date","Date",1],["desc","Description"],["cat","Category"],["in","Money in"],["out","Money out"],["amount","Amount (one column)"],["type","In / out column"],["cur","Currency"],["fx","Exchange rate"]]],
  workers:["Workers list",[["name","Name",1],["trade","Trade"],["wage","Daily wage"],["cur","Currency"],["phone","Phone"]]],
  wages:["Past wage payments",[["name","Worker name",1],["date","Date",1],["amount","Amount paid",1],["cur","Currency"],["note","Note"]]]};
const IMP_GUESS={date:/date|تاريخ|بەروار|^day$|يوم/i,desc:/desc|detail|item|bayan|بيان|تفاصيل|وصف|شرح|وردەکاری|ڕوونکردنەوە|بابەت|particular/i,cat:/categ|account|حساب|فئة|بند|پۆل/i,
  in:/^in$|income|receiv|credit|deposit|وارد|مقبوض|داخل|دائن|هاتوو|وەرگیراو/i,out:/^out$|expens|spent|paid out|debit|withdraw|صادر|مصروف|مدفوع|خارج|مدين|ڕۆیشتوو|خەرج/i,amount:/amount|total|value|sum|paid|مبلغ|قيمة|المجموع|بڕ|کۆ|پارە/i,type:/^type$|in\s*\/\s*out|direction|النوع|جۆر/i,
  cur:/curr|عملة|دراو|ccy/i,fx:/rate|سعر الصرف|نرخ/i,name:/name|worker|employee|اسم|عامل|ناو|کرێکار/i,trade:/trade|job|position|مهنة|وظيفة|پیشە/i,wage:/wage|daily|salary|أجر|يومية|راتب|کرێ|مووچە/i,phone:/phone|mobile|tel|هاتف|موبايل|تەلەفۆن|مۆبایل/i,note:/note|remark|ملاحظ|تێبینی/i};
const digitsEn=s=>String(s==null?"":s).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d));
function impNum(v){ if(typeof v==="number") return v; let s=digitsEn(v).trim(); if(!s) return NaN; let neg=/^\(.*\)$/.test(s)||/^-|-$|−/.test(s); s=s.replace(/٫/g,".").replace(/[٬,\s]/g,"").replace(/[^0-9.]/g,""); if(!s) return NaN; const n=parseFloat(s); return isFinite(n)?(neg?-n:n):NaN; }
function impCur(cell,amountCell,def){ const t=String(cell||"")+" "+String(amountCell||""); const tests=[["USD",/usd|\$|dollar|دولار|دۆلار|dolar/i],["IQD",/iqd|dinar|دينار|دینار|د\.ع/i],["EUR",/eur|€|euro|يورو|یۆرۆ|avro/i],["GBP",/gbp|£|pound|sterling|جنيه|پاوەند|sterlin/i],["TRY",/\btry\b|₺|lira|ليرة|لیرە|\btl\b/i]]; for(const [code,re] of tests){ if(re.test(t)){ const s=slotOf(code); if(s) return s; } } return def; }
function impDate(v){ if(v instanceof Date&&!isNaN(v)) return new Date(v.getTime()-v.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  if(typeof v==="number"&&v>20000&&v<80000){ return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10); }
  const s=digitsEn(v).trim(); let m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if(m) return m[1]+"-"+m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0");
  m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/); if(m){ let a=+m[1], b=+m[2], y=+m[3]; if(y<100) y+=2000; let d=a, mo=b; if(b>12&&a<=12){ d=b; mo=a; } if(mo<1||mo>12||d<1||d>31) return ""; return y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0"); }
  const t=Date.parse(s); return isFinite(t)&&/[a-z]/i.test(s)?new Date(t).toISOString().slice(0,10):""; }
function impRows(text){ const lines=String(text).replace(/\r/g,"").split("\n").filter(l=>l.trim()); if(!lines.length) return []; const sep=lines[0].indexOf("\t")>=0?"\t":(lines[0].split(";").length>lines[0].split(",").length?";":",");
  return lines.map(l=>{ if(sep==="\t") return l.split("\t"); const out=[]; let cur="", q=false; for(let i=0;i<l.length;i++){ const c=l[i]; if(c==='"'){ if(q&&l[i+1]==='"'){ cur+='"'; i++; } else q=!q; } else if(c===sep&&!q){ out.push(cur); cur=""; } else cur+=c; } out.push(cur); return out; }); }
function impHeader(rows){ const r=rows[0]||[]; const txt=r.filter(c=>String(c).trim()&&isNaN(impNum(c))&&!impDate(c)).length; return txt>=Math.max(1,r.filter(c=>String(c).trim()).length*0.6); }
function impPlan(kind,rows,map,opt){
  const body=opt.header?rows.slice(1):rows; const out=[];
  body.forEach((r,i)=>{ const g=k=>map[k]!=null&&map[k]!==""?r[+map[k]]:undefined; const line=i+(opt.header?2:1);
    if(!r.some(c=>String(c==null?"":c).trim())) return;
    if(kind==="cash"){ const date=impDate(g("date")); if(!date){ out.push({line,skip:T("no date")}); return; }
      let inV=impNum(g("in")), outV=impNum(g("out")), amt=impNum(g("amount")); let dir=null, val=NaN;
      if(!isNaN(inV)&&inV!==0){ dir="in"; val=Math.abs(inV); } else if(!isNaN(outV)&&outV!==0){ dir="out"; val=Math.abs(outV); }
      else if(!isNaN(amt)&&amt!==0){ if(map.type!=null&&map.type!==""){ const t=String(g("type")||""); dir=/out|exp|paid|spent|debit|صادر|مصروف|مدفوع|خارج|ڕۆیشتوو|خەرج/i.test(t)?"out":/in|rec|inc|credit|وارد|مقبوض|داخل|هاتوو|وەرگیراو/i.test(t)?"in":null; } else dir=opt.sign==="out"?"out":opt.sign==="in"?"in":(amt<0?"out":"in"); val=Math.abs(amt); }
      if(!dir||!(val>0)){ out.push({line,skip:T("no amount")}); return; }
      const cur=impCur(g("cur"),g("in")||g("out")||g("amount"),opt.cur); const fx=impNum(g("fx"));
      out.push({line,date,dir,amount:r2(val),cur,fx:fx>0?fx:0,desc:String(g("desc")||"").trim().slice(0,300),cat:String(g("cat")||"").trim().slice(0,60)}); }
    else if(kind==="workers"){ const name=String(g("name")||"").trim(); if(!name){ out.push({line,skip:T("no name")}); return; } const w=impNum(g("wage")); out.push({line,name:name.slice(0,80),trade:String(g("trade")||"").trim().slice(0,60),wage:w>0?r2(w):0,cur:impCur(g("cur"),g("wage"),opt.cur),phone:String(g("phone")||"").trim().slice(0,40)}); }
    else { const name=String(g("name")||"").trim(), date=impDate(g("date")), a=impNum(g("amount")); if(!name||!date||!(Math.abs(a)>0)){ out.push({line,skip:T(!name?"no name":!date?"no date":"no amount")}); return; }
      out.push({line,name:name.slice(0,80),date,amount:r2(Math.abs(a)),cur:impCur(g("cur"),g("amount"),opt.cur),note:String(g("note")||"").trim().slice(0,200)}); }
  });
  return out;
}
function importModal(){
  let kind=hasPerm("cash")?"cash":"workers", rows=[], src="", map={}, opt={header:true,cur:"IQD",sign:"auto"};
  const kinds=Object.keys(IMP_KINDS).filter(k=>k==="cash"?hasPerm("cashEdit"):hasPerm("payrollEdit"));
  if(kinds.indexOf(kind)<0) kind=kinds[0];
  const m=modalShell(T("Import from Google Sheets or Excel"),"<div class='surf-pick' id='imK'>"+kinds.map(k=>"<button type='button' class='sp"+(k===kind?" on":"")+"' data-k='"+k+"'>"+h(T(IMP_KINDS[k][0]))+"</button>").join("")+"</div>"+
    "<ol class='imp-how'><li>"+h(T("In Google Sheets, select the cells (with the title row) and press Ctrl+C. Then click in the box below and press Ctrl+V."))+"</li><li>"+h(T("Or download the sheet (File → Download → Microsoft Excel) and upload it here."))+"</li></ol>"+
    "<div class='row-fields'><label class='fld grow'><span>"+h(T("Paste the cells here"))+"</span><textarea id='imPaste' rows='4' class='notr' placeholder='"+h(T("Date	Description	Amount	Currency"))+"'></textarea></label><label class='btn ghost imp-up'>⬆ "+h(T("Upload .xlsx / .csv"))+"<input type='file' id='imFile' accept='.xlsx,.xls,.csv,.ods,.tsv,.txt' hidden></label></div><div id='imSheet'></div><div id='imMap'></div><div id='imPrev'></div>",{ok:T("Import"),wide:true});
  const $=q=>m.box.querySelector(q); let wb=null;
  const autoMap=()=>{ map={}; const hdr=opt.header?(rows[0]||[]):[]; const used=new Set(); IMP_KINDS[kind][1].forEach(f=>{ const re=IMP_GUESS[f[0]]; if(!re) return; const i=hdr.findIndex((c,ci)=>!used.has(ci)&&re.test(String(c||"").trim())); if(i>=0){ map[f[0]]=String(i); used.add(i); } });
    if(kind==="cash"&&map.amount!=null&&(map.in!=null||map.out!=null)&&map.amount===map.in) delete map.amount; };
  const paintMap=()=>{ if(!rows.length){ $("#imMap").innerHTML=""; $("#imPrev").innerHTML=""; return; }
    const hdr=rows[0]||[]; const ncol=Math.max(...rows.slice(0,50).map(r=>r.length)); const colName=i=>(opt.header&&String(hdr[i]||"").trim()?String(hdr[i]).trim():T("Column")+" "+String.fromCharCode(65+(i%26)));
    $("#imMap").innerHTML="<h4 class='sub-h'>"+h(T("Match the columns"))+"</h4><label class='chk'><input type='checkbox' id='imHdr'"+(opt.header?" checked":"")+"> "+h(T("First row is the title row"))+"</label><div class='row-fields imp-map'>"+IMP_KINDS[kind][1].map(f=>"<label class='fld w-sm'><span>"+h(T(f[1]))+(f[2]?" *":"")+"</span><select data-mp='"+f[0]+"'><option value=''>—</option>"+[...Array(ncol)].map((_,i)=>"<option value='"+i+"'"+(map[f[0]]===String(i)?" selected":"")+">"+h(colName(i))+"</option>").join("")+"</select></label>").join("")+
      "<label class='fld w-sm'><span>"+h(T("Currency when not written"))+"</span><select id='imCur' class='notr'><option value='IQD'"+(opt.cur==="IQD"?" selected":"")+">"+curOptLabel("IQD")+"</option><option value='USD'"+(opt.cur==="USD"?" selected":"")+">"+curOptLabel("USD")+"</option></select></label>"+
      (kind==="cash"?"<label class='fld'><span>"+h(T("If there is only one amount column"))+"</span><select id='imSign'><option value='auto'"+(opt.sign==="auto"?" selected":"")+">"+h(T("Plus = received, minus = spent"))+"</option><option value='out'"+(opt.sign==="out"?" selected":"")+">"+h(T("Everything is money spent"))+"</option><option value='in'"+(opt.sign==="in"?" selected":"")+">"+h(T("Everything is money received"))+"</option></select></label>":"")+"</div>";
    $("#imHdr").onchange=e=>{ opt.header=e.target.checked; autoMap(); paintMap(); };
    $("#imMap").querySelectorAll("[data-mp]").forEach(s=>s.onchange=()=>{ map[s.dataset.mp]=s.value; paintPrev(); });
    $("#imCur").onchange=e=>{ opt.cur=e.target.value; paintPrev(); }; if($("#imSign")) $("#imSign").onchange=e=>{ opt.sign=e.target.value; paintPrev(); };
    paintPrev(); };
  const paintPrev=()=>{ const plan=impPlan(kind,rows,map,opt); const ok=plan.filter(x=>!x.skip), sk=plan.filter(x=>x.skip);
    let s="<h4 class='sub-h'>"+h(T("Preview"))+"</h4><div class='sum-strip'><div><span>"+h(T("Rows to import"))+"</span><b class='num'>"+ok.length+"</b></div><div class='"+(sk.length?"up":"")+"'><span>"+h(T("Rows skipped"))+"</span><b class='num'>"+sk.length+"</b></div>";
    if(kind==="cash"){ const tin=ok.filter(x=>x.dir==="in").reduce((a,x)=>pAdd(a,pOf(x.amount,x.cur)),pZ()), tout=ok.filter(x=>x.dir==="out").reduce((a,x)=>pAdd(a,pOf(x.amount,x.cur)),pZ()); s+="<div><span>"+h(T("Money in"))+"</span><b class='num'>"+h(fmtPair(tin))+"</b></div><div><span>"+h(T("Money out"))+"</span><b class='num'>"+h(fmtPair(tout))+"</b></div>"; }
    s+="</div><div class='tbl-wrap'><table class='imp-tbl'><thead><tr><th>#</th>"+(kind==="cash"?"<th>Date</th><th>"+h(T("In / out"))+"</th><th class='r'>Amount</th><th>"+h(T("Category"))+"</th><th>"+h(T("Description"))+"</th>":kind==="workers"?"<th>"+h(T("Name"))+"</th><th>"+h(T("Trade"))+"</th><th class='r'>"+h(T("Daily wage"))+"</th><th>"+h(T("Phone"))+"</th>":"<th>"+h(T("Worker"))+"</th><th>Date</th><th class='r'>Amount</th><th>"+h(T("Note"))+"</th>")+"</tr></thead><tbody>"+
      plan.slice(0,10).map(x=>x.skip?"<tr class='muted'><td class='num'>"+x.line+"</td><td colspan='5'>"+h(T("Skipped"))+": "+h(x.skip)+"</td></tr>":"<tr><td class='num'>"+x.line+"</td>"+(kind==="cash"?"<td class='num'>"+h(x.date)+"</td><td><span class='chip "+(x.dir==="in"?"ok":"")+"'>"+h(T(x.dir==="in"?"In":"Out"))+"</span></td><td class='r num'>"+nat(x.amount,x.cur)+"</td><td>"+h(x.cat)+"</td><td class='small'>"+h(x.desc)+"</td>":kind==="workers"?"<td>"+h(x.name)+"</td><td>"+h(x.trade)+"</td><td class='r num'>"+(x.wage?nat(x.wage,x.cur):"—")+"</td><td class='num'>"+h(x.phone)+"</td>":"<td>"+h(x.name)+"</td><td class='num'>"+h(x.date)+"</td><td class='r num'>"+nat(x.amount,x.cur)+"</td><td class='small'>"+h(x.note)+"</td>")+"</tr>").join("")+"</tbody></table></div>"+(plan.length>10?"<p class='hint'>"+h(T("Showing the first 10 rows."))+"</p>":"");
    $("#imPrev").innerHTML=s; };
  const useRows=(r,name)=>{ rows=r.map(x=>x.map(c=>c==null?"":c)).filter(x=>x.some(c=>String(c).trim()!=="")); src=name; opt.header=impHeader(rows); autoMap(); paintMap(); };
  const pickSheet=()=>{ if(!wb) return; const names=wb.SheetNames; $("#imSheet").innerHTML=names.length>1?"<label class='fld w-sm'><span>"+h(T("Sheet"))+"</span><select id='imSh'>"+names.map(n=>"<option>"+h(n)+"</option>").join("")+"</select></label>":"";
    const load=n=>useRows(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:""}),src); if($("#imSh")) $("#imSh").onchange=e=>load(e.target.value); load(names[0]); };
  $("#imPaste").addEventListener("input",()=>{ wb=null; $("#imSheet").innerHTML=""; useRows(impRows($("#imPaste").value),T("pasted")); });
  $("#imFile").addEventListener("change",async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; src=f.name;
    try{ if(/\.(csv|tsv|txt)$/i.test(f.name)){ wb=null; useRows(impRows(await f.text()),f.name); } else { if(!await xlsxLib()) return toast(T("The Excel library didn't load. Check your connection and reload.")); wb=XLSX.read(new Uint8Array(await f.arrayBuffer()),{type:"array",cellDates:true}); pickSheet(); } }catch(er){ toast(T("Couldn't read that file.")); } });
  m.box.querySelectorAll("#imK [data-k]").forEach(b=>b.onclick=()=>{ kind=b.dataset.k; m.box.querySelectorAll("#imK [data-k]").forEach(x=>x.classList.toggle("on",x===b)); autoMap(); paintMap(); });
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  $("[data-ok]").onclick=()=>{ const need=IMP_KINDS[kind][1].filter(f=>f[2]&&(map[f[0]]==null||map[f[0]]==="")); if(!rows.length) return toast(T("Paste the cells or upload a file first"));
    if(need.length) return toast(T("Choose a column for")+": "+need.map(f=>T(f[1])).join(", "));
    if(kind==="cash"&&[map.in,map.out,map.amount].every(v=>v==null||v==="")) return toast(T("Choose the money in / money out or amount column"));
    const plan=impPlan(kind,rows,map,opt).filter(x=>!x.skip); if(!plan.length) return toast(T("No rows to import")); m.close(); guard(()=>runImport(kind,plan,src)); };
}
async function runImport(kind,plan,src){
  const batch="imp"+Date.now().toString(36); const by=profile?profile.username:""; let n=0; const now=Date.now();
  const tick=()=>{ if(++n%40===0) toast(T("Importing…")+" "+n+" / "+plan.length); };
  if(kind==="cash"){ for(const x of plan){ if(x.dir==="in"){ const d={kind:"other",cat:x.cat||"",amount:x.amount,cur:x.cur,fx:x.fx||fxRate(),date:x.date,from:"",note:x.desc,imported:batch,by,createdAt:now+n}; const r=await pcol("receipts").add(d); receipts.push(Object.assign({id:r.id},d)); }
      else { const d={cat:x.cat||"Other expenses",desc:x.desc,amount:x.amount,cur:x.cur,fx:x.fx||fxRate(),date:x.date,paidTo:"",imported:batch,by,createdAt:now+n}; const r=await pcol("expenses").add(d); expenses.push(Object.assign({id:r.id},d)); } tick(); }
    receipts.sort(byDate); expenses.sort(byDate); }
  else if(kind==="workers"){ for(const x of plan){ if(workers.some(w=>w.name.trim().toLowerCase()===x.name.toLowerCase())){ tick(); continue; } const d={name:x.name,trade:x.trade||"General labour",phone:x.phone,wage:x.wage,cur:x.cur,otRate:0,active:true,imported:batch,createdAt:now+n}; const r=await pcol("workers").add(d); workers.push(Object.assign({id:r.id},d)); tick(); } }
  else { for(const x of plan){ let w=workers.find(y=>y.name.trim().toLowerCase()===x.name.toLowerCase());
      if(!w){ const d={name:x.name,trade:"General labour",phone:"",wage:0,cur:x.cur,otRate:0,active:true,imported:batch,createdAt:now+n}; const r=await pcol("workers").add(d); w=Object.assign({id:r.id},d); workers.push(w); }
      const d={workerId:w.id,from:x.date,to:x.date,days:0,ot:0,otRate:0,gross:x.amount,deduct:0,net:x.amount,cur:x.cur,fx:fxRate(),date:x.date,note:x.note,imported:batch,by,createdAt:now+n}; const r=await pcol("wagePays").add(d); wagePays.push(Object.assign({id:r.id},d)); tick(); } }
  const rec={batch,kind,rows:plan.length,src:src||"",by,at:Date.now()}; const r=await pcol("imports").add(rec); imports.unshift(Object.assign({id:r.id},rec));
  logAct("Imported sheet",T(IMP_KINDS[kind][0])+" · "+plan.length+" "+T("rows")+(src?" · "+src:""),kind==="cash"?"cash":"payroll"); scheduleShareSync(); render(); toast(T("Imported")+": "+plan.length+" "+T("rows")); }
async function undoImport(id){ const im=imports.find(x=>x.id===id); if(!im) return;
  if(!await confirmBox(T("Undo this import?"),h(T(IMP_KINDS[im.kind][0])+" · "+im.rows+" "+T("rows")+(im.src?" · "+im.src:"")),T("Undo import"))) return;
  for(const [col,list] of [["receipts",receipts],["expenses",expenses],["wagePays",wagePays],["workers",workers]]){ for(const x of list.filter(y=>y.imported===im.batch)){ if(col==="workers"&&wagePays.some(p=>p.workerId===x.id&&p.imported!==im.batch)) continue; await pdoc(col,x.id).delete(); } }
  receipts=receipts.filter(x=>x.imported!==im.batch); expenses=expenses.filter(x=>x.imported!==im.batch); wagePays=wagePays.filter(x=>x.imported!==im.batch); workers=workers.filter(x=>x.imported!==im.batch||wagePays.some(p=>p.workerId===x.id));
  await pdoc("imports",im.id).delete(); imports=imports.filter(x=>x.id!==im.id); logAct("Undid import",im.src||im.kind,im.kind==="cash"?"cash":"payroll"); scheduleShareSync(); render(); toast(T("Import undone")); }
function importsCard(){ const can=(hasPerm("cashEdit")||hasPerm("payrollEdit"))&&baseCanWrite&&!sharedMode&&!adminViewing; if(!can) return "";
  return "<div class='card imp-card'><div class='card-h'><h3>"+h(T("Bring in your old sheet"))+"</h3><button class='btn' data-act='importSheet'>⬆ "+h(T("Import from Google Sheets or Excel"))+"</button></div><p class='hint'>"+h(T("Keep your history: import the cash book, workers list and past wage payments from the Google Sheet or Excel file you used before."))+"</p>"+
    (imports.length?"<div class='tbl-wrap'><table><thead><tr><th>Date</th><th>"+h(T("What"))+"</th><th class='r'>"+h(T("Rows"))+"</th><th>"+h(T("Source"))+"</th><th>By</th><th></th></tr></thead><tbody>"+imports.map(x=>"<tr><td class='num small'>"+h(fmtDate(x.at))+"</td><td>"+h(T(IMP_KINDS[x.kind][0]))+"</td><td class='r num'>"+x.rows+"</td><td class='small'>"+h(x.src)+"</td><td class='small'>@"+h(x.by||"")+"</td><td class='acts'><button class='btn small danger-ghost' data-act='undoImport' data-id='"+h(x.id)+"'>"+h(T("Undo import"))+"</button></td></tr>").join("")+"</tbody></table></div>":"")+"</div>"; }
{ const _lc=loadCash; loadCash=async function(){ const on=here(); await _lc(); if(!on()) return; const L=await gAll("imports"); if(on()) imports=L.sort((a,b)=>(b.at||0)-(a.at||0)); }; }
{ const _rc=renderCash; renderCash=function(){ const s=_rc(); return P&&P.__cashOk?s+importsCard():s; }; }
Object.assign(ACT,{ importSheet:()=>importModal(), undoImport:d=>undoImport(d.id) });
["importSheet","undoImport"].forEach(a=>RO_ACTS.add(a));
