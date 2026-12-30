/* ============================================================
   CONSUMPTION RATES — typical Iraqi site figures, editable by the
   user in the Rate library tab (saved for all projects).
   ============================================================ */
const CONS_DEFS = [
  ["Mortar & concrete","mortar_dry","Dry-volume factor for mortar","×",1.27],
  ["Mortar & concrete","cement_density","Cement bulk density","kg/m³",1440],
  ["Mortar & concrete","bag_kg","Cement bag size","kg",50],
  ["Mortar & concrete","c_C20/25","Cement for C20/25 concrete","kg/m³",300],
  ["Mortar & concrete","c_C25/30","Cement for C25/30 concrete","kg/m³",350],
  ["Mortar & concrete","c_C30/37","Cement for C30/37 concrete","kg/m³",400],
  ["Mortar & concrete","c_C35/45","Cement for C35/45 concrete","kg/m³",430],
  ["Mortar & concrete","c_C40/50","Cement for C40/50 concrete","kg/m³",460],
  ["Mortar & concrete","conc_sand","Sand per m³ of concrete","m³",0.45],
  ["Mortar & concrete","conc_gravel","Gravel per m³ of concrete","m³",0.85],
  ["Masonry","blocks_m2","Hollow blocks 40x20 per m² of wall","pcs/m²",12.5],
  ["Masonry","mortar_b20","Mortar for 20 cm block wall","m³/m²",0.012],
  ["Masonry","mortar_b15","Mortar for 15 cm block wall","m³/m²",0.009],
  ["Masonry","mortar_b10","Mortar for 10 cm block wall","m³/m²",0.006],
  ["Masonry","aac_m2","AAC blocks 60x20 per m²","pcs/m²",8.33],
  ["Masonry","aac_adh","AAC thin-set adhesive","kg/m²",4],
  ["Masonry","bricks_m2","Clay bricks per m²","pcs/m²",60],
  ["Masonry","mortar_brick","Mortar for brick wall","m³/m²",0.025],
  ["Masonry","stone_bed","Mortar bed under stone / marble","m³/m²",0.03],
  ["Tiling","tile_adh","Tile adhesive","kg/m²",5],
  ["Tiling","adh_bag","Adhesive bag size","kg",25],
  ["Tiling","grout","Tile grout","kg/m²",0.4],
  ["Tiling","skirt_len","Skirting tile length","m",0.6],
  ["Plaster & paint","cov_primer","Primer coverage per coat","m²/L",12],
  ["Plaster & paint","cov_emulsion","Emulsion paint coverage per coat","m²/L",10],
  ["Plaster & paint","cov_epoxy","Epoxy / metal paint coverage per coat","m²/L",8],
  ["Plaster & paint","cov_ext","Exterior paint coverage per coat","m²/L",6],
  ["Plaster & paint","putty","Putty / skim coat per coat","kg/m²",0.8],
  ["Plaster & paint","putty_bag","Putty bag size","kg",20],
  ["Plaster & paint","gyp_plaster","Gypsum plaster per mm thickness","kg/m²",0.95],
  ["Plaster & paint","gyp_bag","Gypsum plaster bag size","kg",25],
  ["Plaster & paint","texture","Textured paint","kg/m²",1.5],
  ["Plaster & paint","wallpaper_roll","Wallpaper roll coverage","m²",5.3],
  ["Floor & waterproofing","selflevel","Self-leveling compound per mm","kg/m²",1.6],
  ["Floor & waterproofing","liquidwp","Liquid waterproofing per coat","kg/m²",0.75],
  ["Floor & waterproofing","epoxy","Epoxy floor coating per coat","kg/m²",0.3],
  ["Floor & waterproofing","memb_roll","Membrane roll area","m²",10],
  ["Floor & waterproofing","memb_lap","Membrane overlap factor","×",1.15],
  ["Floor & waterproofing","bit_primer","Bitumen primer","L/m²",0.3],
  ["Drywall & ceilings","board_area","Gypsum board sheet area (1.2 x 2.4)","m²",2.88],
  ["Drywall & ceilings","screws","Drywall screws per board layer","pcs/m²",20],
  ["Drywall & ceilings","compound","Joint compound per layer","kg/m²",0.4],
  ["Drywall & ceilings","main_ch","Ceiling main channel","mL/m²",0.9],
  ["Drywall & ceilings","furring","Ceiling furring channel","mL/m²",2.5],
  ["Drywall & ceilings","studs","Partition studs","mL/m²",1.8],
  ["Drywall & ceilings","grid_tile","Grid ceiling tile area (60x60)","m²",0.36],
  ["Drywall & ceilings","pvc_panel","PVC ceiling panel area","m²",1.5],
  ["Steel & formwork","bar_len","Rebar bar length","m",12],
  ["Steel & formwork","tie_wire","Tie wire per kg of rebar","kg/kg",0.01],
  ["Steel & formwork","ply_uses","Formwork plywood re-uses","uses",5],
  ["Other","roof_tiles","Roof tiles per m²","pcs/m²",10],
  ["Other","pavers","Interlock pavers per m²","pcs/m²",50],
  ["Other","sealant_cart","Sealant run per 300 ml cartridge","mL",6],
  ["Other","cable_roll","Cable roll length","m",100]
];
const CONS = {}; CONS_DEFS.forEach(r=>{ CONS[r[1]]={group:r[0],label:r[2],unit:r[3],def:r[4]}; });
let consOverride = {};
function C(k){ const v=consOverride[k]; return (v!=null && isFinite(v)) ? v : (CONS[k]?CONS[k].def:0); }

/* ============================================================
   PURCHASE-LIST BREAKDOWNS
   q is the GROSS quantity (net + wastage), so no waste is added here.
   each returns [[material, unit, qty], ...]
   ============================================================ */
function tileAreaM2(s){
  const m = String(s||"").match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i);
  return m ? (parseFloat(m[1])/100)*(parseFloat(m[2])/100) : null;
}
function cementBag(){ return "Cement ("+C("bag_kg")+" kg bag)"; }
function mortarMix(vol, r){
  r = r>0 ? r : 4;
  const dry = vol*C("mortar_dry");
  return [[cementBag(),"bag", dry/(1+r)*C("cement_density")/C("bag_kg")], ["Sand","m3", dry*r/(1+r)]];
}
const BAR_KGM = {"8":0.395,"10":0.617,"12":0.888,"16":1.578,"20":2.466,"25":3.853};
const BD = {
  tile:(q,o,n)=>{ const ta=tileAreaM2(o.tile); const out=[];
    if(ta) out.push([n+(/\d+x\d+ cm/.test(n)?"":" ("+o.tile+" cm)"),"pcs",Math.ceil(q/ta)]); else out.push([n,"m2",q]);
    out.push(["Tile adhesive ("+C("adh_bag")+" kg bag)","bag",q*C("tile_adh")/C("adh_bag")],["Tile grout","kg",q*C("grout")]); return out; },
  stone:(q,o,n)=>[[n,"m2",q]].concat(mortarMix(q*C("stone_bed"),4)),
  plank:(q,o,n)=>[[n,"m2",q],["Underlay foam","m2",q]],
  waste:(q,o,n,u)=>[[n,u,q]],
  epoxy:(q,o)=>[["Epoxy floor coating","kg",q*C("epoxy")*(o.coats||2)],["Epoxy primer","kg",q*0.2]],
  skirtTile:q=>[["Skirting tile "+Math.round(C("skirt_len")*100)+" cm","pcs",Math.ceil(q/C("skirt_len"))]],
  skirtWood:q=>[["Skirting length 2.4 m","pcs",Math.ceil(q/2.4)]],
  pieces24:(q,o,n)=>[[n+" 2.4 m length","pcs",Math.ceil(q/2.4)]],
  pieces3:(q,o,n)=>[[n+" 3 m length","pcs",Math.ceil(q/3)]],
  pipe4:(q,o,n)=>[[n+" 4 m length","pcs",Math.ceil(q/4)]],
  pipe6:(q,o,n)=>[[n+" 6 m length","pcs",Math.ceil(q/6)]],
  cable:(q,o,n)=>[[n+" "+C("cable_roll")+" m roll","roll",Math.ceil(q/C("cable_roll"))]],
  mortar:(q,o)=>mortarMix(q*(o.thk||15)/1000, o.ratio),
  selflevel:(q,o)=>[["Self-leveling compound (25 kg bag)","bag",q*(o.thk||5)*C("selflevel")/25]],
  sandfill:(q,o)=>[["Sand","m3",q*(o.thk||50)/1000]],
  membrane:q=>[["SBS membrane roll "+C("memb_roll")+" m²","roll",Math.ceil(q*C("memb_lap")/C("memb_roll"))],["Bitumen primer","L",q*C("bit_primer")]],
  membrane2:q=>[["SBS membrane roll "+C("memb_roll")+" m²","roll",Math.ceil(q*2*C("memb_lap")/C("memb_roll"))],["Bitumen primer","L",q*C("bit_primer")]],
  liquidwp:(q,o,n)=>[[n,"kg",q*C("liquidwp")*(o.coats||2)],["Reinforcing fabric","m2",q*0.15]],
  board072:(q,o,n)=>[[n+" (1.2 x 0.6 m)","pcs",Math.ceil(q/0.72)]],
  block20:q=>[["Hollow block 40x20x20 cm","pcs",Math.ceil(q*C("blocks_m2"))]].concat(mortarMix(q*C("mortar_b20"),4)),
  block15:q=>[["Hollow block 40x20x15 cm","pcs",Math.ceil(q*C("blocks_m2"))]].concat(mortarMix(q*C("mortar_b15"),4)),
  block10:q=>[["Hollow block 40x20x10 cm","pcs",Math.ceil(q*C("blocks_m2"))]].concat(mortarMix(q*C("mortar_b10"),4)),
  aac:q=>[["AAC block 60x20x20 cm","pcs",Math.ceil(q*C("aac_m2"))],["Thin-set AAC adhesive (25 kg bag)","bag",q*C("aac_adh")/25]],
  brick:q=>[["Clay brick","pcs",Math.ceil(q*C("bricks_m2"))]].concat(mortarMix(q*C("mortar_brick"),4)),
  gypplaster:(q,o)=>[["Gypsum plaster ("+C("gyp_bag")+" kg bag)","bag",q*(o.thk||10)*C("gyp_plaster")/C("gyp_bag")]],
  putty:(q,o)=>[["Wall putty ("+C("putty_bag")+" kg bag)","bag",q*C("putty")*(o.coats||2)/C("putty_bag")]],
  paint12:(q,o,n)=>[[n,"L",q*(o.coats||1)/C("cov_primer")]],
  paint10:(q,o,n)=>[[n,"L",q*(o.coats||2)/C("cov_emulsion")]],
  paint8:(q,o,n)=>[[n,"L",q*(o.coats||2)/C("cov_epoxy")]],
  paint6:(q,o,n)=>[[n,"L",q*(o.coats||2)/C("cov_ext")]],
  texture:q=>[["Textured paint","kg",q*C("texture")]],
  wallpaper:q=>[["Wallpaper roll","roll",Math.ceil(q/C("wallpaper_roll"))],["Wallpaper adhesive","kg",q*0.2]],
  sheet297:(q,o,n)=>[[n+" sheet 1.22 x 2.44 m","pcs",Math.ceil(q/2.97)]],
  gyplining:(q,o,n)=>[[n.replace(/ lining/,"")+" (1.2 x 2.4 m)","pcs",Math.ceil(q/C("board_area"))],["Metal furring channel","mL",q*2.2],["Drywall screws","pcs",q*C("screws")],["Joint compound","kg",q*C("compound")],["Joint tape","mL",q*1.5]],
  gypceil:(q,o,n,u,g)=>[["Gypsum board 12.5 mm (1.2 x 2.4 m)","pcs",Math.ceil(q/C("board_area"))],["Main channel","mL",q*C("main_ch")],["Furring channel","mL",q*C("furring")],["Ceiling hanger","pcs",Math.ceil(q*1.2)],["Perimeter angle","mL",(g&&g.P)||0],["Drywall screws","pcs",q*C("screws")],["Joint compound","kg",q*C("compound")],["Joint tape","mL",q*1.5]],
  gyppart:q=>[["Gypsum board 12.5 mm (1.2 x 2.4 m)","pcs",Math.ceil(q*2/C("board_area"))],["Metal stud","mL",q*C("studs")],["Metal track","mL",q*0.8],["Drywall screws","pcs",q*2*C("screws")],["Joint compound","kg",q*2*C("compound")],["Joint tape","mL",q*3]],
  grid:(q,o,n,u,g)=>[["Ceiling tile 60x60 cm","pcs",Math.ceil(q/C("grid_tile"))],["Main tee","mL",q*0.84],["Cross tee 1.2 m","pcs",Math.ceil(q*1.4)],["Cross tee 0.6 m","pcs",Math.ceil(q*1.4)],["Wall angle","mL",(g&&g.P)||0],["Ceiling hanger","pcs",Math.ceil(q*0.8)]],
  pvc:(q,o,n,u,g)=>[["PVC ceiling panel","pcs",Math.ceil(q/C("pvc_panel"))],["Furring batten","mL",q*2.5],["PVC edge profile","mL",(g&&g.P)||0]],
  cornice:q=>[["Gypsum cornice 2 m length","pcs",Math.ceil(q/2)],["Cornice adhesive","kg",q*0.1]],
  sealant:q=>[["Silicone sealant cartridge 300 ml","pcs",Math.ceil(q/C("sealant_cart"))]],
  concrete:(q,o)=>{ const kg=C("c_"+o.grade)||350;
    const out=[[cementBag()+" for "+(o.grade||"concrete"),"bag",q*kg/C("bag_kg")],["Fine sand","m3",q*C("conc_sand")],["Coarse gravel 20 mm","m3",q*C("conc_gravel")],["Ready-mix alternative "+(o.grade||""),"m3",q]];
    if(o.rebar) out.push(["Rebar Grade 60 (allowance)","kg",q*o.rebar]); return out; },
  rebar:(q,o)=>{ const kgm=BAR_KGM[o.dia]||0.888;
    return [["Rebar Ø"+(o.dia||12)+" mm, "+C("bar_len")+" m bar","pcs",Math.ceil(q/(kgm*C("bar_len")))],["Tie wire","kg",q*C("tie_wire")]]; },
  formply:q=>[["Phenolic plywood 18 mm (1.22 x 2.44 m)","pcs",Math.ceil(q/2.97/Math.max(1,C("ply_uses")))],["Formwork release oil","L",q*0.1]],
  rooftile:(q,o,n)=>[[n,"pcs",Math.ceil(q*C("roof_tiles"))]],
  paving:q=>[["Interlock paver 20x10 cm","pcs",Math.ceil(q*C("pavers"))],["Bedding sand","m3",q*0.05]]
};

