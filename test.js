const {chromium}=require('playwright');
const fs=require('fs');
const page_html='<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'+fs.readFileSync('boq/boq-takeoff.html','utf8')+'</body></html>';
const mock=`
(()=>{const store={};let n=0;
function docs(path){const depth=path.split('/').length;return Object.keys(store).filter(k=>k.startsWith(path+'/')&&k.split('/').length===depth+1).map(k=>({id:k.split('/').pop(),data:()=>JSON.parse(JSON.stringify(store[k])),exists:true}));}
function col(path){const q={add:async d=>{const id='d'+(++n);store[path+'/'+id]=JSON.parse(JSON.stringify(d));return {id};},get:async()=>({docs:docs(path)}),orderBy:()=>q,limit:()=>q,doc:id=>dc(path+'/'+id)};return q;}
function dc(p){return {get:async()=>({exists:!!store[p],data:()=>JSON.parse(JSON.stringify(store[p]||{}))}),set:async d=>{store[p]=JSON.parse(JSON.stringify(d));},update:async d=>{store[p]=Object.assign(store[p]||{},JSON.parse(JSON.stringify(d)));},delete:async()=>{delete store[p];}};}
const db={collection:col,doc:dc};window.__store=store;
window.claude={use:async name=>name==='db'?db:name==='sample'?{limits:async()=>({images:{maxCount:1}}),json:async()=>({rooms:[{name:'Bedroom 1',type:'bedroom',length_m:4,width_m:3.5,doors:1,windows:1,confidence:'high'},{name:'Bath',type:'bathroom',length_m:2.4,width_m:1.8,doors:1,windows:0,confidence:'medium'}],notes:'test'})}:null};})();`;
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.route(/^https?:/,r=>r.abort()); await p.addInitScript(mock); await p.goto('file://'+process.cwd()+'/page.html'); await p.waitForTimeout(800); console.log('main:',(await p.textContent('#main')).slice(0,200), errs);
 await p.click('text=Create your first project');
 await p.fill('.modal [data-f="0"]','Test Villa'); await p.selectOption('.modal [data-f="1"]','building');
 await p.fill('.modal [data-f="2"]','2'); await p.fill('.modal [data-f="3"]','2'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 // select first apartment
 await p.click('.tr.d2 >> nth=0'); await p.waitForTimeout(200);
 await p.click('text=+ Room by dimensions');
 await p.fill('.modal [data-f="0"]','Master Bedroom'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','4');
 await p.click('.modal [data-ok]'); await p.waitForTimeout(800); console.log('main:',(await p.textContent('#main')).slice(0,200), errs);
 console.log('room items rows', await p.locator('table.items tbody tr').count());
 // add material: ceiling surface
 await p.click('text=+ Add material'); await p.waitForTimeout(200);
 await p.click('.modal .sp:has-text("Ceiling")');
 const opts=await p.$$eval('#mItem option',o=>o.map(x=>x.textContent)); console.log('ceiling options',opts.length, opts.slice(0,4).join(' | '));
 const bad=opts.filter(o=>/tile 60x60 cm \(m2\)|rebar|paint — matt/i.test(o)&&!/Mineral/.test(o)); console.log('non-ceiling leaks',bad);
 await p.click('.modal [data-ok]'); await p.waitForTimeout(400);
 await p.screenshot({path:'s_room.png',fullPage:true});
 // repeat unit x3, floor items
 await p.click('.tr.d2 >> nth=0'); await p.fill('input[data-chg="unitRepeat"]','3'); await p.press('input[data-chg="unitRepeat"]','Tab'); await p.waitForTimeout(400);
 await p.click('text=+ Structure, roof, MEP or site item'); await p.waitForTimeout(200);
 const gopts=await p.$$eval('.modal .sp',o=>o.map(x=>x.textContent)); console.log('general surfaces',gopts.join(','));
 await p.click('.modal [data-ok]'); await p.waitForTimeout(400);
 // image AI flow
 await p.setInputFiles('input[data-chg="img"]',{name:'plan.png',mimeType:'image/png',buffer:fs.readFileSync('s_room.png')}); await p.waitForTimeout(600);
 await p.click('text=Read dimensions with AI'); await p.waitForTimeout(600);
 console.log('ai rows', await p.locator('.ai-t tbody tr').count());
 await p.click('text=Add ticked rooms'); await p.waitForTimeout(1500);
 // DXF
 const dxf=["0","SECTION","2","HEADER","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","ENTITIES",
  "0","LWPOLYLINE","8","ROOMS","90","4","70","1","10","0","20","0","10","4000","20","0","10","4000","20","3000","10","0","20","3000",
  "0","TEXT","8","TXT","10","1500","20","1500","1","KITCHEN",
  "0","LWPOLYLINE","8","ROOMS","90","4","70","1","10","4000","20","0","10","6000","20","0","10","6000","20","3000","10","4000","20","3000",
  "0","TEXT","8","TXT","10","5000","20","1500","1","WC","0","ENDSEC","0","EOF"].join("\n");
 await p.setInputFiles('input[data-chg="dxf"]',{name:'plan.dxf',mimeType:'application/dxf',buffer:Buffer.from(dxf)}); await p.waitForTimeout(400);
 await p.click('.modal [data-ok]'); await p.waitForTimeout(400);
 console.log('detected', await p.locator('.det-i').allTextContents());
 await p.click('text=Add all'); await p.waitForTimeout(300); await p.click('.modal [data-ok]'); await p.waitForTimeout(2000);
 console.log('tree rooms', await p.locator('.tr.d3').allTextContents());
 await p.screenshot({path:'s_unit.png',fullPage:true});
 await p.click('text=Bill of quantities'); await p.waitForTimeout(400);
 console.log('kpis', await p.locator('.kpi').allTextContents());
 await p.screenshot({path:'s_boq.png',fullPage:false});
 await p.click('.tab:has-text("Purchase list")'); await p.waitForTimeout(300);
 console.log('purchase rows', await p.locator('tbody tr').count(), (await p.locator('tbody tr').allTextContents()).slice(0,5));
 await p.setViewportSize({width:400,height:850}); await p.click('.tab:has-text("Building")'); await p.waitForTimeout(300);
 await p.screenshot({path:'s_phone.png',fullPage:false});
 const ow=await p.evaluate(()=>document.documentElement.scrollWidth); console.log('phone scrollWidth',ow);
 console.log('errors',errs);
 await b.close();
})();
