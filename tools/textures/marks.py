"""Road lettering, stretched the way Japanese road markings are. White on black, used as coverage."""
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; im = Image.new('L', (1024, 1024))
def put(chars, x, w, H):
    h = H//len(chars)
    for i, c in enumerate(chars):
        f = ImageFont.truetype(F, 400, index=0); t = Image.new('L', (520, 560)); d = ImageDraw.Draw(t); b = d.textbbox((0, 0), c, font=f); d.text((10-b[0], 10-b[1]), c, font=f, fill=255); t = t.crop((10, 10, 10+b[2]-b[0], 10+b[3]-b[1])).resize((w-24, h-26), Image.LANCZOS); im.paste(t, (x+12, i*h+13))
put('止まれ', 0, 480, 1024)
for i, c in enumerate('30'):
    f = ImageFont.truetype(F, 400, index=0); t = Image.new('L', (520, 560)); d = ImageDraw.Draw(t); b = d.textbbox((0, 0), c, font=f); d.text((10-b[0], 10-b[1]), c, font=f, fill=255); im.paste(t.crop((10, 10, 10+b[2]-b[0], 10+b[3]-b[1])).resize((228, 980), Image.LANCZOS), (520+i*250, 22))
im.convert('RGB').save('public/assets/tex/marks.webp', quality=90)
