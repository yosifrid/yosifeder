#!/usr/bin/env python3
"""Create a short promotional video for Metropol District, Ashdod."""

import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

from moviepy import ImageClip, concatenate_videoclips, CompositeVideoClip, vfx

ASSETS = Path("/opt/cursor/artifacts/assets")
OUTPUT = Path("/opt/cursor/artifacts/metropol_video.mp4")
FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSerifHebrew-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/noto/NotoSerifHebrew-Regular.ttf"

W, H = 1080, 1920
FPS = 30


def load_and_fit(path: Path) -> Image.Image:
    img = Image.open(path).convert("RGB")
    src_w, src_h = img.size
    scale = max(W / src_w, H / src_h)
    new_w, new_h = int(src_w * scale), int(src_h * scale)
    img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    left = (new_w - W) // 2
    top = (new_h - H) // 2
    return img.crop((left, top, left + W, top + H))


def draw_text_box(
    draw: ImageDraw.ImageDraw,
    text: str,
    y: int,
    font: ImageFont.FreeTypeFont,
    fill: str = "white",
    box: bool = True,
) -> int:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = (W - tw) // 2
    pad_x, pad_y = 36, 20
    if box:
        draw.rectangle(
            [x - pad_x, y - pad_y, x + tw + pad_x, y + th + pad_y],
            fill=(0, 0, 0, 220),
        )
    draw.text((x, y), text, font=font, fill=fill)
    return y + th + (pad_y * 2 if box else 30)


def make_slide(
    image_path: Path,
    title: str | None = None,
    subtitle: str | None = None,
    footer: str | None = None,
    darken: float = 0.0,
) -> Image.Image:
    base = load_and_fit(image_path)
    if darken > 0:
        overlay = Image.new("RGB", (W, H), (0, 0, 0))
        base = Image.blend(base, overlay, darken)

    overlay_img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay_img)

    title_font = ImageFont.truetype(FONT_BOLD, 72)
    sub_font = ImageFont.truetype(FONT_REG, 42)
    footer_font = ImageFont.truetype(FONT_REG, 34)

    y = H // 2 - 120
    if title:
        y = draw_text_box(draw, title, y, title_font)
    if subtitle:
        y = draw_text_box(draw, subtitle, y + 10, sub_font, box=False)

    if footer:
        fb = draw.textbbox((0, 0), footer, font=footer_font)
        fw, fh = fb[2] - fb[0], fb[3] - fb[1]
        fx = (W - fw) // 2
        fy = H - fh - 80
        draw.rectangle([fx - 24, fy - 14, fx + fw + 24, fy + fh + 14], fill=(0, 0, 0, 180))
        draw.text((fx, fy), footer, font=footer_font, fill="white")

    # Branding bar top
    draw.rectangle([0, 0, W, 90], fill=(0, 0, 0, 160))
    brand_font = ImageFont.truetype(FONT_BOLD, 36)
    draw.text((40, 24), "METROPOL", font=brand_font, fill="white")
    year_font = ImageFont.truetype(FONT_REG, 30)
    draw.text((W - 180, 30), "2026", font=year_font, fill="white")

    composed = Image.alpha_composite(base.convert("RGBA"), overlay_img)
    return composed.convert("RGB")


def zoom_clip(img: Image.Image, duration: float, zoom: float = 1.08) -> ImageClip:
    clip = ImageClip(np.array(img)).with_duration(duration)
    return clip.with_effects([vfx.Resize(lambda t: 1 + (zoom - 1) * (t / duration))])


def build_video() -> Path:
    scenes = [
        {
            "image": ASSETS / "metropol_skyline.png",
            "title": "רובע מטרופול",
            "subtitle": "אשדוד משנה כיוון",
            "footer": None,
            "duration": 5.0,
            "darken": 0.15,
        },
        {
            "image": ASSETS / "metropol_skyline.png",
            "title": "עיר של מגדלים",
            "subtitle": "אדריכלות מודרנית וירוקה",
            "footer": "רובע מטרופול – אשדוד",
            "duration": 4.5,
            "darken": 0.2,
        },
        {
            "image": ASSETS / "metropol_station.png",
            "title": "נגישות מעולה",
            "subtitle": "תחנת רכבת מטרופול במרכז הרובע",
            "footer": "תל אביב • ירושלים • בכל מקום",
            "duration": 4.5,
            "darken": 0.18,
        },
        {
            "image": ASSETS / "metropol_plaza.png",
            "title": "מסחר ותעסוקה",
            "subtitle": "משרדים, חנויות ובתי קפה",
            "footer": "הזדמנות להשקעה בטוחה",
            "duration": 4.5,
            "darken": 0.18,
        },
        {
            "image": ASSETS / "metropol_family.png",
            "title": "איכות חיים",
            "subtitle": "משפחות, פארקים ומרחבים פתוחים",
            "footer": "חיים בעיר החדשה של אשדוד",
            "duration": 4.5,
            "darken": 0.12,
        },
        {
            "image": ASSETS / "metropol_plaza.png",
            "title": "השקה 2026",
            "subtitle": "פרטים בקרוב",
            "footer": "רובע מטרופול | METROPOL",
            "duration": 5.0,
            "darken": 0.25,
        },
    ]

    clips = []
    for scene in scenes:
        slide = make_slide(
            scene["image"],
            title=scene["title"],
            subtitle=scene.get("subtitle"),
            footer=scene.get("footer"),
            darken=scene.get("darken", 0.0),
        )
        clips.append(zoom_clip(slide, scene["duration"]))

    video = concatenate_videoclips(clips, method="compose", padding=-0.8)
    video = video.with_effects([vfx.CrossFadeIn(0.8)])

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    video.write_videofile(
        str(OUTPUT),
        fps=FPS,
        codec="libx264",
        audio=False,
        preset="medium",
        threads=4,
        logger=None,
    )
    return OUTPUT


if __name__ == "__main__":
    out = build_video()
    print(f"Video saved to: {out}")
