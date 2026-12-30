import json,sys
out=sys.argv[1]
items=json.load(sys.stdin)
with open(out,'a',encoding='utf8') as f:
    for it in items:
        f.write(json.dumps(it,ensure_ascii=False)+"\n")
print("appended",len(items))
