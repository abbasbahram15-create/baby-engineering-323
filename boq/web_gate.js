/* ============================================================
   B.A.B.Y BOQ web edition — sign-in gate (web build only)
   Runs before the app. window.claude.use(...) answers only after the person is signed in,
   approved and not blocked; until then the app's boot() waits and this gate owns the page.
   The server's rules enforce the same: an unapproved or blocked account reads and writes nothing.
   Only the project address and the publishable key are here — never a secret key.
   ============================================================ */
var WEB_GATE=(function(){
  var CFG={url:"https://ypsxbtwmnovpvrgfwmkm.supabase.co", key:"sb_publishable_g-PrsTY4iIDBq01kyLO6Kg_5psK3jg_", version:"3.2.2"};
  var sb=supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:"babyboq-auth"}});
  var G={sb:sb, version:CFG.version, config:null, profile:null, user:null, isAdmin:false, recovery:false, open:true};
  var resolveCaps, capsReady=new Promise(function(r){ resolveCaps=r; });
  window.claude={use:function(name){ return capsReady.then(function(c){ return c.use(name); }); }};
  sb.auth.onAuthStateChange(function(ev){ if(ev==="PASSWORD_RECOVERY"){ G.recovery=true; if(G.started) showNewPassword(); } });

  var tr=function(s){ return typeof T==="function"?T(s):s; };
  var esc=function(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); };
  var $=function(id){ return document.getElementById(id); };
  function css(){ var st=document.createElement("style"); st.id="wgCss"; st.textContent=
    "body.wg #netBtn{display:none}body.wg .brand,body.wg [data-act=account],body.wg #bellBtn{pointer-events:none;opacity:.45}"+
    ".wg-links{display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:space-between;font-size:13.5px}"+
    ".wg-note{background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-size:13.5px;line-height:1.55;margin:0}"+
    ".wg-ok{color:var(--accent);font-size:13.5px;margin:0;line-height:1.5}"+
    ".wg-again{display:contents}.wg-again .fld{flex:0 0 auto}"+
    ".wg-row{display:flex;flex-wrap:wrap;gap:8px}"+
    ".wadm-wrap{overflow-x:auto;max-width:100%}.wadm{width:100%;border-collapse:collapse;font-size:13px}"+
    ".wadm th,.wadm td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:start;vertical-align:middle}"+
    ".wadm th{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);white-space:nowrap}"+
    ".wadm td.num,.wadm th.num{text-align:end}.wadm .wa-mail{overflow-wrap:anywhere;min-width:190px}"+
    ".wadm .wa-st{font-weight:600;white-space:nowrap}.wadm .wa-st.wait{color:#B7791F}.wadm .wa-st.blk{color:var(--danger)}"+
    ".wadm .wa-act{white-space:nowrap}.wadm .wa-act .btn{margin-inline-end:4px}"+
    "@media (max-width:640px){.wadm thead{display:none}.wadm,.wadm tbody,.wadm tr,.wadm td{display:block;width:auto}.wadm tr{padding:8px 0;border-bottom:1px solid var(--line)}.wadm td{border:0;padding:2px 0;text-align:start}.wadm td.num{text-align:start}.wadm td[data-l]::before{content:attr(data-l) \": \";color:var(--muted);font-size:12px}.wadm .wa-act{padding-top:6px}}"+
    ".wadm-set{display:flex;flex-direction:column;gap:8px;border:1px solid var(--line);border-radius:8px;padding:10px 12px}.wadm-set .fld{flex:0 0 auto}";
    document.head.appendChild(st); }
  // ---- screens (inside the app's own sign-up frame, so the look and the translations are the app's) ----
  function frame(inner){ var m=$("main"); if(!m) return;
    document.body.classList.add("gate","wg"); var tb=$("tbActions"); if(tb) tb.innerHTML=""; var cr=$("tbCrumb"); if(cr) cr.textContent="";
    m.innerHTML="<section class='signup' id='wgBox'><div class='su-art' aria-hidden='true'><div class='bp'></div><div class='su-mark'>B.A.B.Y<br>BOQ</div></div>"+
      "<div class='su-card'>"+inner+"</div></section>";
    var f=m.querySelector("input"); if(f&&window.innerWidth>760) f.focus(); }
  function note(){ var c=G.config; return c&&c.maintenance?"<p class='wg-note' id='wgMaint'>"+esc(tr("The app is closed for maintenance."))+(c.message?" "+esc(c.message):"")+"</p>":""; }
  function fld(id,label,type,ac){ return "<label class='fld'><span>"+esc(tr(label))+"</span><input id='"+id+"' type='"+type+"' autocomplete='"+ac+"'"+(type==="email"?" inputmode='email' dir='ltr'":"")+" required></label>"; }
  function setErr(t,raw){ var e=$("wgErr"); if(e){ e.textContent=tr(t)+(raw?" ("+raw+")":""); } }
  function busy(on){ var b=document.querySelector("#wgBox button[type=submit]"); if(b) b.disabled=!!on; }
  function errText(e){ var m=String(e&&(e.code||"")+" "+(e&&e.message||e)).toLowerCase();
    if(/invalid.login|invalid_credentials/.test(m)) return ["Wrong e-mail or password."];
    if(/not.confirmed/.test(m)) return ["Please confirm your e-mail first: open the link we sent you."];
    if(/already.registered|user_already_exists|already been registered/.test(m)) return ["An account with this e-mail already exists. Sign in instead."];
    if(/weak|password should|at least/.test(m)) return ["The password must be at least 8 characters."];
    if(/rate|429|too many/.test(m)) return ["Too many tries. Please wait a few minutes and try again."];
    if(/not.authorized|email_address_not_authorized|sending|smtp/.test(m)) return ["The e-mail could not be sent. Please try again later or contact the owner."];
    if(/email_address_invalid|invalid.*email|valid email/.test(m)) return ["Please enter a valid e-mail address."];
    if(/fetch|network|offline|timeout/.test(m)) return ["No connection to the server. Check the internet and try again."];
    return ["Something went wrong. Please try again.", e&&e.message||String(e)]; }
  function link(id,text){ return "<button type='button' class='linkbtn' id='"+id+"'>"+esc(tr(text))+"</button>"; }

  // unsent work on this computer: of anybody (nobody is signed in yet, so no name is shown), of one person
  function keys(re){ var n=0; try{ for(var i=0;i<localStorage.length;i++) if(re.test(localStorage.key(i)||"")) n++; }catch(e){} return n; }
  function someWaits(){ try{ return keys(/^babyQe_/)>0||Object.keys(localStorage).some(function(k){ return /^babyQ_/.test(k)&&(localStorage.getItem(k)||"").length>2; }); }catch(e){ return false; } }
  function someBad(){ return keys(/^babyQx_/)>0; }
  function showSignIn(msg){ G.mode="signin";
    frame("<form id='wgForm' novalidate style='display:contents'><h1>"+esc(tr("Sign in"))+"</h1>"+note()+
      (msg?"<p class='wg-ok' id='wgMsg'>"+esc(tr(msg))+"</p>":"")+(someWaits()?"<p class='wg-note' id='wgOther'>"+esc(tr("Unsent changes are waiting on this computer. They are sent when the person who made them signs in here again."))+"</p>":"")+(someBad()?"<p class='wg-note' id='wgBad'>"+esc(tr("Changes that were not saved are kept on this computer. The person who made them sees them after signing in here again."))+"</p>":"")+
      fld("wgMail","E-mail","email","email")+fld("wgPass","Password","password","current-password")+
      "<p class='su-err' id='wgErr' role='alert'></p><button class='btn big' type='submit' id='wgGo'>"+esc(tr("Sign in"))+"</button>"+
      "<div class='wg-links'>"+link("wgToUp","Create an account")+link("wgToForgot","Forgot your password?")+"</div></form>");
    $("wgToUp").onclick=showSignUp; $("wgToForgot").onclick=showForgot;
    $("wgForm").addEventListener("submit",async function(e){ e.preventDefault(); setErr("");
      var em=$("wgMail").value.trim(), pw=$("wgPass").value; if(!em||!pw) return setErr("Please enter your e-mail and password.");
      busy(true); try{ var r=await sb.auth.signInWithPassword({email:em,password:pw}); if(r.error) throw r.error; await afterSignIn(); }
      catch(x){ var t=errText(x); setErr(t[0],t[1]); busy(false); } }); }
  function showSignUp(){ G.mode="signup";
    frame("<form id='wgForm' novalidate style='display:contents'><h1>"+esc(tr("Create your B.A.B.Y BOQ account"))+"</h1>"+note()+
      "<p class='muted'>"+esc(tr("After you sign up, the owner approves your account. Then you can start."))+"</p>"+
      fld("wgName","Full name","text","name")+fld("wgMail","E-mail","email","email")+fld("wgPass","Password","password","new-password")+
      "<em class='hint'>"+esc(tr("At least 8 characters."))+"</em>"+fld("wgPass2","Repeat the password","password","new-password")+
      "<p class='su-err' id='wgErr' role='alert'></p><button class='btn big' type='submit' id='wgGo'>"+esc(tr("Create account"))+"</button>"+
      "<div class='wg-links'>"+link("wgToIn","I already have an account")+"</div></form>");
    $("wgToIn").onclick=function(){ showSignIn(); };
    $("wgForm").addEventListener("submit",async function(e){ e.preventDefault(); setErr("");
      var nm=$("wgName").value.trim(), em=$("wgMail").value.trim(), pw=$("wgPass").value, pw2=$("wgPass2").value;
      if(nm.length<2) return setErr("Please enter your full name.");
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setErr("Please enter a valid e-mail address.");
      if(pw.length<8) return setErr("The password must be at least 8 characters.");
      if(pw!==pw2) return setErr("The two passwords are not the same.");
      busy(true); try{ var r=await sb.auth.signUp({email:em,password:pw,options:{data:{name:nm},emailRedirectTo:here()}}); if(r.error) throw r.error;
        if(r.data&&r.data.session) await afterSignIn(); else showCheckMail(em); }
      catch(x){ var t=errText(x); setErr(t[0],t[1]); busy(false); } }); }
  function showCheckMail(em){ G.mode="checkmail";
    frame("<h1>"+esc(tr("Check your e-mail"))+"</h1><p class='wg-note' id='wgCheck'>"+esc(tr("We sent a link to {0}. Open it to confirm your e-mail, then sign in here.").replace("{0}",em))+"</p>"+
      "<p class='muted'>"+esc(tr("After you sign up, the owner approves your account. Then you can start."))+"</p>"+
      "<div class='wg-links'>"+link("wgToIn","Back to sign in")+"</div>");
    $("wgToIn").onclick=function(){ showSignIn(); }; }
  function showForgot(){ G.mode="forgot";
    frame("<form id='wgForm' novalidate style='display:contents'><h1>"+esc(tr("Reset your password"))+"</h1>"+
      "<p class='muted'>"+esc(tr("Enter your e-mail. We will send you a link to choose a new password."))+"</p>"+fld("wgMail","E-mail","email","email")+
      "<p class='su-err' id='wgErr' role='alert'></p><button class='btn big' type='submit' id='wgGo'>"+esc(tr("Send the link"))+"</button>"+
      "<div class='wg-links'>"+link("wgToIn","Back to sign in")+"</div></form>");
    $("wgToIn").onclick=function(){ showSignIn(); };
    $("wgForm").addEventListener("submit",async function(e){ e.preventDefault(); setErr("");
      var em=$("wgMail").value.trim(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setErr("Please enter a valid e-mail address.");
      busy(true); try{ var r=await sb.auth.resetPasswordForEmail(em,{redirectTo:here()}); if(r.error) throw r.error; showSignIn("If an account uses this e-mail, a link to reset the password is on its way."); }
      catch(x){ var t=errText(x); setErr(t[0],t[1]); busy(false); } }); }
  function showNewPassword(){ G.mode="newpw";
    frame("<form id='wgForm' novalidate style='display:contents'><h1>"+esc(tr("Choose a new password"))+"</h1>"+
      fld("wgPass","New password","password","new-password")+"<em class='hint'>"+esc(tr("At least 8 characters."))+"</em>"+fld("wgPass2","Repeat the password","password","new-password")+
      "<p class='su-err' id='wgErr' role='alert'></p><button class='btn big' type='submit' id='wgGo'>"+esc(tr("Save the new password"))+"</button></form>");
    $("wgForm").addEventListener("submit",async function(e){ e.preventDefault(); setErr("");
      var pw=$("wgPass").value, pw2=$("wgPass2").value;
      if(pw.length<8) return setErr("The password must be at least 8 characters."); if(pw!==pw2) return setErr("The two passwords are not the same.");
      busy(true); try{ var r=await sb.auth.updateUser({password:pw}); if(r.error) throw r.error; G.recovery=false; await afterSignIn(); }
      catch(x){ var t=errText(x); setErr(t[0],t[1]); busy(false); } }); }
  function showWait(kind){ G.mode=kind; var em=G.user&&G.user.email||"";
    var title=kind==="blocked"?"Your account is blocked":kind==="maintenance"?"Closed for maintenance":"Your account is waiting for approval";
    var text=kind==="blocked"?"Contact the owner of B.A.B.Y BOQ to have it reopened.":kind==="maintenance"?"The app is closed for maintenance. Please come back later.":"The owner of B.A.B.Y BOQ approves new accounts. You can close this page and come back later.";
    frame("<h1 id='wgWait' data-kind='"+kind+"'>"+esc(tr(title))+"</h1><p class='muted'>"+esc(tr(text))+"</p>"+
      (kind==="maintenance"&&G.config&&G.config.message?"<p class='wg-note'>"+esc(G.config.message)+"</p>":"")+
      (kind!=="maintenance"&&G.user&&keys(new RegExp("^babyQe_"+G.user.id+"\\|"))?"<p class='wg-note' id='wgKept'>"+esc(tr("Your account cannot save at the moment. Your work is kept on this device. Contact the owner of the app."))+"</p>":"")+
      "<p class='hint'>"+esc(tr("Signed in as {0}").replace("{0}",em))+"</p>"+
      "<p class='su-err' id='wgErr' role='alert'></p><div class='wg-row'><button class='btn big' type='button' id='wgAgain'>"+esc(tr("Check again"))+"</button>"+
      "<button class='btn ghost big' type='button' id='wgOut'>"+esc(tr("Sign out"))+"</button></div>");
    $("wgAgain").onclick=async function(){ this.disabled=true; try{ await loadConfig(); await afterSignIn(); }catch(x){ showError(x); } };
    $("wgOut").onclick=function(){ signOut(); }; }
  function showError(x){ G.mode="error"; var t=errText(x);
    frame("<h1>"+esc(tr("Cannot reach B.A.B.Y BOQ"))+"</h1><p class='su-err' id='wgErr' role='alert'>"+esc(tr(t[0]))+(t[1]?" ("+esc(t[1])+")":"")+"</p>"+
      "<div class='wg-row'><button class='btn big' type='button' id='wgAgain'>"+esc(tr("Try again"))+"</button></div>");
    $("wgAgain").onclick=function(){ start(); }; }
  function here(){ return location.origin+location.pathname; }

  // ---- for the waiting list (features13.js): who is signed in on this computer, can the sign-in be renewed, is the account open ----
  G.who=function(){ var s; try{ s=localStorage.getItem("babyboq-auth"); }catch(e){ return null; } if(!s) return ""; try{ s=JSON.parse(s); return s&&s.user&&s.user.id||null; }catch(e){ return null; } };
  G.renew=async function(){ try{ var r=await Promise.race([sb.auth.refreshSession(),new Promise(function(x){ setTimeout(function(){ x(null); },10000); })]); if(!r) return "net"; if(!r.error&&r.data&&r.data.session) return "ok";
    var e=r.error||{}; return e.name==="AuthRetryableFetchError"||e.status===0||e.status===429||e.status>=500?"net":"gone"; }catch(e){ return "net"; } };
  G.account=async function(e,uid){ if(!e||+e.status!==403) return "open"; try{ var r=await sb.from("profiles").select("approved,blocked").eq("id",uid).maybeSingle(); if(!r.error) G.profile=r.data; return r.error?"net":r.data&&r.data.approved&&!r.data.blocked?"open":"closed"; }catch(x){ return "net"; } };

  async function loadConfig(){ var r=await sb.from("app_config").select("min_version,maintenance,message,open_signup").eq("id",1).maybeSingle();
    if(r.error) throw r.error; G.config=r.data||{min_version:"0",maintenance:false,message:"",open_signup:false}; return G.config; }
  async function afterSignIn(){
    var s=await sb.auth.getSession(); var ses=s.data&&s.data.session; if(!ses) return showSignIn();
    G.user=ses.user;
    var r=await sb.from("profiles").select("id,name,approved,blocked,is_admin").eq("id",ses.user.id).maybeSingle();
    if(r.error) return showError(r.error);
    G.profile=r.data; G.isAdmin=!!(r.data&&r.data.is_admin&&!r.data.blocked);
    if(!r.data||r.data.blocked) return showWait(r.data?"blocked":"waiting");
    if(G.config&&G.config.maintenance&&!G.isAdmin) return showWait("maintenance");
    if(!r.data.approved) return showWait("waiting");
    if(G.since) return location.reload();   // the app ran in this tab before and was closed: it starts afresh
    // approved: hand the page to the app
    G.since=Date.now(); G.open=false; G.mode="app"; document.body.classList.remove("gate","wg");
    $("main").innerHTML="<div class='loading'><div class='spinner'></div> "+esc(tr("Loading your projects…"))+"</div>";
    var api=WEB_STORE.sbApi(sb,ses.user.id,G.who);
    resolveCaps(WEB_STORE.makeCaps({api:api,uid:ses.user.id}));
  }
  // "babyOut" is written first: it tells the other tabs that the person left by hand, so they close; a sign-in that only ran out asks for the password instead
  async function signOut(){
    G.leaving=true; try{ if(G.user) localStorage.setItem("babyOut",JSON.stringify({uid:G.user.id,t:Date.now()})); }catch(e){}
    try{ await sb.auth.signOut({scope:"local"}); }catch(e){}
    try{ Object.keys(localStorage).forEach(function(k){ if(/^baby[CT]_/.test(k)) localStorage.removeItem(k); }); }catch(e){}   // cached copies of this person's data
    location.replace(here());
  }
  async function start(){
    G.started=true; G.mode="loading";
    frame("<div class='loading'><div class='spinner'></div> "+esc(tr("Loading…"))+"</div>");
    try{ await loadConfig(); }catch(x){ return showError(x); }
    if(G.recovery) return showNewPassword();
    var s=await sb.auth.getSession();
    if(!(s.data&&s.data.session)) return showSignIn();
    try{ await afterSignIn(); }catch(x){ showError(x); }
  }
  G.signOut=signOut; G.start=start; G.frame=frame; G.errText=errText; G.showShut=function(){ showWait(G.profile&&G.profile.blocked?"blocked":"waiting"); };
  css();
  // after the app's own script has run (its boot() is then waiting on claude.use)
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else setTimeout(start,0);
  return G;
})();
