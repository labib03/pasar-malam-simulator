# Gabung frame pelaku jadi satu lembar. Pakai setelah: python art/clay/render.py 64 cast,penjual
import pathlib
from PIL import Image

root = pathlib.Path(__file__).resolve().parents[2]
for name, columns in (('cast', 10), ('penjual', 5)):
    files = sorted((root / 'art' / 'clay' / 'out').glob(f'{name}_*.png'))
    if not files:
        continue
    assert len(files) % columns == 0, (name, len(files))
    w, h = Image.open(files[0]).size
    sheet = Image.new('RGBA', (w * columns, h * (len(files) // columns)))
    for i, f in enumerate(files):
        sheet.paste(Image.open(f), ((i % columns) * w, (i // columns) * h))
        f.unlink()
    sheet.save(root / 'src' / 'assets' / f'{name}.png', optimize=True)
    print(name, sheet.size)
