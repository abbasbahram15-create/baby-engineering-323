#!/usr/bin/env python3
# The file that goes online: the frame of the live page + the protected page + the end.   python3 release323/make.py PROTECTED.pub.html OUT.html
# With the protected file of 3.2.2 it must give exactly the file that is online now (that is the test of this script).
import sys, hashlib, re
S='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
src,out=sys.argv[1:3]; pre=open(S+'/release322/index.html','rb').read()[:531]; body=open(src,'rb').read(); end=b'\n</body></html>'
assert pre.lower().startswith(b'<!doctype html>') and pre.rstrip().endswith(b'<body>'), pre[-60:]
assert body.startswith(b'<title>'), body[:60]
full=pre+body+end; open(out,'wb').write(full)
bad=[w for w in (b'sourceMappingURL',b'@gmail.com',b'service_role',b'sb_secret',b'BEGIN PRIVATE KEY') if w in full]
assert not bad, bad
print(out, len(full), hashlib.sha256(full).hexdigest())
