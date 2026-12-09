# App-ikonet til hjemmeskærmen (iPhone "Add to Home Screen", Android og fanen i browseren).
# Det bygges af spillets egen pixel art: Aric (public/assets/heroes/hero-aric.png) på den mørke bund (#121026) med et blødt skær bag sig.
# Figuren skaleres 5 gange op uden udjævning på et lærred på 1024 px, og de små størrelser regnes ned derfra.
# Kør: python tools/make-icon.py   (kræver Pillow). Filerne lægges i public/, som Vite kopierer til dist/.
import math, os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE, SCALE = 1024, 5
BG = (0x12, 0x10, 0x26)
GLOW = (0x5a, 0x4c, 0xb8)   # violet skær, som tågerne på Atlas
MINT = (0x4f, 0xe0, 0xa8)   # heltens farve

def background() -> Image.Image:
    im = Image.new('RGB', (SIZE, SIZE), BG)
    px = im.load()
    cx, cy, r = SIZE / 2, SIZE * 0.5, SIZE * 0.62
    for y in range(SIZE):
        for x in range(SIZE):
            d = math.hypot(x - cx, y - cy) / r
            t = max(0.0, 1 - d) ** 2 * 0.55
            px[x, y] = tuple(round(BG[i] + (GLOW[i] - BG[i]) * t) for i in range(3))
    return im

def build() -> Image.Image:
    im = background().convert('RGBA')
    hero = Image.open(os.path.join(ROOT, 'public', 'assets', 'heroes', 'hero-aric.png')).convert('RGBA')
    hero = hero.crop(hero.getbbox())
    hero = hero.resize((hero.width * SCALE, hero.height * SCALE), Image.NEAREST)
    x, y = (SIZE - hero.width) // 2, (SIZE - hero.height) // 2 - 8
    # Et mint skær lige bag figuren og en blød skygge under fødderne.
    halo = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse((SIZE * 0.2, SIZE * 0.2, SIZE * 0.8, SIZE * 0.8), fill=MINT + (46,))
    im = Image.alpha_composite(im, halo.filter(ImageFilter.GaussianBlur(90)))
    shade = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(shade).ellipse((x + hero.width * 0.14, y + hero.height - 50, x + hero.width * 0.86, y + hero.height + 24), fill=(8, 6, 20, 150))
    im = Image.alpha_composite(im, shade.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(hero, (x, y))
    return im.convert('RGB')

if __name__ == '__main__':
    master = build()
    out = os.path.join(ROOT, 'public')
    for name, size in (('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180), ('favicon.png', 64)):
        master.resize((size, size), Image.LANCZOS).save(os.path.join(out, name), optimize=True)
        print(name, size)
