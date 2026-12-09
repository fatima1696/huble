import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORDS_PATH = ROOT / "audio" / "words.json"
TIMELINE_PATH = ROOT / "timeline.json"
ASS_PATH = ROOT / "packaging" / "overlays.ass"

FPS = 30
AUDIO_DURATION_SEC = 84.168
TOTAL_DURATION_SEC = 84.50
TOTAL_FRAMES = math.ceil(TOTAL_DURATION_SEC * FPS)  # 2535

HIGHLIGHT_KEYWORDS = {
    "HUBBLE", "HUBBLE'S", "BLURRY", "MISTAKE", "HAIR", "1990", "2.4", "METERS",
    "SMOOTHLY", "SHARPEST", "SPACE", "SOFT", "HALO", "WRONG", "MIRROR",
    "PROBLEM", "EDGE", "FLAT", "TWO", "MICROMETERS", "FIFTIETH", "HUMAN",
    "PERFECTLY", "SHAPE", "MEASURING", "TOOL", "ONE", "MILLIMETER",
    "POSITION", "READING", "LIGHT", "SHARP", "POINT", "SPREAD", "BLURRED",
    "IMPOSSIBLE", "CORRECTION", "GLASSES", "OPTICS", "BEND", "OPPOSITE",
    "ERROR", "DECEMBER", "1993", "ASTRONAUTS", "DAYS", "CORRECTIVE",
    "INSTRUMENTS", "SMALL", "CLEAR", "GALAXIES", "DETAIL", "DECADES",
    "FIXED", "ORBIT",
}

SHOT_DEFS = [
    {"id": 1, "sceneId": "hubble_orbit", "startSec": 0.00, "endSec": 5.33, "label": "Hook & 1990 Launch"},
    {"id": 2, "sceneId": "mirror_polish", "startSec": 5.33, "endSec": 11.67, "label": "2.4m Mirror Polishing"},
    {"id": 3, "sceneId": "expectation_cosmos", "startSec": 11.67, "endSec": 15.20, "label": "Sharpest Expectations"},
    {"id": 4, "sceneId": "blurry_halo", "startSec": 15.20, "endSec": 20.00, "label": "Blurry Star Halos"},
    {"id": 5, "sceneId": "mirror_cutaway_scan", "startSec": 20.00, "endSec": 23.83, "label": "Diagnostic Scan"},
    {"id": 6, "sceneId": "micrometer_profile", "startSec": 23.83, "endSec": 30.23, "label": "2 Micrometer Edge Error"},
    {"id": 7, "sceneId": "wrong_shape_contour", "startSec": 30.23, "endSec": 33.43, "label": "Perfectly Wrong Shape"},
    {"id": 8, "sceneId": "null_corrector", "startSec": 33.43, "endSec": 40.13, "label": "1mm Null Corrector Flaw"},
    {"id": 9, "sceneId": "wrong_reading_beam", "startSec": 40.13, "endSec": 43.60, "label": "Wrong Metrology Reading"},
    {"id": 10, "sceneId": "aberration_rays", "startSec": 43.60, "endSec": 49.47, "label": "Spherical Aberration Rays"},
    {"id": 11, "sceneId": "cant_replace_orbit", "startSec": 49.47, "endSec": 54.67, "label": "Cannot Replace In Orbit"},
    {"id": 12, "sceneId": "glasses_costar", "startSec": 54.67, "endSec": 61.17, "label": "COSTAR Glasses Optics"},
    {"id": 13, "sceneId": "eva_servicing", "startSec": 61.17, "endSec": 71.55, "label": "Dec 1993 Astronaut Repair"},
    {"id": 14, "sceneId": "sharp_payoff", "startSec": 71.55, "endSec": 84.50, "label": "Sharp Galaxies & Legacy"},
]

CALLOUTS = [
    {"startSec": 4.15, "endSec": 5.35, "text": "1990", "style": "StatYellow"},
    {"startSec": 6.45, "endSec": 8.15, "text": "2.4 METERS", "style": "StatYellow"},
    {"startSec": 26.00, "endSec": 27.45, "text": "2 μm", "style": "StatOrange"},
    {"startSec": 28.00, "endSec": 30.15, "text": "1/50 HAIR", "style": "StatOrange"},
    {"startSec": 38.50, "endSec": 40.10, "text": "1 MM ERROR", "style": "StatOrange"},
    {"startSec": 56.60, "endSec": 57.80, "text": "COSTAR", "style": "StatYellow"},
    {"startSec": 61.45, "endSec": 63.05, "text": "DEC 1993", "style": "StatYellow"},
    {"startSec": 78.80, "endSec": 80.20, "text": "30+ YEARS", "style": "StatYellow"},
    {"startSec": 81.00, "endSec": 83.60, "text": "1 MM → FIXED", "style": "StatYellow"},
]

SFX_EVENTS = [
    {"atSec": 5.30, "file": "sfx/whoosh.wav", "gainDb": -13, "trigger": "Cut to 2.4m mirror"},
    {"atSec": 17.35, "file": "sfx/thud.wav", "gainDb": -11, "trigger": "Blurry halo reveal"},
    {"atSec": 23.80, "file": "sfx/whoosh.wav", "gainDb": -13, "trigger": "Micrometer profile cutaway"},
    {"atSec": 38.55, "file": "sfx/thud.wav", "gainDb": -10, "trigger": "1mm spacer offset reveal"},
    {"atSec": 43.58, "file": "sfx/whoosh.wav", "gainDb": -13, "trigger": "Aberration ray diagram"},
    {"atSec": 59.40, "file": "sfx/snap.wav", "gainDb": -11, "trigger": "COSTAR sharp focus snap"},
    {"atSec": 61.15, "file": "sfx/whoosh.wav", "gainDb": -12, "trigger": "Dec 1993 servicing mission"},
    {"atSec": 71.55, "file": "sfx/snap.wav", "gainDb": -10, "trigger": "Sharp images return"},
]


def chunk_subtitles(words: list[dict]) -> list[dict]:
    cues = []
    buf = []
    for i, w in enumerate(words):
        buf.append(w)
        text_len = sum(len(x["text"]) for x in buf) + len(buf) - 1
        next_gap = (words[i + 1]["startSec"] - w["endSec"]) if i + 1 < len(words) else 1.0
        # Split on sentence pause (>0.22s), >= 3 words, or character length >= 16
        if next_gap > 0.22 or len(buf) >= 3 or text_len >= 16:
            cues.append({
                "startSec": buf[0]["startSec"],
                "endSec": min(buf[-1]["endSec"] + 0.08, words[i + 1]["startSec"] if i + 1 < len(words) else buf[-1]["endSec"] + 0.25),
                "words": [x["text"] for x in buf],
            })
            buf = []
    if buf:
        cues.append({
            "startSec": buf[0]["startSec"],
            "endSec": buf[-1]["endSec"] + 0.25,
            "words": [x["text"] for x in buf],
        })
    return cues


def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def style_subtitle_line(word_list: list[str]) -> str:
    parts = []
    highlighted = 0
    for raw in word_list:
        up = raw.upper()
        clean = up.strip(".,!?;:'\"")
        if clean in HIGHLIGHT_KEYWORDS and highlighted < 2:
            parts.append(r"{\c&H0015CCFA&}" + up + r"{\c&H00FFFFFF&}")
            highlighted += 1
        else:
            parts.append(up)
    # Break into 2 lines if > 13 chars and >= 2 words
    joined_plain = " ".join(w.upper() for w in word_list)
    if len(joined_plain) > 13 and len(parts) >= 2:
        mid = len(parts) // 2
        return " ".join(parts[:mid]) + r"\N" + " ".join(parts[mid:])
    return " ".join(parts)


def write_ass(cues: list[dict]) -> None:
    ASS_PATH.parent.mkdir(parents=True, exist_ok=True)
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: SubMain,Arial Black,62,&H00FFFFFF,&H0000FFFF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,6,3,5,70,70,0,1
Style: TitlePill,Arial Black,40,&H00000000,&H00000000,&H0015CCFA,&H0015CCFA,-1,0,0,0,100,100,1,0,3,20,0,8,50,50,145,1
Style: StatOrange,Arial Black,124,&H001673F9,&H001673F9,&H000A1428,&H80000000,-1,0,0,0,100,100,1,0,1,10,4,8,50,50,235,1
Style: StatYellow,Arial Black,124,&H0015CCFA,&H0015CCFA,&H000A1428,&H80000000,-1,0,0,0,100,100,1,0,1,10,4,8,50,50,235,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    # Top Title Pill (Shot 1 opening)
    lines.append(
        r"Dialogue: 2,0:00:00.00,0:00:02.80,TitlePill,,0,0,0,,{\fad(0,180)}WHY HUBBLE WAS BLURRY"
    )
    # Oversized Callouts
    for c in CALLOUTS:
        dur_ms = int((c["endSec"] - c["startSec"]) * 1000)
        fade_out_start = max(120, dur_ms - 180)
        anim = (
            rf"{{\move(540,300,540,235,0,150)"
            rf"\t(0,150,\fscx108\fscy108)\t(150,260,\fscx100\fscy100)"
            rf"\t({fade_out_start},{dur_ms},\alpha&HFF&)}}"
        )
        lines.append(
            f"Dialogue: 1,{fmt_ass_time(c['startSec'])},{fmt_ass_time(c['endSec'])},{c['style']},,0,0,0,,{anim}{c['text']}"
        )
    # Middle kinetic subtitles
    for cue in cues:
        styled = style_subtitle_line(cue["words"])
        lines.append(
            f"Dialogue: 0,{fmt_ass_time(cue['startSec'])},{fmt_ass_time(cue['endSec'])},SubMain,,0,0,0,,{styled}"
        )

    ASS_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    words = json.loads(WORDS_PATH.read_text(encoding="utf-8"))
    shots = []
    for s in SHOT_DEFS:
        sf = round(s["startSec"] * FPS)
        ef = round(s["endSec"] * FPS)
        shots.append({**s, "startFrame": sf, "endFrame": ef})
    shots[-1]["endFrame"] = TOTAL_FRAMES

    cues = chunk_subtitles(words)
    write_ass(cues)

    timeline = {
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "totalFrames": TOTAL_FRAMES,
        "durationSec": TOTAL_DURATION_SEC,
        "shots": shots,
        "subtitles": cues,
        "callouts": CALLOUTS,
        "sfx": SFX_EVENTS,
    }
    TIMELINE_PATH.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
    print(f"Wrote timeline.json ({len(shots)} shots, {len(cues)} subtitle cues, {TOTAL_FRAMES} frames)")
    print(f"Wrote {ASS_PATH}")


if __name__ == "__main__":
    main()
