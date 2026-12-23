import os
import sys
import shutil
import subprocess
import tempfile
import hashlib
from pathlib import Path
from PIL import Image, ImageStat, ImageFilter
import imageio_ffmpeg
import yt_dlp

ROOT = Path(os.getcwd())
MOI_DIR = ROOT / "database" / "moi"
IMAGES_MOI_DIR = ROOT / "database" / "images" / "moi"
FFMPEG_EXE = imageio_ffmpeg.get_ffmpeg_exe()

# Exact verified on-site YouTube videos for each of the 10 Nghệ An places
PLACES = [
    {
        "folder": "Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh",
        "youtube_id": "z6t6FvXMzBo",  # Bảo tàng Xô Viết Nghệ Tĩnh - địa chỉ đỏ giáo dục truyền thống yêu nước (172s)
        "clip_start": 10,
        "clip_duration": 60,
        "sample_times": [8, 16, 24, 32, 40, 50, 62, 74, 88, 102, 118, 134, 148, 160],
    },
    {
        "folder": "Mộ tổ Phan Đức Môn và nhà thờ họ Phan",
        "youtube_id": "1OTD5SrVsJk",  # HỌ PHAN ĐỨC - ĐỨC THÀNH (Bình Minh, Yên Thành, Nghệ An) KỶ NIỆM 5 NĂM ĐÓN BẰNG DI TÍCH LỊCH SỬ CẤP TỈNH
        "clip_start": 60,
        "clip_duration": 60,
        "sample_times": [25, 45, 70, 95, 130, 175, 220, 280, 340, 420, 500, 600, 720, 860],
    },
    {
        "folder": "Khu vực Giếng Cốc",
        "youtube_id": "7vOkLuXYGCE",  # Về thăm nhà Bác, làng Sen - Uống nước giếng Cốc, ko quên ơn Người (411s)
        "clip_start": 20,
        "clip_duration": 60,
        "sample_times": [15, 35, 55, 78, 105, 135, 165, 195, 225, 255, 285, 315, 345, 375],
    },
    {
        "folder": "Nhà cụ Phó Bảng Nguyễn Sinh Sắc",
        "youtube_id": "-luca9yxHPQ",  # Thăm nhà ông phó bảng Nguyễn Sinh Sắc tại Làng Sen (688s)
        "clip_start": 25,
        "clip_duration": 60,
        "sample_times": [20, 45, 75, 110, 150, 195, 245, 295, 345, 395, 445, 495, 545, 600],
    },
    {
        "folder": "Nhà tưởng niệm Chủ tịch Hồ Chí Minh",
        "youtube_id": "Fe8tjNCspXY",  # Khu di tích kim liên nghệ an.. nhà tưởng niệm chủ tịch HCM (826s)
        "clip_start": 25,
        "clip_duration": 60,
        "sample_times": [20, 50, 85, 125, 170, 220, 275, 330, 390, 450, 510, 575, 640, 710],
    },
    {
        "folder": "Khu vực Quê Nội - Làng Sen",
        "youtube_id": "iELv8dlSebQ",  # Tham quan khu di tích lịch sử Kim Liên - Làng Sen quê nội Bác Hồ (935s)
        "clip_start": 30,
        "clip_duration": 60,
        "sample_times": [25, 60, 100, 145, 195, 250, 310, 375, 440, 510, 585, 660, 740, 820],
    },
    {
        "folder": "Khu vực Ao Sen",
        "youtube_id": "tagXsGmStK4",  # Ao Cá Bác Hồ tại Làng Sen-Kim Liên-Nam Đàn-Nghệ An (84s)
        "clip_start": 5,
        "clip_duration": 60,
        "sample_times": [4, 9, 14, 19, 24, 29, 34, 39, 44, 49, 55, 61, 67, 74],
    },
    {
        "folder": "Hộ Láng Giềng quê ngoại nhà Ông Hoàng Xuân Thục",
        "youtube_id": "V1r-hEjs2NU",  # QUÊ NGOẠI BÁC Ở LÀNG TRÙ - KIM LIÊN NAM ĐÀN NGHỆ AN (1623s)
        "clip_start": 45,
        "clip_duration": 60,
        "sample_times": [40, 90, 150, 220, 300, 390, 490, 600, 720, 850, 980, 1120, 1260, 1400],
    },
    {
        "folder": "Hộ Láng Giềng quê ngoại nhà Ông Hoàng Phan Quỳnh",
        "youtube_id": "I5n_6rTQF8c",  # Quê Ngoại Bác Hồ_ Hoàng Trù, Kim Liên, Nam Đàn, Nghệ An (443s)
        "clip_start": 20,
        "clip_duration": 60,
        "sample_times": [15, 38, 62, 90, 120, 152, 185, 218, 252, 286, 320, 355, 385, 415],
    },
    {
        "folder": "Nhà Ông Hoàng Phan Mỹ (Hộ Láng Giềng quê ngoại)",
        "youtube_id": "iKAqv_BbBXM",  # Hoàng Trù Quê ngoại Bác - Kim Liên Nam Đàn Nghệ An (529s)
        "clip_start": 20,
        "clip_duration": 60,
        "sample_times": [15, 42, 72, 105, 140, 178, 216, 255, 295, 335, 375, 415, 455, 490],
    },
]


def get_stream_urls(youtube_id: str):
    """Resolve direct video/audio stream URLs from YouTube without downloading the whole 1-hour file."""
    url = f"https://www.youtube.com/watch?v={youtube_id}"
    opts = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "format": "best[height<=720][ext=mp4]/best[height<=720]/bestvideo[height<=720]+bestaudio/best",
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=False)
        duration = info.get("duration") or 120
        if info.get("url"):
            return info["url"], None, duration, info.get("http_headers", {})
        req_fmts = info.get("requested_formats") or []
        v_url = req_fmts[0]["url"] if len(req_fmts) >= 1 else None
        a_url = req_fmts[1]["url"] if len(req_fmts) >= 2 else None
        headers = req_fmts[0].get("http_headers", {}) if req_fmts else {}
        return v_url, a_url, duration, headers


def ffmpeg_headers_arg(headers: dict) -> str:
    if not headers:
        return ""
    lines = [f"{k}: {v}" for k, v in headers.items() if k.lower() in ("user-agent", "referer", "accept-language")]
    return "\r\n".join(lines) + "\r\n" if lines else ""


def download_clip_mp4(v_url: str, a_url: str, headers: dict, start: int, duration: int, out_mp4: Path):
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    hdr = ffmpeg_headers_arg(headers)
    cmd = [FFMPEG_EXE, "-y", "-loglevel", "error"]
    if hdr:
        cmd += ["-headers", hdr]
    cmd += ["-ss", str(start), "-t", str(duration), "-i", v_url]
    if a_url:
        if hdr:
            cmd += ["-headers", hdr]
        cmd += ["-ss", str(start), "-t", str(duration), "-i", a_url]
        cmd += ["-map", "0:v:0", "-map", "1:a:0"]
    cmd += [
        "-vf", "scale='min(854,iw)':-2",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "26",
        "-c:a", "aac", "-b:a", "96k",
        "-movflags", "+faststart",
        str(out_mp4),
    ]
    subprocess.run(cmd, check=True, timeout=180)
    return out_mp4.stat().st_size


def extract_frame(v_url: str, headers: dict, timestamp: int, out_jpg: Path) -> bool:
    hdr = ffmpeg_headers_arg(headers)
    cmd = [FFMPEG_EXE, "-y", "-loglevel", "error"]
    if hdr:
        cmd += ["-headers", hdr]
    cmd += [
        "-ss", str(timestamp),
        "-i", v_url,
        "-frames:v", "1",
        "-q:v", "2",
        str(out_jpg),
    ]
    try:
        subprocess.run(cmd, check=True, timeout=45)
        return out_jpg.exists() and out_jpg.stat().st_size > 12000
    except Exception:
        return False


def frame_quality_score(img_path: Path):
    """Return (score, dhash) so we keep sharp, well-lit, distinct photos and skip dark/blurry frames."""
    try:
        with Image.open(img_path) as im:
            rgb = im.convert("RGB")
            w, h = rgb.size
            if w < 320 or h < 200:
                return -1.0, None
            gray = rgb.convert("L")
            mean_luma = ImageStat.Stat(gray).mean[0]
            std_luma = ImageStat.Stat(gray).stddev[0]
            if mean_luma < 30 or mean_luma > 235 or std_luma < 22:
                return -1.0, None
            edges = gray.filter(ImageFilter.FIND_EDGES)
            sharpness = ImageStat.Stat(edges).stddev[0]
            # Perceptual 8x8 dHash
            small = gray.resize((9, 8), Image.Resampling.BILINEAR)
            px = list(small.getdata())
            bits = 0
            for r in range(8):
                for c in range(8):
                    bits = (bits << 1) | (1 if px[r * 9 + c] > px[r * 9 + c + 1] else 0)
            score = sharpness * 2.0 + std_luma
            return score, bits
    except Exception:
        return -1.0, None


def hamming_distance(a: int, b: int) -> int:
    return bin(a ^ b).count("1")


def collect_target_photo_paths(place_dir: Path):
    """Collect all root (diem-den), hien vat, and danh nhan JPG paths in this place folder."""
    targets = []
    # Root diem-den photos
    for f in sorted(place_dir.iterdir()):
        if f.is_file() and f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
            targets.append(f)
    # hien vat & danh nhan photos
    for sub in ("hien vat", "danh nhan"):
        sp = place_dir / sub
        if sp.is_dir():
            for f in sorted(sp.iterdir()):
                if f.is_file() and f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                    targets.append(f)
    return targets


def process_place(spec: dict):
    folder_name = spec["folder"]
    place_dir = MOI_DIR / folder_name
    if not place_dir.is_dir():
        print(f"[SKIP] Missing folder: {folder_name}")
        return

    print(f"\n=== {folder_name} (yt:{spec['youtube_id']}) ===", flush=True)
    v_url, a_url, total_dur, headers = get_stream_urls(spec["youtube_id"])
    if not v_url:
        print(f"  [ERROR] Could not resolve video stream for {spec['youtube_id']}")
        return

    # 1. Replace video (.webm -> real .mp4)
    video_dir = place_dir / "video"
    video_dir.mkdir(parents=True, exist_ok=True)
    existing_videos = [f for f in video_dir.iterdir() if f.is_file()]
    if existing_videos:
        stem = existing_videos[0].stem
        for old_v in existing_videos:
            old_v.unlink()
    else:
        stem = f"video-gioi-thieu"
    out_mp4 = video_dir / f"{stem}.mp4"
    clip_start = min(spec["clip_start"], max(0, int(total_dur) - 35))
    clip_dur = min(spec["clip_duration"], max(20, int(total_dur) - clip_start - 2))
    mp4_bytes = download_clip_mp4(v_url, a_url, headers, clip_start, clip_dur, out_mp4)
    print(f"  [VIDEO] {out_mp4.name} ({mp4_bytes/1024/1024:.2f} MB)", flush=True)

    # 2. Extract authentic on-site frames from the real video
    targets = collect_target_photo_paths(place_dir)
    needed = len(targets)
    candidates = []
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        # Filter sample times within video duration
        times = [t for t in spec["sample_times"] if t < max(10, int(total_dur) - 3)]
        if len(times) < needed + 4:
            step = max(3, int((total_dur - 10) / max(needed + 4, 1)))
            times = [5 + i * step for i in range(needed + 6) if 5 + i * step < total_dur - 2]

        for idx, ts in enumerate(times):
            frame_path = tmp / f"frame_{idx:02d}_{ts}s.jpg"
            if extract_frame(v_url, headers, ts, frame_path):
                score, dhash = frame_quality_score(frame_path)
                if score > 0 and dhash is not None:
                    candidates.append((score, ts, dhash, frame_path))

        # Sort by sharpness/quality and deduplicate visually similar frames
        candidates.sort(key=lambda x: x[0], reverse=True)
        picked = []
        for cand in candidates:
            if all(hamming_distance(cand[2], p[2]) >= 8 for p in picked):
                picked.append(cand)
            if len(picked) >= needed:
                break
        # If still short, relax dedup threshold
        if len(picked) < needed:
            for cand in candidates:
                if cand not in picked:
                    picked.append(cand)
                if len(picked) >= needed:
                    break

        # Sort picked chronologically so photos flow nicely
        picked.sort(key=lambda x: x[1])
        for target_path, (_, ts, _, src_frame) in zip(targets, picked):
            shutil.copy2(src_frame, target_path)
        print(f"  [PHOTOS] Updated {min(len(targets), len(picked))}/{needed} exact on-site photos", flush=True)

    # 3. Verify audio exists
    audio_dir = place_dir / "audio"
    audio_files = list(audio_dir.glob("*")) if audio_dir.is_dir() else []
    print(f"  [AUDIO] {[f.name for f in audio_files]}", flush=True)

    # 4. Sync to database/images/moi/<folder>
    mirror_dir = IMAGES_MOI_DIR / folder_name
    if mirror_dir.exists():
        shutil.rmtree(mirror_dir)
    shutil.copytree(place_dir, mirror_dir)
    print(f"  [SYNC] Mirrored to database/images/moi/{folder_name}", flush=True)


def main():
    only = sys.argv[1:] if len(sys.argv) > 1 else None
    for spec in PLACES:
        if only and not any(k.lower() in spec["folder"].lower() for k in only):
            continue
        try:
            process_place(spec)
        except Exception as exc:
            print(f"  [FAILED] {spec['folder']}: {exc}", flush=True)


if __name__ == "__main__":
    main()
