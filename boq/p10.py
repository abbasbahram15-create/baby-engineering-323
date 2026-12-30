h=open('shell.html').read()
def rh(o,n):
    global h
    assert h.count(o)==1,(o[:60],h.count(o)); h=h.replace(o,n)
rh('''  <label class="lang">''','''  <button class="icon-round" id="themeBtn" data-act="theme" aria-label="Theme" title="Day / night"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle class="sun" cx="12" cy="12" r="4.5"/><path class="rays" d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><path class="moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button>
  <button class="icon-round" data-act="account" aria-label="My account" title="My account"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></button>
  <label class="lang">''')
rh('''<span>Quantities, rates and drawings in this app are confidential to the project owner.</span></footer>''','''<span>Quantities, rates and drawings in this app are confidential to the project owner.</span><button class="linkbtn" data-act="terms">Terms & Agreement</button></footer>
<div class="shield-msg" aria-hidden="true"><div><b>BIOS BOQ</b><span>Content hidden while the window is not in focus.</span></div></div>''')
css=r'''
/* ---------- v6: motion, hero, sign-up, shield, new panels ---------- */
@keyframes rise{from{transform:translateY(10px);opacity:.35}to{transform:none;opacity:1}}
@keyframes pop{from{transform:scale(.96);opacity:.4}to{transform:none;opacity:1}}
@keyframes drift{from{background-position:0 0,0 0}to{background-position:48px 48px,48px 48px}}
@keyframes draw{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
@keyframes sheen{from{transform:translateX(-120%)}to{transform:translateX(220%)}}
.card,.proj-card,.unit-card,.empty-card,.proj-head,.sum-strip,.cmp-sum{animation:rise .38s cubic-bezier(.2,.7,.2,1) both}
.proj-grid>*:nth-child(2){animation-delay:.04s}.proj-grid>*:nth-child(3){animation-delay:.08s}.proj-grid>*:nth-child(4){animation-delay:.12s}.proj-grid>*:nth-child(n+5){animation-delay:.16s}
.panel>.card:nth-child(2){animation-delay:.05s}.panel>.card:nth-child(3){animation-delay:.1s}.panel>.card:nth-child(n+4){animation-delay:.14s}
.modal{animation:pop .22s cubic-bezier(.2,.7,.2,1) both}
.toast{animation:rise .25s ease both}
.btn{transition:transform .12s ease, filter .15s, background .15s, box-shadow .15s}
.btn:active{transform:scale(.97)}
.btn:not(.ghost):not(.danger-ghost):hover{box-shadow:0 4px 14px rgba(11,92,173,.25)}
.proj-card{transition:transform .2s ease, border-color .15s, box-shadow .2s}
.proj-card:hover{transform:translateY(-3px)}
.tab{transition:color .15s, border-color .25s}
.tr{transition:background .15s, color .15s}
.brand .logo svg path{stroke-dasharray:60;animation:draw 1.1s ease both}
.hero{position:relative;overflow:hidden;border-radius:12px;padding:26px 24px;margin-bottom:16px;background:var(--surface);border:1px solid var(--line);max-width:none}
.hero h1,.hero p{position:relative;max-width:70ch}
.hero .bp,.su-art .bp{position:absolute;inset:0;opacity:.55;background-image:linear-gradient(var(--accent-2) 1px,transparent 1px),linear-gradient(90deg,var(--accent-2) 1px,transparent 1px);background-size:24px 24px;animation:drift 18s linear infinite;mask-image:linear-gradient(90deg,transparent,#000 60%)}
.hello{color:var(--accent)!important;font-weight:600;margin:0 0 4px!important;font-size:13px!important;text-transform:uppercase;letter-spacing:.08em}
.hero-kpi b{color:var(--accent)}
.icon-round{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;transition:transform .2s, background .15s}
.icon-round:hover{background:var(--accent-2);transform:rotate(-12deg)}
#themeBtn .moon{display:none} #themeBtn[data-mode=dark] .moon{display:block} #themeBtn[data-mode=dark] .sun,#themeBtn[data-mode=dark] .rays{display:none}
#themeBtn[data-mode=system] .rays{opacity:.4}
.linkbtn{background:none;border:0;color:var(--accent);cursor:pointer;padding:0;text-decoration:underline;font:inherit}
.tb-in{flex-wrap:wrap}
/* sign-up */
body.gate .tabs,body.gate #tbActions{display:none}
.signup{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,440px);gap:0;background:var(--surface);border:1px solid var(--line);border-radius:14px;overflow:hidden;min-height:480px;animation:rise .4s ease both}
.su-art{position:relative;background:var(--accent);color:var(--accent-ink);display:flex;align-items:flex-end;padding:28px;overflow:hidden}
.su-art .bp{opacity:.25;background-image:linear-gradient(rgba(255,255,255,.35) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.35) 1px,transparent 1px);mask-image:none}
.su-mark{position:relative;font-family:var(--f-display);font-weight:800;font-size:clamp(40px,7vw,76px);line-height:.9;letter-spacing:.06em}
.su-card{padding:32px 28px;display:flex;flex-direction:column;gap:12px}
.su-card h1{font-size:24px}
.su-err{color:var(--danger);min-height:1em;margin:0;font-size:13px}
.btn.big{padding:12px 18px;font-size:15px}
.terms{line-height:1.6;font-size:13.5px;max-width:70ch}
.terms h4{font-size:16px;margin:0 0 10px}
/* shield */
.shield-msg{position:fixed;inset:0;z-index:300;display:none;align-items:center;justify-content:center;background:color-mix(in srgb,var(--bg) 70%,transparent)}
.shield-msg div{display:flex;flex-direction:column;gap:6px;align-items:center;background:var(--surface);border:1px solid var(--line);padding:18px 24px;border-radius:10px;font-size:14px}
.shield-msg b{font-family:var(--f-display);letter-spacing:.18em}
body.shield #app,body.shield .foot,body.shield #modal-root{filter:blur(16px)}
body.shield .shield-msg{display:flex}
.wm{z-index:250}
/* tender / markups */
.tender-grid{display:flex;flex-direction:column}
.tg-row{display:grid;grid-template-columns:minmax(0,1fr) 120px 180px;gap:12px;align-items:center;padding:8px 0;border-bottom:1px dashed var(--line)}
.tg-row b{text-align:end;font-weight:500} [dir=rtl] .tg-row b{text-align:left}
.tg-row.total{border-bottom:0;border-top:2px solid var(--ink);margin-top:4px;font-family:var(--f-display);font-weight:700;font-size:16px}
.tg-row.total b{font-weight:700;color:var(--accent);font-size:19px}
.pct-in{width:76px;text-align:end;padding:5px 7px}
.card.tender{border-top:3px solid var(--accent)}
.sec-h{font-size:18px;margin-bottom:2px}
.cmp-sum{display:grid;grid-template-columns:1fr auto 1fr 1fr;gap:12px;align-items:center;background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin:10px 0}
.cmp-sum div{display:flex;flex-direction:column;gap:2px;min-width:0}
.cmp-sum span{font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmp-sum b{font-size:17px;font-weight:500}
.cmp-sum .arrow{font-size:22px;color:var(--muted)}
.up,.up b{color:var(--danger)} .down,.down b{color:var(--ok)}
.team-note{background:var(--accent-2);border:1px solid var(--accent);color:var(--ink);border-radius:6px;padding:7px 12px;margin-bottom:10px;font-size:13px}
.chip.team{background:var(--mark);color:var(--mark-ink)}
.share-sec{border:1px solid var(--line);border-radius:8px;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.share-sec h4{margin:0;font-family:var(--f-display);font-size:14px}
.cert-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.cert-tabs button{border:1px solid var(--line);background:var(--surface);border-radius:16px;padding:5px 12px;cursor:pointer;font-weight:600;font-size:12.5px;color:var(--muted)}
.cert-tabs button.on{background:var(--ink);color:var(--surface);border-color:var(--ink)}
.progress-bar{position:relative;height:26px;background:var(--surface-2);border:1px solid var(--line);border-radius:13px;overflow:hidden;margin:6px 0 12px}
.progress-bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,var(--accent),color-mix(in srgb,var(--accent) 70%,var(--ok)));border-radius:13px;transition:width .6s cubic-bezier(.2,.7,.2,1)}
[dir=rtl] .progress-bar i{inset:0 0 0 auto}
.progress-bar span{position:relative;display:block;text-align:center;line-height:24px;font-size:12px;font-weight:600;color:var(--ink);mix-blend-mode:normal}
.cert-sum{margin-top:12px}
.mini-bar{display:inline-block;width:90px;height:8px;background:var(--surface-2);border-radius:4px;overflow:hidden;vertical-align:middle}
.mini-bar i{display:block;height:100%;background:var(--ok)} .mini-bar.near i{background:var(--mark)} .mini-bar.over i{background:var(--danger)}
.sub-h{margin:16px 0 6px;font-family:var(--f-display)}
.walls-box{margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px}
#rfqText{width:100%;font:13px/1.5 var(--f-body);padding:10px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink)}
@media (max-width:760px){ .signup{grid-template-columns:1fr} .su-art{min-height:140px} .cmp-sum{grid-template-columns:1fr 1fr} .cmp-sum .arrow{display:none} .tg-row{grid-template-columns:minmax(0,1fr) 90px 120px} }
@media (prefers-reduced-motion:reduce){ .card,.proj-card,.unit-card,.empty-card,.proj-head,.sum-strip,.cmp-sum,.modal,.toast,.signup{animation:none} .hero .bp,.su-art .bp{animation:none} .brand .logo svg path{animation:none} }
'''
rh("@media (max-width:900px){",css+"\n@media (max-width:900px){")
# remove old static watermark background (now generated per user)
open('shell.html','w').write(h)
b=open('build.py').read()
if 'features.js' not in b:
    b=b.replace("('/*APP*/','app.js')","('/*APP*/','app.js'),('/*FEATURES*/','features.js')")
    open('build.py','w').write(b)
h=open('shell.html').read().replace("/*APP*/\n","/*APP*/\n/*FEATURES*/\n",1)
open('shell.html','w').write(h)
