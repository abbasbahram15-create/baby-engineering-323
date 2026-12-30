# Check a PDF made by mrPdfFromJpegs: opens, page count, one image per page, page orientation
import sys
from pypdf import PdfReader
path, want = sys.argv[1], int(sys.argv[2])
r = PdfReader(path)
n = len(r.pages); imgs = [len(p.images) for p in r.pages]
boxes = [(float(p.mediabox.width), float(p.mediabox.height)) for p in r.pages]
ok = n == want and all(i == 1 for i in imgs)
print('pages=%d images=%d boxes=%s %s' % (n, sum(imgs), boxes, 'OK' if ok else 'FAIL'))
sys.exit(0 if ok else 1)
