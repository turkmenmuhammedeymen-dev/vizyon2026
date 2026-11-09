from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path("package/Assets")
OUT.mkdir(parents=True, exist_ok=True)

SIZES = {
    "Square44x44Logo.png": 44,
    "Square150x150Logo.png": 150,
    "Square310x310Logo.png": 310,
    "StoreLogo.png": 50,
}

def font(size):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ]
    for candidate in candidates:
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            pass
    return ImageFont.load_default()

for filename, size in SIZES.items():
    image = Image.new("RGBA", (size, size), (7, 16, 31, 255))
    draw = ImageDraw.Draw(image)
    pad = max(2, size // 12)
    draw.rounded_rectangle(
        (pad, pad, size - pad, size - pad),
        radius=max(3, size // 5),
        fill=(12, 35, 61, 255),
        outline=(89, 194, 231, 255),
        width=max(1, size // 45),
    )
    f = font(max(12, int(size * 0.48)))
    text = "A"
    box = draw.textbbox((0, 0), text, font=f)
    x = (size - (box[2] - box[0])) / 2 - box[0]
    y = (size - (box[3] - box[1])) / 2 - box[1] - size * 0.03
    draw.text((x, y), text, font=f, fill=(226, 247, 255, 255))
    image.save(OUT / filename, format="PNG", optimize=True)
