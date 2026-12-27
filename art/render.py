# sheet.svg -> sheet.png skala 2, latar transparan, lewat Chrome (pip install playwright).
import pathlib, re
from playwright.sync_api import sync_playwright

art = pathlib.Path(__file__).resolve().parent
svg = (art / 'sheet.svg').read_text(encoding='utf8')
w, h = map(int, re.search(r'width="(\d+)" height="(\d+)"', svg).groups())
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    page = browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
    page.set_content('<style>body{margin:0}svg{display:block}</style>' + svg)
    page.screenshot(path=str(art / 'sheet.png'), omit_background=True, full_page=True)
    browser.close()
print(w * 2, h * 2)
