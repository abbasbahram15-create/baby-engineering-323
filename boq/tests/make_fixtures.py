# Two small baseline JPEG photos for the PDF tests (needs Pillow)
import os
from PIL import Image, ImageDraw
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures')
os.makedirs(d, exist_ok=True)
for name, size, col in [('a.jpg', (40, 20), (11, 92, 173)), ('b.jpg', (20, 40), (232, 89, 12))]:
    im = Image.new('RGB', size, col); ImageDraw.Draw(im).rectangle([2, 2, 8, 8], fill=(255, 255, 255))
    im.save(os.path.join(d, name), 'JPEG', quality=85, progressive=False)
print('fixtures ok')
