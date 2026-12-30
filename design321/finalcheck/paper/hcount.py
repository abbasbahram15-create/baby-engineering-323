import re,sys,json
D=open('boq/dict.txt',encoding='utf-8').read()
KU=set('ەۆێڵڕڤ')
words=re.findall(r'[؀-ۿ‌]+',D)
kw=[w for w in words if set(w)&KU]
a=[w for w in kw if 'ھ' in w]; b=[w for w in kw if 'ه' in w]
res=dict(all_06be=D.count('ھ'),all_0647=D.count('ه'),kurdish_words=len(kw),kw_with_06be=len(a),kw_with_0647=len(b),ex_06be=sorted(set(a))[:6],ex_0647=sorted(set(b))[:6])
L=open('docs/2026-12-06-v321-design.md',encoding='utf-8').read().split('\n')
s15=[(n,l) for n,l in enumerate(L[1631:1683],1632) if re.search(r'deduct|line 46|\b46\b',l)]
if len(sys.argv)>1 and sys.argv[1]=='json':
    print(json.dumps({"addendum":"to the finding on the Kurdish letter h (roomrule.js fold): counted in boq/dict.txt, the app's own dictionary","counts":res,"section15_lines_naming_46_or_deduct":[n for n,_ in s15]},ensure_ascii=False))
    print(json.dumps({"correction":"to the finding on question 3 'Mark and ask' / 'Leave them' (jsonl line 17): the clause 'no message is designed for it' is too strong. Exact state of the design: the repair message belongs to the repair; the net's message is defined for doors and windows that get a room only through line 46's fall-back by point (design line 94), and the design does not say whether a door that hangs beyond its wall after a 3.2 Split is among them; 'Whatever else enters or leaves a list at a save ... shows nothing'. The rest of the finding stands: line 188 says wcCarryOpenings, called in wlSaveWalls, also serves 'the repair of openings saved off their wall', and line 94 says 'every later save of that plan's walls keeps openings on walls and rebuilds the rooms' lists again'."},ensure_ascii=False))
    print(json.dumps({"progress":"list done (items 1 to 6); quotes behind the last three findings read again in the design and the paper; returning the structured result"},ensure_ascii=False))
else:
    print(res); print('section 15 lines naming 46/deduct:'); [print(n,l[:400]) for n,l in s15]
