/* ============================================================
   B.A.B.Y BOQ web edition — changes to the app's own screens (web build only; runs after all app code)
   · nothing paints over the sign-in gate while it is open
   · Sign out really signs out (the Claude build sends people to claude.ai)
   · the sign-up step no longer speaks of a Claude account, and starts with the name given at sign-up
   · the admin's account menu has "Accounts": approve, block, unblock, sign-up switch, maintenance switch
   ============================================================ */
{ const _r=render; render=function(){ if(WEB_GATE.open) return; return _r.apply(this,arguments); }; }
/* ---------- the sign-in of this tab ----------
   · signed out by hand in another tab, or another person signed in: this tab is emptied, nothing of it is sent under the next person's name
   · the sign-in ran out: a window asks for the password, the project stays open. It comes by itself once per page load, then only from the badge
   · the account is closed: the waiting page. The unsent changes stay on this computer in every case */
{ const G=WEB_GATE; let closed=false, asked=false, stuck=null;
  const tok=()=>{ try{ return localStorage.getItem("babyboq-auth"); }catch(e){ return null; } };
  const byHand=()=>{ try{ const o=JSON.parse(localStorage.getItem("babyOut")||"null"); return !!o&&o.uid===uid&&o.t>=G.since; }catch(e){ return false; } };
  const empty=()=>{ if(closed) return false; closed=true; clearTimeout(nfT); G.open=true; document.querySelectorAll(".modal-ov,#accMenu,.toast,.err-toast,.oq-msg").forEach(x=>x.remove()); if(typeof closeAlerts==="function") closeAlerts();
    view="dashboard"; P=null; tracer=null; projects=[]; floors=[]; units=[]; rooms=[]; items=[]; profile=null; updateWatermark(); return true; };
  // the texts of this page stay English here: the page's translator writes them in the chosen language, also when it is changed on this page
  const close=why=>{ if(!empty()) return; OQ.load(); const n=OQ.all.length, other=why==="other"; G.mode="closed";
    G.frame("<h1 id='wgClosed' data-why='"+why+"'>"+h(other?"Another person is signed in":"You are signed out")+"</h1><p class='muted'>"+h(other?"Another account signed in on this computer, so this tab was closed.":"You signed out in another tab, so this tab was closed too.")+"</p>"+
      (n?"<p class='wg-note' id='wgKept'>"+h((n===1?"1 change is kept on this computer. It is sent when the same person signs in here again.":"{0} changes are kept on this computer. They are sent when the same person signs in here again.").replace("{0}",n))+"</p>":"")+"<div class='wg-row'><button class='btn big' type='button' id='wgReopen'>Open again</button></div>");
    document.getElementById("wgReopen").onclick=()=>location.reload(); };
  const again=()=>{ const f=document.getElementById("wgAgainForm"); if(!f&&!OQ.state||tok()===stuck) return; if(f) f.closest(".modal-ov").remove(); asked=false; OQ.resume(); };
  const ask=()=>{ if(closed||G.open||!uid||document.getElementById("wgAgainForm")) return; asked=true; stuck=tok();
    const m=modalShell(T("Please sign in again"),"<form id='wgAgainForm' class='wg-again' novalidate><p>"+h(T("Your sign-in has run out. Your work is kept on this computer and is sent after you sign in."))+"</p><label class='fld'><span>"+h(T("E-mail"))+"</span><input id='waMail' type='email' dir='ltr' autocomplete='username' readonly value='"+h(G.user&&G.user.email||"")+"'></label>"+
      "<label class='fld'><span>"+h(T("Password"))+"</span><input id='waPass' type='password' autocomplete='current-password'></label><p class='su-err' id='waErr' role='alert'></p></form>",{ok:T("Sign in"),cancel:T("Later")}), $=s=>m.box.querySelector(s), ok=$("[data-ok]");
    const go=async()=>{ const pw=$("#waPass").value, err=t=>{ $("#waErr").textContent=T(t[0])+(t[1]?" ("+t[1]+")":""); }; if(!pw) return err(["Please enter your e-mail and password."]); ok.disabled=true; err([""]);
      try{ const r=await G.sb.auth.signInWithPassword({email:G.user.email,password:pw}); if(r.error) throw r.error; m.close(); look(); }catch(x){ err(G.errText(x)); ok.disabled=false; } };
    m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); }); ok.setAttribute("form","wgAgainForm"); $("#wgAgainForm").addEventListener("submit",e=>{ e.preventDefault(); go(); }); $("#waPass").focus(); };
  // whose sign-in does this computer hold now?
  const look=()=>{ if(closed||G.open||G.leaving||!uid) return; const w=G.who(); if(w==null) return; if(w===uid) return again(); if(w) return close("other"); if(byHand()) return close("out"); if(!asked) ask(); };
  G.stopped=st=>{ if(closed||G.leaving) return; if(st==="other") return close("other"); if(st==="closed"){ if(empty()) G.showShut(); return; } if(byHand()) return close("out"); stuck=tok(); if(!asked) ask(); };
  G.sb.auth.onAuthStateChange(()=>{ setTimeout(look,300); });
  window.addEventListener("storage",e=>{ if(e.key==="babyOut"||e.key==="babyboq-auth"||e.key===null) setTimeout(look,300); });
  window.addEventListener("focus",look); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) look(); });
  { const _n=netInfo; netInfo=function(){ if(OQ.state!=="signin") return _n(); if(!OQ.bad.length) return ask(); _n(); const m=document.querySelector("#modal-root .modal-ov:last-child"), b=m&&m.querySelector("[data-ok]"); if(b){ b.textContent=T("Sign in"); b.onclick=()=>{ m.querySelector("[data-x]").click(); ask(); }; } }; }
  { const _e=errToast; errToast=function(e){ if(closed) return; if(e&&typeof e==="object"&&saveErr(e)==="signin"&&e.__op!=="write") return ask(); return _e.apply(this,arguments); }; }   // an action that was under way when the tab was emptied
}
signOutDialog=function(){ OQ.load(); const n=OQ.waiting.length, bad=OQ.bad.length, left=OQ.unkept?"This phone's storage is full. Your last changes are kept only while this page stays open. Do not close it until the signal returns.":n===1?"1 change is not sent yet. It stays on this computer and is sent when you sign in here again.":n?"{0} changes are not sent yet. They stay on this computer and are sent when you sign in here again.":"";
  const m=modalShell(T("Sign out"),"<p>"+h(T("Sign out of B.A.B.Y BOQ on this device?"))+"</p>"+(left?"<p class='wg-note' id='soLeft'>"+h(T(left).replace("{0}",n))+"</p>":"")+(bad?"<p class='wg-note' id='soBad'>"+h(T(bad===1?"1 change was not saved. It stays on this computer.":"{0} changes were not saved. They stay on this computer.").replace("{0}",bad))+"</p>":"")+"<p class='hint'>"+h(T("Closing this tab does not sign you out. On a shared computer, always sign out so nobody else can open your projects."))+"</p>",{ok:T("Sign out"),cancel:T("Stay signed in")});
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  m.box.querySelector("[data-ok]").onclick=()=>{ m.close(); WEB_GATE.signOut(); };
};
{ const _rs=renderSignup; renderSignup=function(){ _rs.apply(this,arguments);
    const p=document.querySelector("#suForm > p.muted"); if(p&&/Claude/.test(p.textContent)) p.textContent=T("You're signed in. Tell us who you are to start measuring.");
    const n=document.getElementById("suName"); if(n&&!n.value&&WEB_GATE.profile&&WEB_GATE.profile.name) n.value=WEB_GATE.profile.name; }; }
{ const _oam=openAccountMenu; openAccountMenu=function(btn){ _oam(btn); const m=document.getElementById("accMenu"); if(!m||!WEB_GATE.isAdmin) return;
    const b=document.createElement("button"); b.setAttribute("role","menuitem"); b.id="amAccounts";
    b.innerHTML="<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><circle cx='9' cy='8' r='3.5'/><path d='M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5'/><path d='M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .7 3.2 2.3 3.5 5'/></svg>"+h(T("Accounts (admin)"));
    b.addEventListener("click",e=>{ e.stopPropagation(); closeAccountMenu(); webAdmin(); });
    const sep=m.querySelector(".am-sep"); m.insertBefore(b,sep||null); }; }

async function webAdmin(){
  if(!WEB_GATE.isAdmin) return;
  const sb=WEB_GATE.sb;
  const m=modalShell(T("User accounts"),"<div id='wadmBody'><div class='loading'><div class='spinner'></div></div></div>",{wide:true,ok:T("Close"),cancel:false});
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.box.querySelector("[data-ok]").onclick=m.close;
  m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  const body=m.box.querySelector("#wadmBody");
  const fmt=t=>t?dFmt(t,{year:"numeric",month:"2-digit",day:"2-digit"}):"—";
  async function load(){
    const [a,c]=await Promise.all([sb.rpc("admin_list_accounts"),sb.from("app_config").select("*").eq("id",1).maybeSingle()]);
    if(a.error||c.error){ body.innerHTML="<p class='su-err'>"+h(T("Could not load the accounts."))+" ("+h((a.error||c.error).message)+")</p>"; return; }
    const L=a.data, cf=c.data, waiting=L.filter(x=>!x.approved&&!x.blocked).length;
    body.innerHTML="<div class='wadm-set'>"+
      "<label class='chk'><input type='checkbox' id='wadmOpen'"+(cf.open_signup?" checked":"")+"> "+h(T("Let new accounts in without my approval"))+"</label>"+
      "<label class='chk'><input type='checkbox' id='wadmMaint'"+(cf.maintenance?" checked":"")+"> "+h(T("Close the app for maintenance (only the admin can use it)"))+"</label>"+
      "<label class='fld'><span>"+h(T("Message shown to everyone"))+"</span><input id='wadmMsg' maxlength='300' value='"+h(cf.message||"")+"'></label>"+
      "<div class='wg-row'><button class='btn small' id='wadmSave'>"+h(T("Save"))+"</button><span class='muted small' id='wadmSaved'></span></div></div>"+
      "<p class='muted small'>"+h(T("{0} accounts · {1} waiting for approval").replace("{0}",L.length).replace("{1}",waiting))+"</p>"+
      "<div class='wadm-wrap'><table class='wadm'><thead><tr><th>"+h(T("Name"))+"</th><th>"+h(T("E-mail"))+"</th><th>"+h(T("Status"))+"</th><th class='num'>"+h(T("Projects"))+"</th><th>"+h(T("Created"))+"</th><th>"+h(T("Last sign-in"))+"</th><th></th></tr></thead><tbody>"+
      L.map(x=>{ const st=x.blocked?["blk","Blocked"]:!x.approved?["wait","Waiting"]:["ok",x.is_admin?"Admin":"Approved"];
        const me=x.id===(WEB_GATE.user&&WEB_GATE.user.id);
        const act=(!x.approved&&!x.blocked?"<button class='btn small' data-wa='approve' data-id='"+h(x.id)+"'>"+h(T("Approve"))+"</button>":"")+
          (x.blocked?"<button class='btn ghost small' data-wa='unblock' data-id='"+h(x.id)+"'>"+h(T("Unblock"))+"</button>":(me?"":"<button class='btn ghost small danger' data-wa='block' data-id='"+h(x.id)+"'>"+h(T("Block"))+"</button>"));
        return "<tr data-acc='"+h(x.id)+"'><td>"+h(x.name||"—")+"</td><td class='wa-mail'>"+h(x.email||"")+"</td><td class='wa-st "+st[0]+"'>"+h(T(st[1]))+"</td><td class='num' data-l='"+h(T("Projects"))+"'>"+h(String(x.projects))+"</td><td data-l='"+h(T("Created"))+"'>"+h(fmt(x.created_at))+"</td><td data-l='"+h(T("Last sign-in"))+"'>"+h(fmt(x.last_sign_in_at))+"</td><td class='wa-act'>"+act+"</td></tr>"; }).join("")+
      "</tbody></table></div>";
    body.querySelector("#wadmSave").onclick=async()=>{ const r=await sb.rpc("admin_set_config",{p_open_signup:body.querySelector("#wadmOpen").checked,p_maintenance:body.querySelector("#wadmMaint").checked,p_message:body.querySelector("#wadmMsg").value.trim()});
      if(r.error) return toast(T("Could not save.")+" "+r.error.message); WEB_GATE.config=null; body.querySelector("#wadmSaved").textContent=T("Saved"); };
    body.querySelectorAll("[data-wa]").forEach(b=>b.onclick=async()=>{ const k=b.dataset.wa, id=b.dataset.id;
      if(k==="block"&&!await confirmBox(T("Block this account?"),T("A blocked account cannot open or change anything until you unblock it."),T("Block"))) return;
      b.disabled=true; const r=await sb.rpc("admin_set_account",k==="approve"?{target:id,p_approved:true}:{target:id,p_blocked:k==="block"});
      if(r.error){ b.disabled=false; return toast(T("Could not save.")+" "+r.error.message); }
      toast(T(k==="approve"?"Account approved":k==="block"?"Account blocked":"Account unblocked")); load(); });
  }
  load();
}
