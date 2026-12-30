// The exact library files the app fetches, kept in vendor_test/ (not in git, 4 MB) so that no test needs the internet.
//   node tests_mr/libs.js     fetches the missing files once, from the addresses below, and checks every sha256
// The addresses are the ones in the app. xlsx 0.20.3 is byte for byte the file of cdn.sheetjs.com; pdf.js is Mozilla's pdfjs-dist.
//   const {lib}=require('./libs.js');  if(lib(route)) return;     answers a request for one of them, with the headers the real servers send
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const SP=process.env.MR_SP||path.resolve(__dirname,'..'), DIR=path.join(SP,'vendor_test');
const J='https://cdn.jsdelivr.net/npm/', C='https://cdnjs.cloudflare.com/ajax/libs/';
const LIBS={
 xlsx:   [J+'@e965/xlsx@0.20.3/dist/xlsx.full.min.js','xlsx-0.20.3.full.min.js','cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41'],
 pdfW:   [J+'pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs','pdf-4.10.38.legacy.worker.min.mjs','bd88805178a26c729db8c0107a5b630cb900ec070f4d8c7529a3e45530afd41d'],
 pdf:    [J+'pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs','pdf-4.10.38.legacy.min.mjs','44ec6f011027ee77791386b66c14876a5fc29e20bf0433c07c6726fff7212b72'],
 pdfOldW:[C+'pdf.js/3.11.174/pdf.worker.min.js','pdf-3.11.174.worker.min.js','feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b'],
 pdfOld: [C+'pdf.js/3.11.174/pdf.min.js','pdf-3.11.174.min.js','5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946'],
 // two copies that were here before: three.js (all versions) and the Excel library of 3.2.1 and older pages
 three:  [C+'three.js/r128/three.min.js','../vendor/package/build/three.min.js'],
 xlsxOld:['https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js','../xlsx.full.min.js']};
const file=k=>path.join(DIR,LIBS[k][1]), sum=b=>crypto.createHash('sha256').update(b).digest('hex'), seen=new Map();
function body(k){ if(!seen.has(k)){ if(!fs.existsSync(file(k))) throw new Error('test library missing: '+file(k)+' (run: node tests_mr/libs.js)');
  const b=fs.readFileSync(file(k)); if(LIBS[k][2]&&sum(b)!==LIBS[k][2]) throw new Error('test library changed: '+file(k)); seen.set(k,b); } return seen.get(k); }
const which=url=>Object.keys(LIBS).find(k=>LIBS[k][0]===url);
function lib(r){ const k=which(r.request().url()); if(!k) return false; r.fulfill({body:body(k),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}).catch(()=>{}); return true; }
module.exports={lib,which,body,LIBS,DIR};
if(require.main===module) (async()=>{ fs.mkdirSync(DIR,{recursive:true}); let bad=0;
  for(const k in LIBS){ if(!LIBS[k][2]) continue; if(!fs.existsSync(file(k))){ const b=require('child_process').execFileSync('curl',['-sSfL','-m','120',LIBS[k][0]],{maxBuffer:1e8}); if(sum(b)===LIBS[k][2]) fs.writeFileSync(file(k),b); }
    try{ body(k); console.log('ok',LIBS[k][1]); }catch(e){ bad++; console.log('FAIL',e.message); } } process.exit(bad?1:0); })();
