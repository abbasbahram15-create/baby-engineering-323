// B.A.B.Y BOQ, acceptance D: the code of the hidden parts is NOT in the built BOQ file (cut out, not switched off),
// and nothing left in it calls a name that only the full app declares (each would be a ReferenceError at run time).
const fs=require('fs'),path=require('path'); const SP=path.join(__dirname,'..');
const {info}=require(SP+'/boq/edition/jsinfo.js');
const BOQ=process.env.BOQ_FILE||SP+'/boq/baby-boq.html', FULL=process.env.FULL_FILE||SP+'/boq/boq-takeoff.html';
// characteristic function names and screen builders of each hidden part (all exist in the full app)
const HIDDEN={
  'site (progress, payments, variations, schedule, diary, deliveries, site control, phone site mode)':['renderSiteControl','startSite','publishSite','renderSite','newCert','issueCert','editVariation','renderSchedule','schedTrades','renderDiary','diaryModal','addDelivery','loadDeliveries','renderSiteMode','reportForm','loadSiteReports','scPurchases','addLabourPay'],
  'quality, safety, RFIs, meetings, guarantees':['qcBody','sfBody','rfiForm','rfiRegister','meetForm','minutesDoc','guarCard','guarForm'],
  'store, buying and material requests':['loadStore','storeBody','addMove','renderMR','mrRequestForm','mrToBuyCard','mrPurchaseForm','mrReceive','renderInvoices','renderOwed','mrPaySupplier','loadMR','mrAllocate','quotesCard','scSubs','subStmt','scEquip','logEquip'],
  'cash book and payroll, documents':['renderCash','renderBook','addReceipt','addExpense','renderPayroll','payWorker','giveAdvance','renderDocs','uploadDocs','importModal','runImport'],
  'company dashboard and daily summary':['overviewHtml','projSummary','saveSummary','daySummary','dailyModal'],
  'team, people, roles and permissions, office tasks':['renderTeamTab','teamView','personModal','createPerson','savePersonAccess','permPicker','PERMS','hasPerm','myPerms','makeTeam','joinTeam','teamSection','loadMembers','otAdd','tasksCard'],
  'client link and site link':['clientUrl','publishClient','renderClient','openClient','clDecide','siteUrl','openWorker','renderWorker','workHash']
};
const fails=[];
if(!fs.existsSync(BOQ)) fails.push('no built BOQ file at '+BOQ);
else {
  const F=info(FULL), B=info(BOQ);
  for(const part in HIDDEN){ const missingInFull=HIDDEN[part].filter(n=>!F.bound.has(n)); if(missingInFull.length) fails.push('test list out of date, not in the full app: '+missingInFull.join(' '));
    const left=HIDDEN[part].filter(n=>B.bound.has(n)||B.used.has(n)); if(left.length) fails.push(part+': still in the BOQ file: '+left.join(' ')); }
  const dang=[...B.used.keys()].filter(n=>!B.bound.has(n)&&F.bound.has(n)).sort();
  if(dang.length) fails.push('names used but declared nowhere in the BOQ file ('+dang.length+'): '+dang.join(' '));
  const sz=f=>fs.existsSync(f)?fs.statSync(f).size+' bytes':'(not built)';
  console.log('sizes: baby-boq.html '+sz(BOQ)+', baby-boq.pub.html '+sz(BOQ.replace(/\.html$/,'.pub.html'))+'; full boq-takeoff.html '+sz(FULL)+', boq-takeoff.pub.html '+sz(FULL.replace(/\.html$/,'.pub.html')));
}
fails.forEach(f=>console.log('FAIL '+f));
if(fails.length){ console.log('FAIL b1_cut: '+fails.length); process.exit(1); } console.log('PASS b1_cut');
