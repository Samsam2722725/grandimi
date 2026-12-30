"""python montage.py DOSSIER_CLIPS SORTIE.mp4
8 clips de 5 s (1.mp4 … 8.mp4) ou 4 clips de 10 s (1.mp4 … 4.mp4) + chanson + paroles à l'écran."""
import sys, json, subprocess, pathlib, tempfile
R = pathlib.Path(__file__).resolve().parent.parent
d, out = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve()
n = 8 if (d/"8.mp4").exists() else 4
cl = [d/f"{i+1}.mp4" for i in range(n)]; dur = 40//n
for c in cl:
    if not c.exists(): sys.exit(f"Il manque {c.name}")
t = lambda s: f"0:00:{s:05.2f}"
ass = ["[Script Info]", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 0", "[V4+ Styles]",
 "Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV",
 "Style: P,DejaVu Sans,62,&H00FFFFFF,&H00602A10,&H00000000,-1,1,7,0,2,110,150,470", "[Events]", "Format: Layer, Start, End, Style, Text"]
for i, l in enumerate(x for c in json.load(open(R/"source/paroles.json")) for x in c):
    ass.append(f"Dialogue: 0,{t(i*2.5)},{t(min(i*2.5+2.45, 39.9))},P,{l}")
with tempfile.TemporaryDirectory() as tmp:
    (pathlib.Path(tmp)/"p.ass").write_text("\n".join(ass))
    cmd = ["ffmpeg", "-v", "error", "-y"]
    for c in cl: cmd += ["-i", str(c)]
    cmd += ["-i", str(R/"chanson.mp3")]
    f = "".join(f"[{i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,setsar=1,tpad=stop_mode=clone:stop_duration={dur},trim=0:{dur},setpts=PTS-STARTPTS[v{i}];" for i in range(n))
    f += "".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0,ass=p.ass[v]"
    cmd += ["-filter_complex", f, "-map", "[v]", "-map", f"{n}:a", "-t", "40", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True, cwd=tmp)
print("ok", out)
