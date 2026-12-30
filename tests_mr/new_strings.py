# List the English texts used by the v30 code that the dictionaries don't have yet
import re,sys,json
files=['features22.js','features23.js','features24.js','features25.js','features26.js','features5.js','features9.js','features10.js','features14.js','features3.js']
keys=set(l.split('|')[0] for l in open('dict.txt',encoding='utf8').read().split('\n') if '|' in l)
tr=set(l.split('|')[0] for l in open('dict_tr.txt',encoding='utf8').read().split('\n') if '|' in l)
pat=re.compile(r'''T\(\s*"((?:[^"\\]|\\.)*)"\s*\)''')
pat2=re.compile(r'''T\(\s*'((?:[^'\\]|\\.)*)'\s*\)''')
found={}
for f in files:
    s=open(f,encoding='utf8').read()
    for m in list(pat.finditer(s))+list(pat2.finditer(s)):
        k=m.group(1).encode().decode('unicode_escape') if '\\' in m.group(1) else m.group(1)
        found.setdefault(k,f)
# texts inside ternaries passed to T(...?"a":"b") and arrays of labels
for f in ['features22.js','features23.js','features24.js','features25.js','features26.js']:
    s=open(f,encoding='utf8').read()
    for m in re.finditer(r'T\(([^()]*\?"[^"]+":"[^"]+")\)',s):
        for k in re.findall(r'"([^"]+)"',m.group(1)): found.setdefault(k,f)
    for m in re.finditer(r'\[\s*"(\w+)"\s*,\s*"([^"]+)"\s*\]',s): found.setdefault(m.group(2),f)
    for m in re.finditer(r'(?:Awaiting approval|label:)',s): pass
miss=sorted(k for k in found if k not in keys and not re.fullmatch(r'[\W\d_]*',k))
misstr=sorted(k for k in found if k not in tr and not re.fullmatch(r'[\W\d_]*',k))
print(len(found),'texts;',len(miss),'missing in dict.txt;',len(misstr),'missing in dict_tr.txt')
json.dump({'miss':miss,'misstr':misstr},open('../tests_mr/missing_strings.json','w'),ensure_ascii=False,indent=0)
