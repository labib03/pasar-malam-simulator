# Gabung frame pelaku adegan jadi satu lembar 10 kolom. Pakai setelah: python art/clay/render.py 64 cast
import pathlib
from PIL import Image

root = pathlib.Path(__file__).resolve().parents[2]
files = sorted((root / 'art' / 'clay' / 'out').glob('cast_*.png'))
assert files and len(files) % 10 == 0, len(files)
w, h = Image.open(files[0]).size
sheet = Image.new('RGBA', (w * 10, h * (len(files) // 10)))
for i, f in enumerate(files):
    sheet.paste(Image.open(f), ((i % 10) * w, (i // 10) * h))
    f.unlink()
sheet.save(root / 'src' / 'assets' / 'cast.png', optimize=True)
print(sheet.size)
