/* ============================================================
   CATALOG
   Every item is tagged with ONE surface. The material picker only
   shows items for the surface the user picked, so ceiling items never
   appear under Floor, rebar never appears under Ceiling, etc.
   basis = how the quantity is measured automatically from the room.
   bd    = how the purchase list (bags, pieces, litres...) is derived.
   ============================================================ */
const SURF = {
  floor:{label:"Floor", room:true},
  wall:{label:"Walls", room:true},
  ceiling:{label:"Ceiling", room:true},
  openings:{label:"Doors & Windows", room:true},
  mep:{label:"MEP Points", room:true},
  joinery:{label:"Joinery & Fixtures", room:true},
  structure:{label:"Structure", room:false},
  masonry:{label:"Masonry (by length)", room:false},
  site:{label:"Earthworks & Site", room:false},
  roof:{label:"Roofing & Waterproofing", room:false},
  services:{label:"MEP Networks", room:false},
  facade:{label:"Facade & Glazing", room:false},
  external:{label:"External Works", room:false},
  prelims:{label:"Preliminaries", room:false}
};
const ROOM_SURFACES = ["floor","wall","ceiling","openings","mep","joinery"];
const GEN_SURFACES = ["structure","masonry","site","roof","services","facade","external","prelims"];

const OPT_DEFS = {
  tile:{label:"Tile size (cm)", type:"text", def:"60x60"},
  waste:{label:"Wastage %", def:5},
  coats:{label:"Coats", def:2},
  thk:{label:"Thickness (mm)", def:15},
  h:{label:"Height (m)", def:2.4},
  hh:{label:"Height (m) — blank uses room height", type:"text", def:""},
  len:{label:"Length (m)", def:3},
  per:{label:"One for every … m² of floor", def:5},
  f:{label:"Metres per m² of floor", def:3},
  count:{label:"Number", def:1},
  rebar:{label:"Rebar allowance (kg per m³)", def:100},
  grade:{label:"Concrete grade", type:"select", options:["C20/25","C25/30","C30/37","C35/45","C40/50"], def:"C25/30"},
  dia:{label:"Bar diameter", type:"select", options:["8","10","12","16","20","25"], def:"12"},
  ratio:{label:"Mortar mix (cement : sand = 1 : …)", def:4}
};

const CATALOG = [];
function defaultWaste(it){
  if(/^(No\.|set|LS)$/.test(it.unit)) return 0;
  if(/Formwork|Earthworks|Preliminaries/.test(it.trade)) return 0;
  if(/Concrete/.test(it.trade)) return 3;
  if(/Reinforcement|Structural Steel/.test(it.trade)) return 5;
  if(/Electrical|Plumbing|HVAC/.test(it.trade)) return 10;
  return 5;
}
const CAT_BY_ID = {};
function G(surface, trade, list){
  list.forEach(r=>{
    const it = {id:r[0], name:r[1], unit:r[2], basis:r[3], opts:Object.assign({},r[4]||{}), bd:r[5]||null, surface, trade};
    if(it.opts.waste==null) it.opts.waste = defaultWaste(it);
    CATALOG.push(it); CAT_BY_ID[it.id]=it;
  });
}

/* ---------------- FLOOR ---------------- */
G("floor","Floor Tiling",[
  ["f_porc60","Porcelain floor tile 60x60 cm","m2","floor_area",{tile:"60x60",waste:8},"tile"],
  ["f_porc120","Porcelain floor tile 120x60 cm","m2","floor_area",{tile:"120x60",waste:10},"tile"],
  ["f_cer","Ceramic floor tile","m2","floor_area",{tile:"40x40",waste:10},"tile"],
  ["f_cer_as","Anti-slip ceramic tile (wet areas)","m2","floor_area",{tile:"30x30",waste:10},"tile"],
  ["f_terrazzo","Terrazzo tile","m2","floor_area",{tile:"40x40",waste:8},"tile"],
  ["f_travertine","Travertine tile","m2","floor_area",{tile:"60x40",waste:10},"tile"],
  ["f_marble","Marble flooring","m2","floor_area",{waste:10},"stone"],
  ["f_granite","Granite slab flooring","m2","floor_area",{waste:10},"stone"],
  ["f_skirt_tile","Tile skirting (10 cm)","mL","skirting",{},"skirtTile"],
  ["f_threshold","Marble door threshold","No.","doors_count",{},null]
]);
G("floor","Timber & Resilient Flooring",[
  ["f_eng","Engineered hardwood flooring","m2","floor_area",{waste:10},"plank"],
  ["f_lam","Laminate flooring","m2","floor_area",{waste:8},"plank"],
  ["f_spc","Vinyl / SPC flooring","m2","floor_area",{waste:7},"plank"],
  ["f_carpet","Carpet","m2","floor_area",{waste:10},"waste"],
  ["f_skirt_wood","Wood / MDF skirting","mL","skirting",{},"skirtWood"]
]);
G("floor","Screeds & Coatings",[
  ["f_screed","Cement-sand screed","m2","floor_area",{thk:50,ratio:4},"mortar"],
  ["f_selflevel","Self-leveling compound","m2","floor_area",{thk:5},"selflevel"],
  ["f_sandfill","Sand fill under tiles","m2","floor_area",{thk:50},"sandfill"],
  ["f_epoxy","Heavy-duty epoxy floor coating","m2","floor_area",{coats:2},"epoxy"],
  ["f_epoxypaint","Epoxy floor paint","m2","floor_area",{coats:2},"paint8"]
]);
G("floor","Floor Waterproofing & Insulation",[
  ["f_wp_pu","Liquid polyurethane waterproofing (with 15 cm upturn)","m2","floor_upturn",{h:0.15,coats:2},"liquidwp"],
  ["f_wp_cem","Cementitious waterproofing (with 30 cm upturn)","m2","floor_upturn",{h:0.3,coats:2},"liquidwp"],
  ["f_wp_sbs","SBS bituminous membrane 4 mm (with 15 cm upturn)","m2","floor_upturn",{h:0.15},"membrane"],
  ["f_xps","XPS insulation board 50 mm","m2","floor_area",{},"board072"],
  ["f_eps","EPS board 20 kg/m³","m2","floor_area",{},"board072"],
  ["f_vapor","Polyethylene vapor barrier","m2","floor_area",{waste:15},"waste"]
]);

/* ---------------- WALL ---------------- */
G("wall","Plaster & Render",[
  ["w_plaster","Cement plaster (internal)","m2","wall_net",{thk:15,ratio:4},"mortar"],
  ["w_render","Cementitious external render","m2","wall_net",{thk:20,ratio:4},"mortar"],
  ["w_gypplaster","Gypsum plaster","m2","wall_net",{thk:10},"gypplaster"],
  ["w_skim","Skim coat / putty","m2","wall_net",{coats:2},"putty"],
  ["w_corner","PVC / metal corner beads","mL","corners_h",{},null]
]);
G("wall","Paints & Coatings",[
  ["w_primer","Wall primer / sealer","m2","wall_net",{coats:1},"paint12"],
  ["w_matt","Acrylic emulsion paint — matt","m2","wall_net",{coats:2},"paint10"],
  ["w_silk","Acrylic emulsion paint — silk","m2","wall_net",{coats:2},"paint10"],
  ["w_elasto","Exterior elastomeric weatherproof paint","m2","wall_net",{coats:2},"paint6"],
  ["w_antifungal","Anti-fungal paint (wet areas)","m2","wall_net",{coats:2},"paint10"],
  ["w_texture","Textured / decorative paint","m2","wall_net",{},"texture"],
  ["w_wallpaper","Wallpaper","m2","wall_net",{},"wallpaper"]
]);
G("wall","Wall Tiling & Cladding",[
  ["w_tile3060","Ceramic wall tile 30x60 cm","m2","wall_partial",{h:2.4,tile:"30x60",waste:10},"tile"],
  ["w_tile1010","Ceramic wall tile 10x10 cm","m2","wall_partial",{h:2.4,tile:"10x10",waste:10},"tile"],
  ["w_backsplash","Kitchen backsplash tile","m2","len_h",{len:3,hh:"0.6",tile:"30x60",waste:10},"tile"],
  ["w_stone","Natural stone cladding","m2","wall_net",{waste:10},"stone"],
  ["w_travertine","Travertine wall cladding","m2","wall_net",{waste:10},"stone"],
  ["w_mdf","MDF / wood wall paneling","m2","wall_net",{},"sheet297"]
]);
G("wall","Drywall Linings",[
  ["w_lining_std","Gypsum board lining 12.5 mm — standard","m2","wall_net",{},"gyplining"],
  ["w_lining_mr","Gypsum board lining 12.5 mm — moisture-resistant","m2","wall_net",{},"gyplining"],
  ["w_lining_fr","Gypsum board lining 12.5 mm — fire-resistant","m2","wall_net",{},"gyplining"]
]);
G("wall","Wall Waterproofing & Insulation",[
  ["w_wp_wet","Waterproofing to wet-area walls","m2","wall_partial",{h:1.8,coats:2},"liquidwp"],
  ["w_rockwool","Rockwool acoustic batts 50 mm, 60 kg/m³","m2","wall_net",{waste:5},"waste"],
  ["w_glasswool","Glass wool thermal roll (foil-backed)","m2","wall_net",{waste:5},"waste"],
  ["w_spf","Spray polyurethane foam insulation","m2","wall_net",{},null]
]);
G("wall","Masonry (this room's walls)",[
  ["w_block20","Hollow concrete block wall 40x20x20 cm","m2","wall_net",{},"block20"],
  ["w_block15","Hollow concrete block wall 40x20x15 cm","m2","wall_net",{},"block15"],
  ["w_block10","Hollow concrete block wall 40x20x10 cm","m2","wall_net",{},"block10"],
  ["w_aac","AAC block wall 60x20x20 cm","m2","wall_net",{},"aac"],
  ["w_brick","Red clay brick wall","m2","wall_net",{},"brick"]
]);

/* ---------------- CEILING ---------------- */
G("ceiling","Ceiling Systems",[
  ["c_gyp_std","Concealed-grid gypsum ceiling 12.5 mm — standard","m2","ceiling_area",{},"gypceil"],
  ["c_gyp_mr","Concealed-grid gypsum ceiling — moisture-resistant","m2","ceiling_area",{},"gypceil"],
  ["c_gyp_fr","Concealed-grid gypsum ceiling — fire-resistant","m2","ceiling_area",{},"gypceil"],
  ["c_mineral","Mineral fiber acoustic tiles 60x60 cm on exposed grid","m2","ceiling_area",{},"grid"],
  ["c_alu_strip","Aluminum linear strip ceiling","m2","ceiling_area",{waste:8},"waste"],
  ["c_alu_clip","Aluminum clip-in ceiling 60x60 cm","m2","ceiling_area",{},"grid"],
  ["c_pvc","PVC ceiling panels","m2","ceiling_area",{},"pvc"],
  ["c_wood","Timber slat ceiling","m2","ceiling_area",{waste:10},"waste"],
  ["c_stretch","Stretch ceiling","m2","ceiling_area",{},null]
]);
G("ceiling","Ceiling Finishes",[
  ["c_plaster","Ceiling cement plaster","m2","ceiling_area",{thk:12,ratio:4},"mortar"],
  ["c_skim","Ceiling skim coat","m2","ceiling_area",{coats:2},"putty"],
  ["c_primer","Ceiling primer","m2","ceiling_area",{coats:1},"paint12"],
  ["c_paint","Ceiling emulsion paint (matt)","m2","ceiling_area",{coats:2},"paint10"]
]);
G("ceiling","Cornices & Details",[
  ["c_cornice","Gypsum cornice","mL","perimeter",{},"cornice"],
  ["c_shadow","Shadow-gap profile","mL","perimeter",{},null],
  ["c_cove","LED cove strip","mL","perimeter",{},null],
  ["c_access","Ceiling access panel","No.","count",{count:1},null]
]);
G("ceiling","Ceiling-Mounted Services",[
  ["c_downlight","LED downlight","No.","per_area",{per:4},null],
  ["c_spot","LED spot light","No.","per_area",{per:2},null],
  ["c_smoke","Smoke detector","No.","per_area",{per:60},null],
  ["c_sprinkler","Fire sprinkler head","No.","per_area",{per:12},null],
  ["c_diffuser","AC diffuser / grille","No.","per_area",{per:15},null]
]);

/* ---------------- OPENINGS ---------------- */
G("openings","Doors",[
  ["d_solid","Solid-core wooden door (frame + leaf)","No.","doors_count",{},null],
  ["d_fire","Fire-rated steel door 60 min","No.","doors_count",{},null],
  ["d_steel","Steel door","No.","doors_count",{},null],
  ["d_wpc","WPC / PVC door (wet areas)","No.","doors_count",{},null],
  ["d_slide","Sliding glass door","No.","doors_count",{},null],
  ["d_hardware","Door ironmongery set","set","doors_count",{},null],
  ["d_arch","Door architrave (both sides)","mL","door_arch",{},"pieces24"]
]);
G("openings","Windows & Glass",[
  ["win_tb","Thermal-break aluminum window, double-glazed 6-12-6 argon","m2","window_area",{},null],
  ["win_lowe","Low-E reflective double-glazed unit","m2","window_area",{},null],
  ["win_upvc","uPVC window","m2","window_area",{},null],
  ["win_temp","Tempered safety glass 10 mm","m2","window_area",{},null],
  ["win_lam","Laminated acoustic glass 12 mm","m2","window_area",{},null],
  ["win_float","Float glass 6 mm","m2","window_area",{},null],
  ["win_sill","Marble window sill","mL","window_width",{},null],
  ["win_grill","Security grill","m2","window_area",{},null],
  ["win_screen","Fly screen","m2","window_area",{},null],
  ["win_blind","Blinds / curtains","m2","window_area",{},null]
]);
G("openings","Opening Accessories",[
  ["op_sealant","Silicone sealant around frames","mL","opening_perimeter",{},"sealant"],
  ["op_lintel","Precast concrete lintel","mL","lintel",{},null]
]);

/* ---------------- MEP POINTS ---------------- */
G("mep","Electrical Points",[
  ["e_socket","Socket outlet point","No.","per_area",{per:5},null],
  ["e_switch","Light switch point","No.","doors_count_min1",{},null],
  ["e_light","Lighting point","No.","per_area",{per:8},null],
  ["e_ac","AC power point","No.","count",{count:1},null],
  ["e_data","TV / data point","No.","count",{count:1},null],
  ["e_conduit","PVC rigid conduit 20 mm","mL","area_factor",{f:3},"pieces3"],
  ["e_flex","Flexible conduit","mL","area_factor",{f:1},null],
  ["e_cable25","Single-core copper cable 2.5 mm²","mL","area_factor",{f:9},"cable"],
  ["e_cable4","Single-core copper cable 4 mm²","mL","area_factor",{f:3},"cable"],
  ["e_cable6","Single-core copper cable 6 mm²","mL","area_factor",{f:1},"cable"]
]);
G("mep","Plumbing Points & Sanitary",[
  ["p_wc","WC (toilet) complete","No.","count",{count:1},null],
  ["p_basin","Wash basin with mixer","No.","count",{count:1},null],
  ["p_shower","Shower set","No.","count",{count:1},null],
  ["p_bath","Bathtub","No.","count",{count:1},null],
  ["p_ksink","Kitchen sink with mixer","No.","count",{count:1},null],
  ["p_fdrain","Floor drain","No.","count",{count:1},null],
  ["p_heater","Water heater","No.","count",{count:1},null],
  ["p_wpoint","Water supply point (PPR)","No.","count",{count:2},null],
  ["p_dpoint","Drainage point (PVC-U)","No.","count",{count:1},null]
]);
G("mep","HVAC in Room",[
  ["h_split","Split AC unit","No.","per_area",{per:20},null],
  ["h_vrf_in","VRF indoor unit","No.","per_area",{per:25},null],
  ["h_exhaust","Exhaust fan","No.","count",{count:1},null],
  ["h_flexduct","Flexible acoustic duct","mL","area_factor",{f:0.5},null]
]);

/* ---------------- JOINERY ---------------- */
G("joinery","Kitchen",[
  ["j_kbase","Kitchen base cabinets","mL","len",{len:3},null],
  ["j_kwall","Kitchen wall cabinets","mL","len",{len:3},null],
  ["j_counter","Kitchen countertop (granite / quartz)","mL","len",{len:3},null]
]);
G("joinery","Built-ins & Fixtures",[
  ["j_wardrobe","Built-in wardrobe","mL","len",{len:2},null],
  ["j_vanity","Bathroom vanity unit","No.","count",{count:1},null],
  ["j_mirror","Mirror","m2","count",{count:1},null],
  ["j_showerglass","Shower glass screen (tempered)","No.","count",{count:1},null],
  ["j_railing","Railing / balustrade","mL","len",{len:3},null],
  ["j_handrail","Handrail","mL","len",{len:3},null],
  ["j_shelf","Shelving","mL","len",{len:2},null]
]);

/* ---------------- STRUCTURE (floor / building level) ---------------- */
G("structure","Concrete",[
  ["s_slab","Reinforced concrete slab","m3","level_area_thk",{thk:200,grade:"C30/37",rebar:100},"concrete"],
  ["s_beam","Reinforced concrete beams","m3","manual",{grade:"C30/37",rebar:150},"concrete"],
  ["s_col","Reinforced concrete columns","m3","manual",{grade:"C30/37",rebar:180},"concrete"],
  ["s_wall","Reinforced concrete walls / cores","m3","manual",{grade:"C30/37",rebar:120},"concrete"],
  ["s_footing","Reinforced concrete footings","m3","manual",{grade:"C25/30",rebar:80},"concrete"],
  ["s_raft","Reinforced concrete raft foundation","m3","manual",{grade:"C30/37",rebar:110},"concrete"],
  ["s_stair","Reinforced concrete staircase","m3","manual",{grade:"C30/37",rebar:120},"concrete"],
  ["s_blinding","Plain concrete blinding (PCC)","m3","manual",{grade:"C20/25"},"concrete"],
  ["s_scc","Self-compacting concrete","m3","manual",{grade:"C40/50"},"concrete"],
  ["s_lwc","Lightweight aggregate concrete (fill)","m3","level_area_thk",{thk:80},null]
]);
G("structure","Reinforcement",[
  ["s_rebar","High-yield deformed rebar Grade 60","kg","manual",{dia:"12"},"rebar"],
  ["s_mesh","Welded wire mesh","m2","level_area",{waste:10},"waste"],
  ["s_tie","Tie wire","kg","manual",{},null]
]);
G("structure","Structural Steel",[
  ["s_ipe","IPE beams","kg","manual",{},null],
  ["s_heb","HEB / HEA sections","kg","manual",{},null],
  ["s_shs","SHS / RHS hollow sections","kg","manual",{},null],
  ["s_angle","Steel angles","kg","manual",{},null],
  ["s_baseplate","Base plates","No.","manual",{},null],
  ["s_anchor","Anchor bolts","No.","manual",{},null],
  ["s_rustprimer","Anti-corrosive metal primer","m2","manual",{coats:1},"paint8"]
]);
G("structure","Formwork & Falsework",[
  ["s_fw_slab","Slab formwork (18 mm phenolic plywood)","m2","level_area",{},"formply"],
  ["s_fw_beam","Beam / column formwork","m2","manual",{},"formply"],
  ["s_h20","Timber joists H20","mL","manual",{},null],
  ["s_props","Adjustable steel props","No.","manual",{},null],
  ["s_modular","Modular steel formwork panels","m2","manual",{},null],
  ["s_release","Formwork release oil","L","manual",{},null]
]);

/* ---------------- MASONRY (by wall length) ---------------- */
G("masonry","Blockwork & Brickwork",[
  ["m_block20","Hollow concrete block wall 20 cm","m2","len_h",{len:10,hh:""},"block20"],
  ["m_block15","Hollow concrete block wall 15 cm","m2","len_h",{len:10,hh:""},"block15"],
  ["m_block10","Hollow concrete block wall 10 cm","m2","len_h",{len:10,hh:""},"block10"],
  ["m_solid","Solid concrete block wall 20 cm","m2","len_h",{len:10,hh:""},"block20"],
  ["m_aac","AAC block wall 60x20x20 cm","m2","len_h",{len:10,hh:""},"aac"],
  ["m_brick","Red clay structural brick wall","m2","len_h",{len:10,hh:""},"brick"],
  ["m_facing","Perforated facing brick","m2","len_h",{len:10,hh:""},"brick"],
  ["m_part","Gypsum board partition (metal studs, both sides)","m2","len_h",{len:5,hh:""},"gyppart"],
  ["m_dpc","Damp-proof course","mL","len",{len:10},null],
  ["m_joint","Expansion joint filler strip","mL","len",{len:10},null]
]);

/* ---------------- SITE ---------------- */
G("site","Earthworks",[
  ["x_clear","Site clearing","m2","manual",{},null],
  ["x_excav","Excavation","m3","manual",{},null],
  ["x_backfill","Compacted backfill","m3","manual",{},null],
  ["x_subbase","Sub-base crushed stone","m3","manual",{},null],
  ["x_gravel","Coarse gravel 20 mm","m3","manual",{},null],
  ["x_sand","Fine sand","m3","manual",{},null],
  ["x_dispose","Disposal of surplus soil","m3","manual",{},null],
  ["x_termite","Anti-termite treatment","m2","level_area",{},null],
  ["x_dpm","Damp-proof membrane under slab","m2","level_area",{waste:15},"waste"]
]);

/* ---------------- ROOF ---------------- */
G("roof","Roof Waterproofing & Insulation",[
  ["r_sbs","SBS modified bituminous membrane 4 mm (2 layers)","m2","level_area",{},"membrane2"],
  ["r_pu","Liquid polyurethane roof coating","m2","level_area",{coats:2},"liquidwp"],
  ["r_epdm","EPDM rubber roofing","m2","level_area",{waste:10},"waste"],
  ["r_xps","XPS roof insulation 50 mm","m2","level_area",{},"board072"],
  ["r_pir","PIR rigid insulation board","m2","level_area",{},"board072"],
  ["r_falls","Screed to falls","m2","level_area",{thk:70,ratio:4},"mortar"]
]);
G("roof","Roof Coverings",[
  ["r_sandwich","Insulated sandwich panels (PU core 100 mm)","m2","manual",{waste:5},"waste"],
  ["r_corr","Corrugated galvanized steel sheets 0.5 mm","m2","manual",{waste:10},"waste"],
  ["r_clay","Clay roof tiles","m2","manual",{waste:5},"rooftile"],
  ["r_conc","Concrete roof tiles","m2","manual",{waste:5},"rooftile"]
]);
G("roof","Roof Drainage & Accessories",[
  ["r_drain","Roof drain","No.","manual",{},null],
  ["r_gutter","Gutter system","mL","manual",{},null],
  ["r_down","Downspouts","mL","manual",{},null],
  ["r_flash","Flashing strips","mL","manual",{},null],
  ["r_ridge","Ridge caps","mL","manual",{},null],
  ["r_coping","Parapet coping","mL","manual",{},null]
]);

/* ---------------- MEP NETWORKS ---------------- */
G("services","Plumbing & Drainage",[
  ["n_ppr20","PPR pipe 20 mm (hot / cold)","mL","manual",{},"pipe4"],
  ["n_ppr25","PPR pipe 25 mm","mL","manual",{},"pipe4"],
  ["n_ppr32","PPR pipe 32 mm","mL","manual",{},"pipe4"],
  ["n_pvc110","PVC-U drainage pipe 110 mm","mL","manual",{},"pipe6"],
  ["n_pvc160","PVC-U drainage pipe 160 mm","mL","manual",{},"pipe6"],
  ["n_castiron","Cast iron soil pipe","mL","manual",{},null],
  ["n_tank","Water tank","No.","manual",{},null],
  ["n_pump","Water pump","No.","manual",{},null],
  ["n_manhole","Manhole / inspection chamber","No.","manual",{},null]
]);
G("services","Electrical",[
  ["n_armored","Armored power cable","mL","manual",{},null],
  ["n_db","Distribution board","No.","manual",{count:1},null],
  ["n_mdb","Main distribution board","No.","manual",{},null],
  ["n_earth","Earthing system","set","manual",{},null],
  ["n_gen","Generator","No.","manual",{},null],
  ["n_tray","Cable tray","mL","manual",{},null]
]);
G("services","HVAC",[
  ["n_gi","Galvanized iron sheet ductwork","m2","manual",{},null],
  ["n_vrf_out","VRF outdoor unit","No.","manual",{},null],
  ["n_copper","Copper refrigerant pipe","mL","manual",{},null]
]);
G("services","Fire & Safety",[
  ["n_fap","Fire alarm panel","No.","manual",{},null],
  ["n_ext","Fire extinguisher","No.","manual",{},null],
  ["n_hose","Fire hose cabinet","No.","manual",{},null],
  ["n_exit","Emergency exit light","No.","manual",{},null],
  ["n_lift","Passenger lift","No.","manual",{},null]
]);

/* ---------------- FACADE ---------------- */
G("facade","Facade & Glazing",[
  ["g_cw","Aluminum curtain wall (glazed)","m2","manual",{},null],
  ["g_acp","Aluminum composite panel cladding","m2","manual",{waste:8},"waste"],
  ["g_stone","Granite / stone facade cladding","m2","manual",{waste:8},"stone"],
  ["g_render","External render to facade","m2","manual",{thk:20,ratio:4},"mortar"],
  ["g_paint","Elastomeric facade paint","m2","manual",{coats:2},"paint6"],
  ["g_eps","EPS external insulation (ETICS)","m2","manual",{},"board072"]
]);

/* ---------------- EXTERNAL ---------------- */
G("external","External Works",[
  ["o_interlock","Interlocking concrete paving","m2","manual",{},"paving"],
  ["o_asphalt","Asphalt paving","m2","manual",{},null],
  ["o_curb","Curbstone","mL","manual",{},null],
  ["o_bwall","Boundary wall","m2","manual",{},"block20"],
  ["o_gate","Steel gate","No.","manual",{},null],
  ["o_fence","Mesh fencing","mL","manual",{},null],
  ["o_grass","Landscaping / grass","m2","manual",{},null],
  ["o_irrig","Irrigation system","set","manual",{},null]
]);

/* ---------------- PRELIMS ---------------- */
G("prelims","Preliminaries",[
  ["z_mob","Site establishment & mobilisation","LS","manual",{count:1},null],
  ["z_scaff","Scaffolding","m2","manual",{},null],
  ["z_hoard","Temporary hoarding","mL","manual",{},null],
  ["z_clean","Final cleaning","m2","level_area",{},null]
]);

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
  concrete:(q,o)=>{ const out=[[concName(o.grade),"m3",q]];
    if(o.rebar) out.push(["Rebar Grade 60 (allowance)","kg",q*o.rebar]); return out; },
  rebar:(q,o)=>{ const kgm=BAR_KGM[o.dia]||0.888;
    return [["Rebar Ø"+(o.dia||12)+" mm, "+C("bar_len")+" m bar","pcs",Math.ceil(q/(kgm*C("bar_len")))],["Tie wire","kg",q*C("tie_wire")]]; },
  formply:q=>[["Phenolic plywood 18 mm (1.22 x 2.44 m)","pcs",Math.ceil(q/2.97/Math.max(1,C("ply_uses")))],["Formwork release oil","L",q*0.1]],
  rooftile:(q,o,n)=>[[n,"pcs",Math.ceil(q*C("roof_tiles"))]],
  paving:q=>[["Interlock paver 20x10 cm","pcs",Math.ceil(q*C("pavers"))],["Bedding sand","m3",q*0.05]]
};

/* ============================================================
   ROOM TYPES  +  one-click templates
   ============================================================ */
const ROOM_TYPES = {
  bedroom:{label:"Bedroom", re:/bed|master|guest|nurs|غرفة نوم/i, tpl:[["f_porc60"],["f_skirt_tile"],["w_plaster"],["w_skim"],["w_primer"],["w_matt"],["c_gyp_std"],["c_paint"],["c_cornice"],["d_solid"],["d_hardware"],["d_arch"],["win_tb"],["win_sill"],["op_sealant"],["e_socket",{per:4}],["e_switch"],["e_light",{per:8}],["e_ac"],["h_split"],["j_wardrobe",{len:2}]]},
  living:{label:"Living / Reception", re:/liv|lounge|recep|salon|family|sitting|majlis|hall\b/i, tpl:[["f_porc120"],["f_skirt_tile"],["w_plaster"],["w_skim"],["w_primer"],["w_silk"],["c_gyp_std"],["c_paint"],["c_cornice"],["c_downlight"],["d_solid"],["d_hardware"],["win_tb"],["win_sill"],["op_sealant"],["e_socket",{per:5}],["e_switch"],["e_data"],["e_ac"],["h_split"]]},
  dining:{label:"Dining", re:/din/i, tpl:[["f_porc60"],["f_skirt_tile"],["w_plaster"],["w_skim"],["w_primer"],["w_matt"],["c_gyp_std"],["c_paint"],["c_downlight"],["e_socket",{per:6}],["e_light",{per:8}],["h_split"]]},
  kitchen:{label:"Kitchen", re:/kit|pantry|cook|مطبخ/i, tpl:[["f_cer_as"],["f_skirt_tile"],["w_plaster"],["w_primer"],["w_antifungal"],["w_backsplash",{len:3}],["c_gyp_mr"],["c_paint"],["d_solid"],["d_hardware"],["win_tb"],["e_socket",{per:2}],["e_switch"],["e_light",{per:6}],["p_ksink"],["p_wpoint",{count:2}],["p_dpoint",{count:1}],["h_exhaust"],["j_kbase",{len:3}],["j_kwall",{len:3}],["j_counter",{len:3}]]},
  bathroom:{label:"Bathroom / WC", re:/bath|wc|toilet|shower|wash|lav|powder|حمام/i, tpl:[["f_cer_as"],["f_wp_pu"],["f_screed",{thk:50}],["w_wp_wet",{h:1.8}],["w_tile3060",{h:2.4}],["w_antifungal"],["c_gyp_mr"],["c_paint"],["d_wpc"],["d_hardware"],["e_switch"],["e_light",{per:4}],["p_wc"],["p_basin"],["p_shower"],["p_fdrain"],["p_heater"],["p_wpoint",{count:3}],["p_dpoint",{count:3}],["h_exhaust"],["j_mirror"]]},
  corridor:{label:"Corridor / Lobby", re:/corr|lobby|passage|entr|foyer|hallway/i, tpl:[["f_porc60"],["f_skirt_tile"],["w_plaster"],["w_skim"],["w_primer"],["w_matt"],["c_gyp_std"],["c_paint"],["e_light",{per:6}],["e_switch"],["c_smoke"]]},
  balcony:{label:"Balcony / Terrace", re:/balc|terr|veranda|porch/i, tpl:[["f_cer_as"],["f_wp_sbs"],["w_render"],["w_elasto"],["j_railing",{len:3}],["e_light",{per:10}]]},
  stair:{label:"Staircase", re:/stair|درج/i, tpl:[["f_granite"],["w_plaster"],["w_skim"],["w_matt"],["c_plaster"],["c_paint"],["j_handrail",{len:6}],["e_light",{per:6}]]},
  store:{label:"Store / Laundry", re:/stor|laund|util|maid|closet/i, tpl:[["f_cer"],["f_skirt_tile"],["w_plaster"],["w_primer"],["w_matt"],["c_plaster"],["c_paint"],["d_solid"],["e_light",{per:8}],["e_socket",{per:6}]]},
  office:{label:"Office / Study", re:/off|study|work|library/i, tpl:[["f_spc"],["f_skirt_wood"],["w_plaster"],["w_skim"],["w_primer"],["w_matt"],["c_mineral"],["c_downlight"],["d_solid"],["d_hardware"],["win_tb"],["e_socket",{per:4}],["e_data",{count:2}],["h_split"]]},
  other:{label:"Other", re:/$^/, tpl:[]}
};
function guessRoomType(name){ return roomTypeOf(name); }
// the rule of version 3.2 (the re patterns above), kept only to find rooms it typed by a wrong word or could not read
function oldRoomType(name){
  for(const k in ROOM_TYPES){ if(k!=="other" && ROOM_TYPES[k].re.test(name||"")) return k; }
  return "other";
}
// the type a room's name asks for, when the stored type came from the old rule and the new rule reads the name differently; "" = nothing to ask
function typeHint(r){ const t=r.type||"other"; if(r.typeOk||oldRoomType(r.name)!==t) return ""; const n=roomTypeOf(r.name); return n===t?"":n; }
// a type a person chose for a new room is never asked about
function pickedType(d){ if(typeHint(d)) d.typeOk=true; return d; }
