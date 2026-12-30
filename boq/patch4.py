h=open('shell.html').read()
for o,n in [("<title>BOQ Takeoff</title>","<title>BIOS BOQ</title>"),('</span>BOQ Takeoff</button>','</span>BIOS BOQ</button>'),
 ('<div id="modal-root"></div>','''<footer class="foot"><span class="foot-mark">BIOS BOQ</span><span>Quantities, rates and drawings in this app are confidential to the project owner.</span></footer>
<div class="wm" aria-hidden="true"></div>
<div id="modal-root"></div>''')]:
    assert o in h,o; h=h.replace(o,n)
css='''
/* watermark + footer */
.wm{position:fixed;inset:0;pointer-events:none;z-index:5;opacity:.07;background-repeat:repeat;background-size:340px 220px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='340' height='220'%3E%3Ctext x='170' y='120' text-anchor='middle' transform='rotate(-24 170 110)' font-family='Arial,sans-serif' font-weight='800' font-size='30' letter-spacing='4' fill='%23778899'%3EBIOS BOQ%3C/text%3E%3C/svg%3E")}
body.ro .wm{opacity:.11}
body.ro #main{user-select:none;-webkit-user-select:none}
.foot{max-width:1320px;margin:0 auto;display:flex;gap:12px;align-items:center;flex-wrap:wrap;color:var(--muted);font-size:12px;padding-block:14px 28px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));border-top:1px solid var(--line)}
.foot-mark{font-family:var(--f-display);font-weight:800;letter-spacing:.18em;color:var(--ink);font-size:13px}
.ro-note{background:var(--warn-bg);border:1px solid var(--mark);color:var(--ink);border-radius:6px;padding:8px 12px;margin-bottom:10px;font-size:13px}
.kpi em{font-style:normal;font-size:11.5px;color:var(--muted)}
.sum-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;margin-bottom:12px}
.sum-strip>div{background:var(--surface);padding:10px 14px;display:flex;flex-direction:column;gap:2px;min-width:0}
.sum-strip span{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);font-weight:600}
.sum-strip b{font-size:17px;font-weight:500;overflow-wrap:anywhere} .sum-strip em{font-style:normal;font-size:11.5px;color:var(--muted)}
.warn-t{color:var(--warn)}
.w-note{font-family:var(--f-mono);font-size:11px;font-weight:500;text-transform:none;letter-spacing:0;color:var(--warn);margin-left:8px}
.bar-t{display:flex}
.bar-t i{border-radius:0}
.b-m{background:var(--accent)} .b-w{background:var(--mark)} .b-l{background:var(--ok)}
.legend{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted);flex-wrap:wrap}
.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-left:8px}
.lg-m{background:var(--accent)} .lg-w{background:var(--mark)} .lg-l{background:var(--ok)}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:6px;overflow:hidden;margin-bottom:12px}
.seg button{border:0;background:var(--surface);padding:7px 14px;font-weight:600;cursor:pointer;color:var(--muted)}
.seg button.on{background:var(--ink);color:var(--surface)}
.rate-in.changed{border-color:var(--mark);background:var(--warn-bg)}
.wq{margin-bottom:6px}
@media (max-width:560px){ .sum-strip{grid-template-columns:repeat(2,minmax(0,1fr))} }
'''
h=h.replace("@media (max-width:900px){",css+"\n@media (max-width:900px){",1)
open('shell.html','w').write(h)
