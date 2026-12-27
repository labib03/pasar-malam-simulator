# sheet-N.svg -> src/assets/sheet-N.png skala 2, latar transparan, lewat Chrome (pip install playwright pillow).
import json, pathlib, re
from PIL import Image
from playwright.sync_api import sync_playwright

art = pathlib.Path(__file__).resolve().parent
out = art.parent / 'src' / 'assets'
out.mkdir(parents=True, exist_ok=True)
# Sprite 3D (art/clay/out, lihat art/clay/render.py) menimpa gambar vektor dengan nama yang sama.
frames = json.loads((art / 'frames.json').read_text())
for old in out.glob('sheet-*.png'):
    old.unlink()
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for file in sorted(art.glob('sheet-*.svg')):
        svg = file.read_text(encoding='utf8')
        w, h = map(int, re.search(r'width="(\d+)" height="(\d+)"', svg).groups())
        page = browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
        page.set_content('<style>body{margin:0}svg{display:block}</style>' + svg)
        png = out / (file.stem + '.png')
        page.screenshot(path=str(png), omit_background=True, full_page=True)
        page.close()
        sheet = Image.open(png).convert('RGBA')
        for name, (x, y, fw, fh, _, _, n) in frames.items():
            clay = art / 'clay' / 'out' / f'{name}.png'
            if file.stem == f'sheet-{n}' and clay.exists():
                sprite = Image.open(clay)
                if sprite.size != (fw * 2, fh * 2):
                    raise SystemExit(f'{name}: ukuran sprite 3D tidak cocok, jalankan art/clay/render.py lagi')
                sheet.paste(sprite, (x * 2, y * 2))
        sheet.save(png, optimize=True)
        print(png.name, w * 2, h * 2)
    browser.close()
