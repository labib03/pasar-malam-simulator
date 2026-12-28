# Render sprite 3D ke art/clay/out/<frame>.png. Pakai: python art/clay/render.py [sampel] [kelompok,...] (butuh GPU, playwright, pillow, numpy).
import base64, io, pathlib, sys, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
theme = sys.argv[3] if len(sys.argv) > 3 else ''
THEMES = {'pesisir': 'kota1', 'betawi': 'kota2', 'melayu': 'kota3', 'thai': 'kota4', 'taipei': 'kota5', 'hongkong': 'kota6'}  # tema -> subfolder hasil
out = root / 'art' / 'clay' / 'out' / THEMES.get(theme, '')
out.mkdir(parents=True, exist_ok=True)
samples = int(sys.argv[1]) if len(sys.argv) > 1 else 64
groups = sys.argv[2].split(',') if len(sys.argv) > 2 else ['people', 'builds', 'stalls2', 'stalls3', 'rides', 'facilities', 'kiosks', 'vehicles', 'decor']
TYPES = {'.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html'}

def serve(route):
    f = (root / route.request.url.split('?')[0].split('http://clay.local/')[1]).resolve()
    if root in f.parents and f.is_file() and f.suffix in TYPES:
        route.fulfill(body=f.read_bytes(), content_type=TYPES[f.suffix])
    else:
        route.fulfill(status=404, body='')

decode = lambda url: Image.open(io.BytesIO(base64.b64decode(url.split(',')[1])))

def compose(result, mask):
    S = result['S']
    color = np.asarray(decode(result['png']).convert('RGB'), dtype=np.float32)
    alpha = np.asarray(mask.convert('L'), dtype=np.float32)[..., None] / 255
    bg = color[1, 1]
    # buang warna latar yang menempel di tepi
    rgb = np.clip((color - (1 - alpha) * bg) / np.maximum(alpha, 0.05), 0, 255)
    sheet = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
    for c in result['cells']:
        w, h = c['w'], c['h']
        part = sheet.crop((c['x'] * S, c['y'] * S, (c['x'] + w) * S, (c['y'] + h) * S))
        part = part.convert('RGBa').resize((w * 2, h * 2), Image.LANCZOS).convert('RGBA')
        cell = Image.new('RGBA', (w * 2, h * 2))
        if c['shadow']:  # bayangan kontak lembut di bawah benda
            rx, ry = c['shadow']
            ax, ay = c['ax'] * 2, c['ay'] * 2
            ImageDraw.Draw(cell).ellipse((ax - rx * 2, ay - ry * 2, ax + rx * 2, ay + ry * 2), fill=(70, 45, 110, 55))
            cell = cell.filter(ImageFilter.GaussianBlur(min(10, ry)))
        cell.alpha_composite(part)
        cell.save(out / f"{c['name']}.png", optimize=True)

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog'])
    for group in groups:
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', serve)
        t = time.time()
        page.goto(f'http://clay.local/art/clay/index.html?set={group}&samples={samples}&theme={theme}')
        page.wait_for_function('window.result || window.failed', timeout=2400000, polling=2000)
        if page.evaluate('window.failed'):
            raise SystemExit(f"gagal: {page.evaluate('window.failed')} {errors[:3]}")
        compose(page.evaluate('window.result'), decode(page.evaluate('window.mask')))
        print(group, len(page.evaluate('window.result.cells')), 'frame,', int(time.time() - t), 'dtk', flush=True)
        page.close()
    browser.close()
