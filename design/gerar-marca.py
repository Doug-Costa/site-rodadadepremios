"""Gera os arquivos de marca de um site a partir de UMA logo com fundo transparente.

Uso:
    python design/gerar-marca.py <logo.png> <pasta-saida> [--versao v1] [--cor1 #1462ea] [--cor2 #08166b] [--arte caminho.webp]

Gera em <pasta-saida> (nomes com versão, para não reaproveitar cache antigo):
    icon-192-<v>.png, icon-512-<v>.png     ícones do PWA (purpose "any")
    maskable-512-<v>.png                   ícone do PWA (purpose "maskable", logo com margem segura)
    apple-touch-<v>.png                    180x180, sem transparência (iOS)
    favicon-<v>.ico                        16/32/48
    og-<v>.png                             1200x630 (prévia de link no WhatsApp/Facebook)

Depois, aponte `brand` no tema (lib/theme.ts) para esses arquivos.
Trocar a logo = rodar de novo com --versao nova e atualizar o tema.
"""
import argparse
import os

from PIL import Image, ImageDraw, ImageFilter


def hex_rgb(value: str):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def gradient(size, top, bottom):
    w, h = size
    base = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        base.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return base.resize((w, h)).convert("RGBA")


def glow(size, center, radius, color, alpha):
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx, cy = center
    d.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=color + (alpha,))
    return layer.filter(ImageFilter.GaussianBlur(radius / 2))


def fit(img, box_w, box_h):
    img = img.copy()
    img.thumbnail((box_w, box_h), Image.LANCZOS)
    return img


def paste_center(canvas, img, cy=None):
    x = (canvas.width - img.width) // 2
    y = (canvas.height - img.height) // 2 if cy is None else int(cy - img.height / 2)
    canvas.alpha_composite(img, (x, y))


def rounded_mask(size, radius):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return m


def icon(logo, side, c1, c2, logo_ratio, rounded=True):
    bg = gradient((side, side), c1, c2)
    bg.alpha_composite(glow((side, side), (side // 2, int(side * 0.42)), int(side * 0.38), (120, 220, 255), 110))
    paste_center(bg, fit(logo, int(side * logo_ratio), int(side * logo_ratio)))
    if rounded:
        out = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        out.paste(bg, (0, 0), rounded_mask((side, side), int(side * 0.22)))
        return out
    return bg


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("logo")
    ap.add_argument("out")
    ap.add_argument("--versao", default="v1")
    ap.add_argument("--cor1", default="#1462ea")
    ap.add_argument("--cor2", default="#08166b")
    ap.add_argument("--arte", default=None, help="imagem decorativa opcional para o lado direito do OG")
    a = ap.parse_args()

    os.makedirs(a.out, exist_ok=True)
    logo = Image.open(a.logo).convert("RGBA")
    logo = logo.crop(logo.getbbox())
    c1, c2, v = hex_rgb(a.cor1), hex_rgb(a.cor2), a.versao

    icon(logo, 192, c1, c2, 0.86).save(os.path.join(a.out, f"icon-192-{v}.png"))
    icon(logo, 512, c1, c2, 0.86).save(os.path.join(a.out, f"icon-512-{v}.png"))
    icon(logo, 512, c1, c2, 0.62, rounded=False).save(os.path.join(a.out, f"maskable-512-{v}.png"))
    icon(logo, 180, c1, c2, 0.84, rounded=False).convert("RGB").save(os.path.join(a.out, f"apple-touch-{v}.png"))
    fav = icon(logo, 256, c1, c2, 0.92)
    fav.save(os.path.join(a.out, f"favicon-{v}.ico"), sizes=[(16, 16), (32, 32), (48, 48)])

    og = gradient((1200, 630), c1, c2)
    og.alpha_composite(glow((1200, 630), (600, 230), 330, (120, 220, 255), 120))
    if a.arte and os.path.exists(a.arte):
        art = fit(Image.open(a.arte).convert("RGBA"), 520, 520)
        og.alpha_composite(art, (1200 - art.width - 30, 630 - art.height - 20))
        paste_center_left = fit(logo, 640, 420)
        og.alpha_composite(paste_center_left, (70, (630 - paste_center_left.height) // 2))
    else:
        paste_center(og, fit(logo, 860, 460))
    og.convert("RGB").save(os.path.join(a.out, f"og-{v}.png"), optimize=True)

    for name in sorted(os.listdir(a.out)):
        if name.endswith(f"-{v}.png") or name.endswith(f"-{v}.ico"):
            print(f"{name:28s} {os.path.getsize(os.path.join(a.out, name)) // 1024} KB")


if __name__ == "__main__":
    main()
