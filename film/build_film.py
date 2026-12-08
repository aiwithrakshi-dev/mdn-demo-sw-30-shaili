#!/usr/bin/env python3
"""
Shaili Product Film Builder
Design & developed by mydesignnexus — https://www.mydesignnexus.in/
"""

import json
import math
import os
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path('/home/ubuntu/shaili')
FILM_DIR = ROOT / 'film'
OUT_DIR = ROOT / 'client/public/videos'
SHOT_DIR = FILM_DIR / 'shots'
SLIDE_DIR = FILM_DIR / 'slides'
SHOT_DIR.mkdir(parents=True, exist_ok=True)
SLIDE_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)

W, H = 1920, 1080

# Colors (Editor's Desk palette)
BG = (250, 247, 240)          # #FAF7F0
SURFACE = (255, 253, 248)     # #FFFDF8
INK = (25, 23, 21)            # #191715
INK2 = (87, 82, 74)           # #57524A
PRIMARY = (184, 55, 31)       # #B8371F
ADDED = (31, 111, 92)         # #1F6F5C
LINE = (229, 222, 201)        # #E5DEC9
BADGE_BG = (43, 29, 24)       # #2B1D18

FONT_SERIF_BOLD = '/usr/share/fonts/opentype/urw-base35/C059-Bold.otf'
FONT_SERIF = '/usr/share/fonts/opentype/urw-base35/C059-Roman.otf'
FONT_SANS_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FONT_SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONT_MONO = '/usr/share/fonts/opentype/urw-base35/NimbusMonoPS-Regular.otf'

def load_font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()

CHAPTERS = [
    {
        'number': '01',
        'title': 'Your voice, not the AI’s',
        'kicker': 'BRAND VOICE ENGINE · SHAILI',
        'description': 'Learn your real brand voice so every AI draft sounds authentically like your team.',
        'url': 'http://localhost:3000/',
        'bullets': ['Learns from 50 real samples', 'Human-approved voice profiles', 'English · Kannada · Hindi · Kanglish'],
        'text': 'Welcome to Shaili. Every team uses AI to draft faster, yet every draft ends up sounding like the same generic brochure. Shaili learns how your brand actually writes, so every draft sounds like you.',
        'weight': 1.0,
    },
    {
        'number': '02',
        'title': 'Teach from 50 real samples',
        'kicker': 'AUTOMATIC 20% HOLDOUT CALIBRATION',
        'description': 'Upload captions, emails, or CSV exports; Shaili holds out 20% automatically to test accuracy.',
        'url': 'http://localhost:3000/try',
        'bullets': ['Paste, DOCX, TXT, or CSV import', '20% held out automatically', 'Measured separation vs. generic copy'],
        'text': 'Start by bringing fifty real writing samples: Instagram captions, newsletters, WhatsApp broadcasts, or support replies. Shaili automatically holds out twenty percent of your samples to test its own accuracy before you ever publish a line.',
        'weight': 1.05,
    },
    {
        'number': '03',
        'title': 'Voice profile backed by quotes',
        'kicker': 'READABLE TRAITS · HUMAN APPROVAL',
        'description': 'Every style trait cites verbatim quotes from your real writing with preferred and banned lexicon.',
        'url': 'http://localhost:3000/docs',
        'bullets': ['5–8 traits with verbatim quotes', 'Preferred, banned & signature lexicon', 'Versioned human sign-off'],
        'text': 'From your writing, Shaili builds a human-readable voice profile. Every single style trait is backed by verbatim quotes from your real samples, paired with your preferred words, banned clichés, and channel targets. Nothing goes live until a human approves it.',
        'weight': 1.15,
    },
    {
        'number': '04',
        'title': 'Side-by-side red-pencil rewrite',
        'kicker': 'EDITORIAL DESK · WORD & SENTENCE DIFFS',
        'description': 'Up to three rewrite variants with classic red-pencil diffs and sentence-by-sentence toggles.',
        'url': 'http://localhost:3000/',
        'bullets': ['Up to 3 channel-tuned variants', 'Word-level strike & proof-green inserts', 'Keep or revert sentence by sentence'],
        'text': 'Now paste any AI draft onto the editorial desk. Shaili rewrites it side by side with up to three variants, showing every edit with a classic red-pencil diff. Keep or revert each change sentence by sentence in a single click.',
        'weight': 1.05,
    },
    {
        'number': '05',
        'title': 'Facts are sacred',
        'kicker': 'AUTOMATED FACT & CLAIM VERIFICATION',
        'description': 'Prices, dates, numbers, URLs, handles, and names are verified unchanged on every variant.',
        'url': 'http://localhost:3000/try',
        'bullets': ['Checks ₹ prices, dates, links & @handles', 'Flags invented claims & 12-word copying', 'Blocks acceptance without override reason'],
        'text': 'Best of all, your facts are sacred. Shaili automatically verifies every price, date, number, link, handle, and proper name. If a rewrite alters a single fact or invents a claim, Shaili blocks acceptance until you review it.',
        'weight': 1.0,
    },
    {
        'number': '06',
        'title': 'Deterministic 0–100 voice score',
        'kicker': 'SIX MEASURABLE DIMENSIONS',
        'description': 'Same text always yields the same score across Rhythm, Vocabulary, Tone, Texture, Language, and Closeness.',
        'url': 'http://localhost:3000/try',
        'bullets': ['Rhythm, Vocabulary, Tone, Texture', 'Language & Closeness to real samples', 'Every lost point clearly explained'],
        'text': 'Every draft receives a deterministic voice score from zero to one hundred across six dimensions: rhythm, vocabulary, tone, texture, language, and closeness. Same text, same score, with every lost point clearly explained.',
        'weight': 1.0,
    },
    {
        'number': '07',
        'title': 'Every channel & language',
        'kicker': 'MULTILINGUAL · INTL.SEGMENTER',
        'description': 'Native segmentation across Indian English, Kannada, Hindi, Kanglish, and Hinglish.',
        'url': 'http://localhost:3000/guides',
        'bullets': ['Kaapi Katte · Playful Kanglish', 'Vruksha Solar · Crisp Indian English', 'Chef Lakshmi · Warm Kannada prose'],
        'text': "And Shaili speaks your audience's language natively: Indian English, Kannada, Hindi, Kanglish, and Hinglish, from playful coffee-shop captions to crisp solar engineering updates.",
        'weight': 0.9,
    },
    {
        'number': '08',
        'title': 'API, MCP & Chrome Extension',
        'kicker': 'DESIGN & DEVELOPED BY MYDESIGNNEXUS',
        'description': 'Connect your CMS via /api/v1, AI agents via /mcp, Chrome side panel, or Google Docs add-on.',
        'url': 'http://localhost:3000/extension',
        'bullets': ['REST /api/v1 & stateless /mcp server', 'Chrome Manifest V3 & Google Docs add-on', 'WhatsApp Contact: +91 8861 241984'],
        'text': "Take your brand voice wherever you write with our REST API, stateless MCP server for AI agents, Google Docs add-on, and Chrome side panel. Shaili: your voice, not the AI's. Designed and developed by MyDesignNexus. Questions or custom onboarding? Reach us on WhatsApp at plus nine one, eight eight six one, two four one nine eight four.",
        'weight': 1.4,
    },
]

def capture_screenshot(url: str, out_path: Path):
    if out_path.exists():
        return
    cmd = [
        'chromium',
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--window-size=1440,900',
        '--virtual-time-budget=3500',
        f'--screenshot={out_path}',
        url,
    ]
    subprocess.run(cmd, check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def draw_badge(img: Image.Image):
    """Persistent bottom-right mydesignnexus badge on EVERY frame."""
    draw = ImageDraw.Draw(img)
    bw, bh = 280, 66
    x0, y0 = W - bw - 36, H - bh - 32
    draw.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=12, fill=BADGE_BG)
    f_top = load_font(FONT_SANS_BOLD, 20)
    f_sub = load_font(FONT_SANS, 14)
    draw.text((x0 + 20, y0 + 11), 'mydesignnexus', fill=(255, 255, 255), font=f_top)
    draw.text((x0 + 20, y0 + 38), 'www.mydesignnexus.in', fill=(224, 216, 204), font=f_sub)

def draw_wrapped(draw, text, font, max_w, x, y, fill, line_h):
    words = text.split()
    lines, cur = [], ''
    for w in words:
        test = (cur + ' ' + w).strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_w:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    for idx, ln in enumerate(lines):
        draw.text((x, y + idx * line_h), ln, fill=fill, font=font)
    return y + len(lines) * line_h

def render_slide(ch: dict, shot_path: Path, out_path: Path):
    img = Image.new('RGB', (W, H), BG)
    draw = ImageDraw.Draw(img)

    # Subtle paper border frame
    draw.line([(64, 88), (W - 64, 88)], fill=LINE, width=2)

    f_brand = load_font(FONT_SERIF_BOLD, 28)
    f_mono = load_font(FONT_MONO, 18)
    f_kicker = load_font(FONT_SANS_BOLD, 16)
    f_title = load_font(FONT_SERIF_BOLD, 56)
    f_desc = load_font(FONT_SANS, 24)
    f_bullet = load_font(FONT_SANS, 21)

    # Top editorial masthead
    draw.text((64, 42), 'Shaili', fill=INK, font=f_brand)
    draw.text((168, 50), f'CHAPTER {ch["number"]} / 08', fill=PRIMARY, font=f_mono)
    draw.text((W - 430, 50), 'YOUR VOICE, NOT THE AI’S', fill=INK2, font=f_mono)

    # Left column: Editorial copy
    lx = 64
    draw.rounded_rectangle([lx, 136, lx + 460, 174], radius=6, fill=(246, 232, 227))
    draw.text((lx + 14, 146), ch['kicker'], fill=PRIMARY, font=f_kicker)

    y = draw_wrapped(draw, ch['title'], f_title, 620, lx, 204, INK, 66)
    y = draw_wrapped(draw, ch['description'], f_desc, 600, lx, y + 22, INK2, 34)

    # Bullet pills
    by = y + 40
    for b in ch['bullets']:
        draw.rounded_rectangle([lx, by, lx + 580, by + 56], radius=10, fill=SURFACE, outline=LINE, width=2)
        draw.ellipse([lx + 20, by + 22, lx + 32, by + 34], fill=ADDED)
        draw.text((lx + 46, by + 16), b, fill=INK, font=f_bullet)
        by += 72

    # Special contact callout on final chapter
    if ch['number'] == '08':
        cy = by + 16
        draw.rounded_rectangle([lx, cy, lx + 580, cy + 128], radius=12, fill=BADGE_BG)
        draw.text((lx + 24, cy + 18), 'Design & developed by mydesignnexus', fill=(255, 255, 255), font=load_font(FONT_SANS_BOLD, 22))
        draw.text((lx + 24, cy + 54), 'WhatsApp Contact: +91 8861 241984', fill=(95, 211, 181), font=load_font(FONT_SANS_BOLD, 24))
        draw.text((lx + 24, cy + 92), 'https://www.mydesignnexus.in/', fill=(224, 216, 204), font=load_font(FONT_MONO, 17))

    # Right column: Live browser frame screenshot
    rx, ry, rw, rh = 720, 136, 1136, 760
    # Drop shadow
    shadow = Image.new('RGBA', (rw + 40, rh + 40), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    sdraw.rounded_rectangle([20, 20, rw + 20, rh + 20], radius=16, fill=(25, 23, 21, 36))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    img.paste(shadow, (rx - 20, ry - 12), shadow)

    # Window card
    draw.rounded_rectangle([rx, ry, rx + rw, ry + rh], radius=14, fill=SURFACE, outline=LINE, width=2)
    # Browser bar
    draw.rounded_rectangle([rx, ry, rx + rw, ry + 42], radius=14, fill=(242, 236, 223))
    draw.rectangle([rx, ry + 28, rx + rw, ry + 42], fill=(242, 236, 223))
    for i, col in enumerate([(184, 55, 31), (183, 121, 31), (31, 111, 92)]):
        draw.ellipse([rx + 18 + i * 20, ry + 15, rx + 30 + i * 20, ry + 27], fill=col)
    draw.text((rx + 92, ry + 12), ch['url'].replace('http://localhost:3000', 'https://shaili.app'), fill=INK2, font=load_font(FONT_MONO, 15))

    if shot_path.exists():
        shot = Image.open(shot_path).convert('RGB')
        shot = shot.resize((rw - 4, rh - 44), Image.Resampling.LANCZOS)
        img.paste(shot, (rx + 2, ry + 42))

    # Persistent bottom-right badge
    draw_badge(img)
    img.save(out_path, quality=95)

def probe_duration(path: Path) -> float:
    out = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', str(path)
    ]).decode().strip()
    return float(out)

def fmt_vtt(sec: float) -> str:
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'

def main():
    narration = FILM_DIR / 'narration.wav'
    if not narration.exists():
        raise SystemExit('narration.wav not found yet!')

    total_dur = probe_duration(narration)
    print(f'[film] Narration duration: {total_dur:.2f}s')

    # 1. Capture live screenshots and render editorial 1920x1080 slides
    total_weight = sum(c['weight'] for c in CHAPTERS)
    cur_t = 0.0
    chapter_meta = []

    for ch in CHAPTERS:
        shot = SHOT_DIR / f'shot-{ch["number"]}.png'
        capture_screenshot(ch['url'], shot)
        slide = SLIDE_DIR / f'slide-{ch["number"]}.jpg'
        render_slide(ch, shot, slide)

        dur = round(total_dur * (ch['weight'] / total_weight), 2)
        chapter_meta.append({
            'number': ch['number'],
            'title': ch['title'],
            'description': ch['description'],
            'text': ch['text'],
            'startSec': round(cur_t, 2),
            'durationSec': int(round(dur)),
            'exactDur': dur,
            'slide': str(slide),
        })
        cur_t += dur

    # Save poster from slide 01 + chapter posters
    Image.open(SLIDE_DIR / 'slide-01.jpg').save(OUT_DIR / 'shaili-poster.jpg', quality=92)
    for ch in chapter_meta:
        Image.open(ch['slide']).save(OUT_DIR / f'chapter-{ch["number"]}.jpg', quality=90)

    # 2. Generate soft warm ambient background music bed with ffmpeg and mix with narration
    mixed_audio = FILM_DIR / 'mixed_audio.aac'
    subprocess.run([
        'ffmpeg', '-y',
        '-i', str(narration),
        '-f', 'lavfi', '-i', f'sine=frequency=220:duration={total_dur:.2f},volume=0.015',
        '-f', 'lavfi', '-i', f'sine=frequency=330:duration={total_dur:.2f},volume=0.010',
        '-filter_complex', '[0:a]loudnorm=I=-16:TP=-1.5:LRA=11[v];[1:a][2:a]amix=inputs=2:duration=shortest,afade=t=in:st=0:d=2,afade=t=out:st=' + f'{max(0, total_dur-3):.2f}:d=3[bg];[v][bg]amix=inputs=2:duration=first[out]',
        '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', str(mixed_audio)
    ], check=True)

    # 3. Render each chapter segment (1080p 30fps with subtle Ken Burns zoom)
    concat_lines = []
    for ch in chapter_meta:
        seg = FILM_DIR / f'seg-{ch["number"]}.mp4'
        d = ch['exactDur']
        frames = max(30, int(d * 30))
        subprocess.run([
            'ffmpeg', '-y', '-loop', '1', '-i', ch['slide'],
            '-vf', f"zoompan=z='min(zoom+0.00025,1.04)':d={frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=30,fade=t=in:st=0:d=0.35,fade=t=out:st={max(0.2, d-0.35):.2f}:d=0.35",
            '-t', f'{d:.2f}', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30', str(seg)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        concat_lines.append(f"file '{seg}'")

    concat_txt = FILM_DIR / 'concat.txt'
    concat_txt.write_text('\n'.join(concat_lines) + '\n')

    # 4. Combine video + mixed audio -> 1080p MP4
    mp4_1080 = OUT_DIR / 'shaili-product-film-1080p.mp4'
    subprocess.run([
        'ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', str(concat_txt),
        '-i', str(mixed_audio),
        '-map', '0:v:0', '-map', '1:a:0',
        '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart',
        str(mp4_1080)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # 5. Encode 720p MP4 and WebM
    mp4_720 = OUT_DIR / 'shaili-product-film-720p.mp4'
    subprocess.run([
        'ffmpeg', '-y', '-i', str(mp4_1080),
        '-vf', 'scale=1280:720', '-c:v', 'libx264', '-crf', '24', '-preset', 'fast',
        '-c:a', 'copy', '-movflags', '+faststart', str(mp4_720)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    webm_out = OUT_DIR / 'shaili-product-film.webm'
    subprocess.run([
        'ffmpeg', '-y', '-i', str(mp4_720),
        '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-deadline', 'realtime',
        '-c:a', 'libopus', '-b:a', '96k', str(webm_out)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # 6. Slice individual chapter clips (02..08) with audio
    for ch in chapter_meta:
        if ch['number'] == '01':
            continue
        clip_out = OUT_DIR / f'chapter-{ch["number"]}.mp4'
        subprocess.run([
            'ffmpeg', '-y', '-ss', f'{ch["startSec"]:.2f}', '-t', f'{ch["exactDur"]:.2f}',
            '-i', str(mp4_720), '-c:v', 'libx264', '-crf', '23', '-preset', 'fast',
            '-c:a', 'aac', '-movflags', '+faststart', str(clip_out)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # 7. Write WebVTT captions & chapters
    cap_lines = ['WEBVTT\n']
    chap_lines = ['WEBVTT\n']
    for ch in chapter_meta:
        st = fmt_vtt(ch['startSec'])
        en = fmt_vtt(ch['startSec'] + ch['exactDur'])
        cap_lines.append(f'{st} --> {en}\n{ch["text"]}\n')
        chap_lines.append(f'{st} --> {en}\n{ch["number"]} {ch["title"]}\n')
    (OUT_DIR / 'shaili-captions.vtt').write_text('\n'.join(cap_lines))
    (OUT_DIR / 'shaili-chapters.vtt').write_text('\n'.join(chap_lines))

    # 8. Save metadata JSON for DB sync
    meta = {
        'durationSec': int(round(total_dur)),
        'transcript': '\n\n'.join(c['text'] for c in chapter_meta),
        'chapters': [
            {
                'number': c['number'],
                'title': c['title'],
                'description': c['description'],
                'startSec': int(round(c['startSec'])),
                'durationSec': c['durationSec'],
                'text': c['text'],
            }
            for c in chapter_meta
        ],
    }
    (FILM_DIR / 'film_meta.json').write_text(json.dumps(meta, indent=2))
    print(f'[film] Built 1080p, 720p, WebM, 7 chapter clips, posters, and VTT files cleanly ({total_dur:.1f}s).')

if __name__ == '__main__':
    main()
