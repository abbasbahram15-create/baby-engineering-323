/* ============================================================
   B.A.B.Y BOQ web edition — storage adapter (web build only)
   Gives the app the same interface as claude.use("db" | "assets" | "user" | "downloads" | "sample"),
   kept in Supabase: one row per document in table documents (owner, path, data).
   The server's rules decide what a person may read and write; this file only translates.
   ============================================================ */
var WEB_STORE=(function(){
  var PAGE=1000;                                   // PostgREST returns at most 1000 rows per request
  var LINK_SECONDS=10*365*24*3600;                 // the app stores photo links, so they must last
  function clone(v){ return v==null?v:JSON.parse(JSON.stringify(v)); }
  // the HTTP status goes with every error: only it tells "sign-in gone" (401) from "refused" (403), see saveErr in rules_core.js; 0 = no answer
  function fail(error,status){ var e=new Error(error&&error.message||String(error)); if(error&&error.code) e.code=error.code;
    var st=status!=null?status:error&&error.status!=null?error.status:error&&error.statusCode; if(st!=null&&st!==""&&!isNaN(+st)) e.status=+st; return e; }
  function newId(){ var c="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", a=new Uint8Array(20), s="";
    (typeof crypto!=="undefined"&&crypto.getRandomValues?crypto:require("crypto").webcrypto).getRandomValues(a);
    for(var i=0;i<20;i++) s+=c[a[i]%62]; return s; }
  // the few calls to Supabase, all for the signed-in owner
  // who(): whose sign-in this computer holds now ("" = nobody, null = not known). A tab left open by the one before must not read or write with the next person's sign-in:
  // the server would answer his reads with "nothing there"
  function sbApi(sb, uid, who){
    var mine=function(){ var w=who&&who(); if(w&&w!==uid) throw fail({message:"owner_mismatch",code:"owner_mismatch"},403); };
    var T=function(){ return sb.from("documents"); };
    var stop=function(q,signal){ return signal&&q.abortSignal?q.abortSignal(signal):q; };   // a save that got no answer in time is given up (features13.js)
    return {
      get: async function(path){ mine(); var r=await T().select("data").eq("owner",uid).eq("path",path).maybeSingle(); mine(); if(r.error) throw fail(r.error,r.status);
        return r.data?{exists:true,data:r.data.data}:{exists:false,data:null}; },
      list: async function(parent){ var out=[], from=0;
        for(;;){ mine(); var r=await T().select("path,data").eq("owner",uid).eq("parent",parent).order("created_at").order("path").range(from,from+PAGE-1); mine();
          if(r.error) throw fail(r.error,r.status);
          r.data.forEach(function(x){ out.push({id:x.path.slice(parent.length+1),data:x.data}); });
          if(r.data.length<PAGE) return out; from+=PAGE; } },
      set: async function(path,data,signal){ mine(); var r=await stop(T().upsert({owner:uid,path:path,data:clone(data)},{onConflict:"owner,path"}),signal); if(r.error) throw fail(r.error,r.status); },
      merge: async function(path,data,signal){ mine(); var r=await stop(sb.rpc("doc_merge",{p_path:path,p_data:clone(data),p_owner:uid}),signal); if(r.error) throw fail(r.error,r.status); },
      del: async function(path,signal){ mine(); var r=await stop(T().delete().eq("owner",uid).eq("path",path),signal); if(r.error) throw fail(r.error,r.status); },
      upload: async function(blob){ mine();
        var ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[blob.type]||"bin";
        var name=uid+"/"+Date.now()+"-"+newId()+"."+ext, B=sb.storage.from("uploads");
        var u=await B.upload(name,blob,{contentType:blob.type||"application/octet-stream",upsert:false}); if(u.error) throw fail(u.error);
        var s=await B.createSignedUrl(name,LINK_SECONDS); if(s.error) throw fail(s.error);
        return {id:name,url:s.data.signedUrl}; }
    };
  }
  // the Firestore-like handle the app expects (same shape as the claude.use("db") mock in the tests)
  function makeDb(api){
    function snap(exists,data){ return {exists:exists,data:function(){ return clone(data||{}); }}; }
    function doc(path){ return {
      get: async function(){ var r=await api.get(path); return snap(r.exists,r.data); },
      set: async function(d,signal){ await api.set(path,clone(d),signal); },
      update: async function(d,signal){ await api.merge(path,clone(d),signal); },
      delete: async function(signal){ await api.del(path,signal); } }; }
    function collection(path){ var q={
      add: async function(d){ var id=newId(); await api.set(path+"/"+id,clone(d)); return {id:id}; },
      get: async function(){ var L=await api.list(path); return {docs:L.map(function(x){ return {id:x.id,exists:true,data:function(){ return clone(x.data); }}; })}; },
      orderBy: function(){ return q; }, limit: function(){ return q; },
      doc: function(id){ return doc(path+"/"+id); } }; return q; }
    return {collection:collection, doc:doc, abortable:true};
  }
  function makeUser(uid){ return {id:async function(){ return uid; }, can:async function(){ return true; }, canEdit:async function(){ return true; }, isOwner:async function(){ return false; }}; }
  function makeAssets(api){ return {upload:function(blob){ return api.upload(blob); }}; }
  // a file the app hands over is saved by the browser
  async function browserDownload(o){ var url=URL.createObjectURL(o.data), a=document.createElement("a");
    a.href=url; a.download=o.filename||"download"; a.rel="noopener"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); },60000); return true; }
  function makeCaps(o){ var caps={db:makeDb(o.api), user:makeUser(o.uid), assets:makeAssets(o.api), downloads:{save:o.download||browserDownload}, sample:null};
    return {use:async function(name){ return Object.prototype.hasOwnProperty.call(caps,name)?caps[name]:null; }}; }
  return {sbApi:sbApi, makeDb:makeDb, makeUser:makeUser, makeAssets:makeAssets, makeCaps:makeCaps, newId:newId};
})();
if(typeof module!=="undefined"&&module.exports) module.exports=WEB_STORE;
