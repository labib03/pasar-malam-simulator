# Gabung 80 frame pakaian per suasana jadi satu lembar 10 x 8. Pakai: python art/clay/wear-pack.py
import pathlib, sys
from PIL import Image

root = pathlib.Path(__file__).resolve().parents[2]
out = root / 'src' / 'assets' / 'wear'
out.mkdir(exist_ok=True)
for mood in (sys.argv[1:] or ['rain', 'hot', 'fest', 'merdeka', 'pesisir', 'betawi', 'melayu', 'thai', 'taipei', 'hongkong']):
    files = sorted((root / 'art' / 'clay' / 'out').glob(f'wear_{mood}_*.png'))
    assert len(files) == 80, (mood, len(files))
    w, h = Image.open(files[0]).size
    sheet = Image.new('RGBA', (w * 10, h * 8))
    for i, f in enumerate(files):
        sheet.paste(Image.open(f), ((i % 10) * w, (i // 10) * h))
        f.unlink()
    sheet.save(out / f'{mood}.png', optimize=True)
    print(mood, sheet.size)
