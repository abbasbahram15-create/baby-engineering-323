/* ============================================================
   v23 — more materials common on Iraqi / Kurdistan sites
   (added to the same trades, so they appear in the same lists)
   ============================================================ */
Object.assign(BD,{
  // tiles laid on a mortar bed (mosaic / terrazzo, roof tiles)
  tileMortar:(q,o,n)=>{ const ta=tileAreaM2(o.tile); const out=[];
    if(ta) out.push([n+(/\d+x\d+ cm/.test(n)?"":" ("+o.tile+" cm)"),"pcs",Math.ceil(q/ta)]); else out.push([n,"m2",q]);
    return out.concat(mortarMix(q*C("stone_bed"),4),[["Tile grout","kg",q*C("grout")]]); },
  brick24:q=>[["Iraqi brick 24x11.5x7.5 cm","pcs",Math.ceil(q*2*C("bricks_m2"))]].concat(mortarMix(q*C("mortar_brick")*2.4,4)),
  thermo15:q=>[["Thermostone block 60x20x15 cm","pcs",Math.ceil(q*C("aac_m2"))],["Thin-set AAC adhesive (25 kg bag)","bag",q*C("aac_adh")*0.75/25]],
  thermo10:q=>[["Thermostone block 60x20x10 cm","pcs",Math.ceil(q*C("aac_m2"))],["Thin-set AAC adhesive (25 kg bag)","bag",q*C("aac_adh")*0.5/25]],
  hordi:q=>[["Hordi block 40x25x20 cm","pcs",Math.ceil(q*8)]],
  pieces2:(q,o,n)=>[[n+" 2 m length","pcs",Math.ceil(q/2)]],
  sheet288:(q,o,n)=>[[n+" (1.2 x 2.4 m)","pcs",Math.ceil(q/2.88)]]
});
G("floor","Floor Tiling",[
  ["f_porc80","Porcelain floor tile 80x80 cm","m2","floor_area",{tile:"80x80",waste:8},"tile"],
  ["f_porc100","Porcelain floor tile 100x100 cm","m2","floor_area",{tile:"100x100",waste:10},"tile"],
  ["f_woodlook","Wood-look porcelain plank 20x120 cm","m2","floor_area",{tile:"20x120",waste:10},"tile"],
  ["f_cer3030","Ceramic floor tile 30x30 cm","m2","floor_area",{tile:"30x30",waste:8},"tile"],
  ["f_mosaic","Mosaic (terrazzo) tile 40x40 cm on mortar bed","m2","floor_area",{tile:"40x40",waste:5},"tileMortar"],
  ["f_granite6060","Granite tile 60x60 cm","m2","floor_area",{tile:"60x60",waste:8},"tile"],
  ["f_helan","Helan stone (Mosul marble) flooring","m2","floor_area",{waste:10},"stone"],
  ["f_outdoor","Outdoor porcelain 20 mm 60x60 cm","m2","floor_area",{tile:"60x60",waste:8},"tile"],
  ["f_stairs","Marble stair treads and risers","mL","len",{len:10},null]
]);
G("floor","Timber & Resilient Flooring",[
  ["f_parquet","Solid wood parquet","m2","floor_area",{waste:8},"plank"],
  ["f_rubber","Rubber / sports flooring","m2","floor_area",{waste:5},"waste"]
]);
G("wall","Plaster & Render",[
  ["w_juss","Juss (gypsum) plaster — Iraqi","m2","wall_net",{thk:15},"gypplaster"],
  ["w_mesh","Fibreglass plaster mesh","m2","wall_net",{waste:10},"waste"]
]);
G("wall","Paints & Coatings",[
  ["w_plastic","Plastic emulsion paint (economy)","m2","wall_net",{coats:2},"paint10"],
  ["w_enamel","Oil / enamel paint (gloss)","m2","wall_net",{coats:2},"paint8"],
  ["w_venetian","Venetian / marble-effect plaster","m2","wall_net",{},"texture"],
  ["w_exttex","Exterior textured paint (granite-look)","m2","wall_net",{},"texture"]
]);
G("wall","Wall Tiling & Cladding",[
  ["w_porc60120","Porcelain wall tile 60x120 cm","m2","wall_partial",{h:2.8,tile:"60x120",waste:10},"tile"],
  ["w_tile2540","Ceramic wall tile 25x40 cm","m2","wall_partial",{h:2.4,tile:"25x40",waste:10},"tile"],
  ["w_glassmosaic","Glass mosaic sheet 30x30 cm","m2","wall_partial",{h:2.4,tile:"30x30",waste:10},"tile"],
  ["w_helan","Helan stone (Mosul marble) cladding","m2","wall_net",{waste:10},"stone"],
  ["w_wpc","WPC fluted wall panel","m2","wall_net",{waste:8},"waste"],
  ["w_3d","3D gypsum decorative panel","m2","wall_net",{waste:8},"waste"]
]);
G("wall","Drywall Linings",[
  ["w_cementboard","Cement board lining 12 mm","m2","wall_net",{waste:8},"sheet288"]
]);
G("wall","Masonry (this room's walls)",[
  ["w_thermo15","Thermostone block wall 60x20x15 cm","m2","wall_net",{},"thermo15"],
  ["w_thermo10","Thermostone block wall 60x20x10 cm","m2","wall_net",{},"thermo10"],
  ["w_brick24","Iraqi brick wall 24 cm (one brick thick)","m2","wall_net",{},"brick24"]
]);
G("ceiling","Ceiling Systems",[
  ["c_gyp_design","Gypsum board ceiling with drops and lighting coves","m2","ceiling_area",{waste:12},"gypceil"],
  ["c_wpc","WPC / PVC slat ceiling","m2","ceiling_area",{waste:8},"waste"],
  ["c_baffle","Metal baffle ceiling","m2","ceiling_area",{waste:5},"waste"]
]);
G("ceiling","Ceiling Finishes",[
  ["c_juss","Juss (gypsum) ceiling plaster","m2","ceiling_area",{thk:10},"gypplaster"]
]);
G("ceiling","Ceiling-Mounted Services",[
  ["c_chand","Chandelier point","No.","count",{count:1},null],
  ["c_fan","Ceiling fan point","No.","count",{count:1},null],
  ["c_ledstrip","LED strip light","mL","perimeter",{waste:5},null]
]);
G("openings","Doors",[
  ["d_security","Steel security door (main entrance)","No.","count",{count:1},null],
  ["d_alu","Aluminium door","No.","doors_count",{},null],
  ["d_upvc","uPVC door","No.","doors_count",{},null],
  ["d_hdf","HDF moulded door (economy)","No.","doors_count",{},null]
]);
G("openings","Windows & Glass",[
  ["win_alu_sg","Aluminium window, single glazed","m2","window_area",{},null],
  ["win_shutter","Roller shutter for windows","m2","window_area",{},null],
  ["win_surround","Marble window surround","mL","opening_perimeter",{},null]
]);
G("mep","Electrical Points",[
  ["e_usb","Socket outlet with USB","No.","per_area",{per:10},null],
  ["e_intercom","Intercom / door bell point","No.","count",{count:1},null],
  ["e_cctv","CCTV camera point","No.","count",{count:1},null],
  ["e_heaterpt","Water heater power point","No.","count",{count:1},null]
]);
G("mep","Plumbing Points & Sanitary",[
  ["p_shattaf","Bidet spray (shattaf)","No.","count",{count:1},null],
  ["p_washer","Washing machine point","No.","count",{count:1},null],
  ["p_angle","Angle valve","No.","count",{count:2},null],
  ["p_solar","Solar water heater","No.","count",{count:1},null]
]);
G("mep","HVAC in Room",[
  ["h_ducted","Ducted split AC unit","No.","per_area",{per:40},null],
  ["h_hood","Kitchen cooker hood","No.","count",{count:1},null]
]);
G("joinery","Kitchen",[
  ["j_alukitchen","Aluminium kitchen cabinets","mL","len",{len:3},null]
]);
G("joinery","Built-ins & Fixtures",[
  ["j_tvunit","TV wall unit","mL","len",{len:2},null],
  ["j_curtain","Gypsum curtain box","mL","window_width",{},null]
]);
G("structure","Concrete",[
  ["s_hordi","Hordi (ribbed) slab — concrete","m3","level_area_thk",{thk:120,grade:"C25/30",rebar:90,waste:3},"concrete"],
  ["s_pump","Concrete pumping","m3","manual",{waste:0},null]
]);
G("structure","Reinforcement",[
  ["s_hordiblk","Hordi blocks for ribbed slab","m2","level_area",{waste:3},"hordi"]
]);
G("masonry","Blockwork & Brickwork",[
  ["m_thermo15","Thermostone block wall 15 cm","m2","len_h",{len:10,hh:""},"thermo15"],
  ["m_thermo10","Thermostone block wall 10 cm","m2","len_h",{len:10,hh:""},"thermo10"],
  ["m_brick24","Iraqi brick wall 24 cm (one brick thick)","m2","len_h",{len:10,hh:""},"brick24"],
  ["m_insblock","Insulated block wall 20 cm (EPS core)","m2","len_h",{len:10,hh:""},"block20"]
]);
G("site","Earthworks",[
  ["x_sbees","Sub-base (sbees) sand-gravel mix","m3","manual",{},null],
  ["x_shoring","Excavation shoring","m2","manual",{},null],
  ["x_compact","Compaction in layers with testing","m2","level_area",{},null]
]);
G("roof","Roof Waterproofing & Insulation",[
  ["r_perlite","Lightweight insulating screed (perlite / foam concrete)","m3","level_area_thk",{thk:100},null],
  ["r_bitumen","Hot bitumen with felt (traditional)","m2","level_area",{waste:10},"membrane"]
]);
G("roof","Roof Coverings",[
  ["r_mosaic","Roof mosaic (terrazzo) tiles 40x40 cm","m2","level_area",{tile:"40x40",waste:5},"tileMortar"]
]);
G("roof","Roof Drainage & Accessories",[
  ["r_skylight","Skylight / roof window","No.","manual",{},null]
]);
G("services","Plumbing & Drainage",[
  ["n_ppr40","PPR pipe 40 mm","mL","manual",{waste:10},"pipe4"],
  ["n_pvc50","PVC-U drainage pipe 50 mm","mL","manual",{waste:10},"pipe4"],
  ["n_pvc75","PVC-U drainage pipe 75 mm","mL","manual",{waste:10},"pipe4"],
  ["n_pex","PEX-AL-PEX pipe 16 mm","mL","manual",{waste:10},null],
  ["n_septic","Septic tank","No.","manual",{},null]
]);
G("services","Electrical",[
  ["n_feeder","Copper feeder cable 4×16 mm²","mL","manual",{waste:5},null],
  ["n_ats","Generator changeover switch (ATS)","No.","manual",{},null],
  ["n_amps","Local generator (amperes) connection","set","manual",{},null],
  ["n_pv","Solar PV system","kW","manual",{},null]
]);
G("facade","Facade & Glazing",[
  ["g_helan","Helan stone (Mosul marble) facade","m2","manual",{waste:10},"stone"],
  ["g_porc","Porcelain facade cladding (dry-fixed)","m2","manual",{waste:8},"waste"],
  ["g_grc","GRC decorative elements","mL","manual",{},null]
]);
G("external","External Works",[
  ["o_tiles","Outdoor terrazzo tiles 40x40 cm","m2","manual",{tile:"40x40",waste:5},"tileMortar"],
  ["o_stonewall","Local stone boundary wall","m2","manual",{waste:5},null],
  ["o_light","Garden light point","No.","manual",{},null],
  ["o_pergola","Pergola","m2","manual",{},null]
]);
G("prelims","Preliminaries",[
  ["z_office","Site office and stores","LS","manual",{},null],
  ["z_utilities","Temporary water and electricity","LS","manual",{},null],
  ["z_survey","Setting out and surveying","LS","manual",{},null],
  ["z_tests","Material tests (concrete cubes, steel, soil)","LS","manual",{},null]
]);
