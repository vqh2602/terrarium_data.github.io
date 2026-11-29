#!/usr/bin/env python3
"""Re-export the supplied image_gen masters at App Store and banner sizes."""
import json
import shutil
import struct
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CAMPAIGN = json.loads((ROOT / "campaign.json").read_text())

def sips(*args):
    subprocess.run(["sips", *map(str, args)], check=True, capture_output=True, text=True)

for folder, width, height in [("iphone-6.9", 1320, 2868), ("iphone-6.5", 1242, 2688), ("iphone-1206x2622", 1206, 2622), ("iphone-duo-1398x2034", 1398, 2034)]:
    dest = ROOT / folder
    dest.mkdir(exist_ok=True)
    for asset in CAMPAIGN["assets"]:
        master = ROOT / "masters" / (asset["key"] + ".png")
        if not master.exists():
            shutil.copy2(asset["generatedPath"], master)
        target = dest / master.name
        if folder == "iphone-duo-1398x2034":
            source_w, source_h = struct.unpack(">II", master.read_bytes()[16:24])
            scale = min(width / source_w, height / source_h)
            sips("-z", round(source_h * scale), round(source_w * scale),
                 "-s", "format", "png", master, "--out", target)
            sips("--padToHeightWidth", height, width, "--padColor", "FBF4E5", target)
        else:
            sips("-z", height, width, "-s", "format", "png", master, "--out", target)

banner = ROOT / "masters" / "banner-landscape.png"
if not banner.exists():
    shutil.copy2(CAMPAIGN["banner"]["generatedPath"], banner)
dest = ROOT / "banners"
dest.mkdir(exist_ok=True)
for width, height in [(2560, 1440), (1920, 1080)]:
    sips("-z", height, width, "-s", "format", "png", banner,
         "--out", dest / f"terrarium-idle-{width}x{height}.png")
social = dest / "terrarium-idle-1200x630.png"
sips("-z", 675, 1200, "-s", "format", "png", banner, "--out", social)
sips("-c", 630, 1200, social)
print("Exported 28 iPhone PNGs and 3 banner PNGs.")

