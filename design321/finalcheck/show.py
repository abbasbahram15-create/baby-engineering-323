import json,sys
f=sys.argv[1]
for i,line in enumerate(open(f)):
    line=line.strip()
    if not line: continue
    try: o=json.loads(line)
    except Exception as e:
        print(i,'BAD',line[:300]); continue
    if 'progress' in o:
        print(f"[{i}] PROGRESS: {o['progress']}")
    else:
        print(f"[{i}] {o.get('severity','?').upper()} | {o.get('where','')}")
        print("   PROBLEM:",o.get('problem',''))
        print("   EVIDENCE:",o.get('evidence',''))
        print("   FIX:",o.get('suggestedFix',''))
    print()
