#!/usr/bin/env python3
# 3.2.1 (first part): line 32 of the design (docs/2026-12-06-v321-design.md) + the version number.
# Exact one-time replacements; every count is checked first, and nothing is written unless all match.
import io, os, sys
B = os.path.dirname(os.path.abspath(__file__)) + '/../boq/'
T = os.path.dirname(os.path.abspath(__file__)) + '/../tests_mr/'
DEC = '["approved","approvedNotes","answered","resubmit","rejected"]'
R = {
 B+'app.js': [
  ("function h(s){ return String(s==null?\"\":s).replace(/&/g,\"&amp;\").replace(/</g,\"&lt;\").replace(/>/g,\"&gt;\").replace(/\"/g,\"&quot;\").replace(/'/g,\"&#39;\"); }\n",
   "function h(s){ return String(s==null?\"\":s).replace(/&/g,\"&amp;\").replace(/</g,\"&lt;\").replace(/>/g,\"&gt;\").replace(/\"/g,\"&quot;\").replace(/'/g,\"&#39;\"); }\n"
   "// a stored value used as a class name is printed only when it is on the fixed list; anything else becomes the fallback (3.2.1)\n"
   "function oneOf(v,list,fb){ return list.indexOf(v)>=0?v:fb; }\n", 1)],
 B+'features5.js': [
  ("\"<div class='cl-d \"+d.decision+\"'>\"", "\"<div class='cl-d \"+oneOf(d.decision,"+DEC+",\"rejected\")+\"'>\"", 1),
  ("\" · “\"+String(d.note||d.answer).slice(0,140)+\"”\"", "\" · “\"+h(String(d.note||d.answer).slice(0,140))+\"”\"", 1),
  ("\"<b>VO \"+v.no+\" — \"", "\"<b>VO \"+h(v.no)+\" — \"", 1),
  ("\"<b>IPC \"+c.no+\"</b>\"", "\"<b>IPC \"+h(c.no)+\"</b>\"", 1)],
 B+'features15.js': [
  ("\"<div class='rfi \"+x.status+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>RFI-\"+String(x.no).padStart(3,\"0\")+\"</b>\"",
   "\"<div class='rfi \"+oneOf(x.status,[\"open\",\"answered\",\"closed\"],\"closed\")+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>RFI-\"+h(String(x.no).padStart(3,\"0\"))+\"</b>\"", 1),
  ("\"<div class='rfi \"+x.status+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>MA-\"+String(x.no).padStart(3,\"0\")+(x.rev?\" rev \"+x.rev:\"\")+\"</b>\"",
   "\"<div class='rfi \"+oneOf(x.status,Object.keys(SUB_ST),\"submitted\")+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>MA-\"+h(String(x.no).padStart(3,\"0\")+(x.rev?\" rev \"+x.rev:\"\"))+\"</b>\"", 1),
  ("\"<div class='rfi'><div class='rfi-h'><b class='num'>RFI-\"+String(x.no).padStart(3,\"0\")+\"</b>\"", "\"<div class='rfi'><div class='rfi-h'><b class='num'>RFI-\"+h(String(x.no).padStart(3,\"0\"))+\"</b>\"", 1),
  ("\"<div class='rfi'><div class='rfi-h'><b class='num'>MA-\"+String(x.no).padStart(3,\"0\")+\"</b>\"", "\"<div class='rfi'><div class='rfi-h'><b class='num'>MA-\"+h(String(x.no).padStart(3,\"0\"))+\"</b>\"", 1),
  ("if(x&&x.status===\"submitted\"){ const u={status:d.decision,", "if(x&&x.status===\"submitted\"&&[\"approved\",\"approvedNotes\",\"resubmit\",\"rejected\"].indexOf(d.decision)>=0){ const u={status:d.decision,", 1)],
 B+'features11.js': [("\"<li class='\"+i.r+\"'>\"", "\"<li class='\"+oneOf(i.r,[\"p\",\"f\",\"n\"],\"\")+\"'>\"", 2)],
 B+'features10.js': [("\"<div class='ot \"+(t.status||\"todo\")+(late(t)?\" late\":\"\")+\"'>\"", "\"<div class='ot \"+oneOf(t.status,[\"todo\",\"doing\",\"done\"],\"todo\")+(late(t)?\" late\":\"\")+\"'>\"", 1)],
 B+'features17.js': [("\"<div class='g-row \"+x.status+\"'>\"", "\"<div class='g-row \"+oneOf(x.status,Object.keys(G_ST),\"active\")+\"'>\"", 1)],
 B+'features30.js': [("\"<g class='wl-op \"+o.kind+\"' data-op='\"", "\"<g class='wl-op \"+oneOf(o.kind,[\"door\",\"window\"],\"window\")+\"' data-op='\"", 1)],
 B+'features20.js': [
  ("const APP_VER=32;", "const APP_VER=32.1;", 1),
  ("const verLabel=v=>{ const n=Number(v); return isFinite(n)&&n>0?(n/10).toFixed(1):String(v==null?\"\":v); };",
   "/* a small fix release adds one more part: 32.1 → \"3.2.1\" */\nconst verLabel=v=>{ const n=Number(v); if(!(isFinite(n)&&n>0)) return String(v==null?\"\":v); const a=Math.floor(n+1e-9), p=Math.round((n-a)*10); return (a/10).toFixed(1)+(p?\".\"+p:\"\"); };", 1),
  ("const RELEASES=[\n  {v:32,items:", "const RELEASES=[\n  {v:32.1,items:[\"🔒 Safety fix: a comment typed in the client link is now always shown as plain text.\"]},\n  {v:32,items:", 1)],
}
TEST = {
 T+'t9d_version.js': [
  ("assert(/^v3\\.2 /.test(foot),'footer shows v3.2: '+foot);", "assert(/^v3\\.2\\.1 /.test(foot),'footer shows v3.2.1: '+foot);", 1),
  ("assert(/· Version 3\\.2$/.test(am),'account menu shows Version 3.2: '+am);", "assert(/· Version 3\\.2\\.1$/.test(am),'account menu shows Version 3.2.1: '+am);", 1),
  ("'Version 3.2','What\\'s new: this version'", "'Version 3.2.1','What\\'s new: this version'", 1),
  ("'Version 3.1 | Version 3.0 | Version 2.9", "'Version 3.2 | Version 3.1 | Version 3.0 | Version 2.9", 1),
  ("'32','the version remembered as seen is 32 inside'", "'32.1','the version remembered as seen is 32.1 inside'", 1)],
}
# patterns without the string's own outer quotes (the source goes on inside the same string)
R[B+'features5.js'] = [
  ("<div class='cl-d \"+d.decision+\"'>", "<div class='cl-d \"+oneOf(d.decision,"+DEC+",\"rejected\")+\"'>", 1),
  ("\" · “\"+String(d.note||d.answer).slice(0,140)+\"”\"", "\" · “\"+h(String(d.note||d.answer).slice(0,140))+\"”\"", 1),
  ("<b>VO \"+v.no+\" — \"", "<b>VO \"+h(v.no)+\" — \"", 1),
  ("<b>IPC \"+c.no+\"</b>", "<b>IPC \"+h(c.no)+\"</b>", 1)]
R[B+'features15.js'] = [
  ("<div class='rfi \"+x.status+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>RFI-\"+String(x.no).padStart(3,\"0\")+\"</b>",
   "<div class='rfi \"+oneOf(x.status,[\"open\",\"answered\",\"closed\"],\"closed\")+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>RFI-\"+h(String(x.no).padStart(3,\"0\"))+\"</b>", 1),
  ("<div class='rfi \"+x.status+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>MA-\"+String(x.no).padStart(3,\"0\")+(x.rev?\" rev \"+x.rev:\"\")+\"</b>",
   "<div class='rfi \"+oneOf(x.status,Object.keys(SUB_ST),\"submitted\")+(late?\" late\":\"\")+\"'><div class='rfi-h'><b class='num'>MA-\"+h(String(x.no).padStart(3,\"0\")+(x.rev?\" rev \"+x.rev:\"\"))+\"</b>", 1),
  ("<div class='rfi'><div class='rfi-h'><b class='num'>RFI-\"+String(x.no).padStart(3,\"0\")+\"</b>", "<div class='rfi'><div class='rfi-h'><b class='num'>RFI-\"+h(String(x.no).padStart(3,\"0\"))+\"</b>", 1),
  ("<div class='rfi'><div class='rfi-h'><b class='num'>MA-\"+String(x.no).padStart(3,\"0\")+\"</b>", "<div class='rfi'><div class='rfi-h'><b class='num'>MA-\"+h(String(x.no).padStart(3,\"0\"))+\"</b>", 1),
  ("if(x&&x.status===\"submitted\"){ const u={status:d.decision,", "if(x&&x.status===\"submitted\"&&[\"approved\",\"approvedNotes\",\"resubmit\",\"rejected\"].indexOf(d.decision)>=0){ const u={status:d.decision,", 1)]
R[B+'features11.js'] = [("<li class='\"+i.r+\"'>", "<li class='\"+oneOf(i.r,[\"p\",\"f\",\"n\"],\"\")+\"'>", 2)]
R[B+'features10.js'] = [("<div class='ot \"+(t.status||\"todo\")+(late(t)?\" late\":\"\")+\"'>", "<div class='ot \"+oneOf(t.status,[\"todo\",\"doing\",\"done\"],\"todo\")+(late(t)?\" late\":\"\")+\"'>", 1)]
R[B+'features17.js'] = [("<div class='g-row \"+x.status+\"'>", "<div class='g-row \"+oneOf(x.status,Object.keys(G_ST),\"active\")+\"'>", 1)]
R[B+'features30.js'] = [("<g class='wl-op \"+o.kind+\"' data-op='", "<g class='wl-op \"+oneOf(o.kind,[\"door\",\"window\"],\"window\")+\"' data-op='", 1)]
which = TEST if sys.argv[1:] == ['tests'] else R
out = {}
for f, reps in which.items():
    s = io.open(f, encoding='utf-8').read()
    for old, new, n in reps:
        assert s.count(old) == n, (os.path.basename(f), s.count(old), n, old[:60])
        s = s.replace(old, new)
    out[f] = s
if which is R:
    EN = "🔒 Safety fix: a comment typed in the client link is now always shown as plain text."
    d = io.open(B+'dict.txt', encoding='utf-8').read(); assert EN not in d
    out[B+'dict.txt'] = d.rstrip('\n') + '\n' + EN + "|🔒 إصلاح أمني: التعليق المكتوب في رابط العميل يُعرض الآن دائماً كنص عادي.|🔒 چاککردنی سەلامەتی: ئەو لێدوانەی لە بەستەری کڕیار دەنووسرێت ئێستا هەمیشە وەک دەقی ئاسایی پیشان دەدرێت.\n"
    t = io.open(B+'dict_tr.txt', encoding='utf-8').read(); assert EN not in t
    out[B+'dict_tr.txt'] = t.rstrip('\n') + '\n' + EN + "|🔒 Güvenlik düzeltmesi: işveren bağlantısında yazılan yorum artık her zaman düz metin olarak gösterilir.\n"
for f, s in out.items():
    if not os.path.exists(f + '.bak321'): io.open(f + '.bak321', 'w', encoding='utf-8').write(io.open(f, encoding='utf-8').read())
    io.open(f, 'w', encoding='utf-8').write(s)
print('patched', len(out), 'files:', ' '.join(os.path.basename(f) for f in out))
