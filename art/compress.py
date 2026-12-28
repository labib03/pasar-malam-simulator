# Perkecil semua PNG di src/assets menjadi palet 256 warna. Jalankan sesudah render: python art/compress.py
import glob, io, os
from PIL import Image

saved = 0
for path in glob.glob('src/assets/**/*.png', recursive=True):
    image = Image.open(path)
    if image.mode == 'P':
        continue  # sudah dikompres; dua kali hanya menambah noda
    out = io.BytesIO()
    image.convert('RGBA').quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(out, 'PNG', optimize=True)
    if out.tell() < os.path.getsize(path):
        saved += os.path.getsize(path) - out.tell()
        open(path, 'wb').write(out.getvalue())
print('hemat', saved // 2**20, 'MB')
