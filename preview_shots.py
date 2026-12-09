import json
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
TIMELINE = json.loads((ROOT / "timeline.json").read_text(encoding="utf-8"))
OUT_DIR = ROOT / "out" / "preview"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def main() -> None:
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", "4173", "--bind", "127.0.0.1"],
        cwd=str(ROOT),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(1.2)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                channel="chrome",
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            page = browser.new_page(
                viewport={"width": 1080, "height": 1920},
                device_scale_factor=1,
            )
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)

            page.goto("http://127.0.0.1:4173/index.html")
            page.wait_for_function("() => window.__SCENE_READY__ === true", timeout=15000)

            t0 = time.perf_counter()
            for idx, shot in enumerate(TIMELINE["shots"]):
                mid_frame = int(shot["startFrame"] + (shot["endFrame"] - shot["startFrame"]) * 0.55)
                if idx == 0:
                    mid_frame = 30  # 1.0s so title pill + Hubble are both visible
                page.evaluate(f"window.__RENDER_FRAME__({mid_frame})")
                raw_path = OUT_DIR / f"shot_{shot['id']:02d}_raw.png"
                page.screenshot(path=str(raw_path), type="png")
            elapsed = time.perf_counter() - t0
            print(f"Captured 14 shot keyframes in {elapsed:.2f}s ({elapsed/14*1000:.0f} ms/frame)")
            if errors:
                print("Console/Page errors:", errors)
            browser.close()
    finally:
        server.terminate()
        server.wait()


if __name__ == "__main__":
    main()
