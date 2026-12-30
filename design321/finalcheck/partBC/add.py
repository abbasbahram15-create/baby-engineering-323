import sys, json
# usage: python3 add.py  (reads one JSON object per call from stdin, validates, appends one line)
obj = json.loads(sys.stdin.read())
with open('/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/finalcheck/partBC.jsonl','a',encoding='utf8') as f:
    f.write(json.dumps(obj, ensure_ascii=False) + "\n")
print("saved:", list(obj.keys()))
