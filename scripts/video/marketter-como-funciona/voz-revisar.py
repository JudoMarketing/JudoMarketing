#!/usr/bin/env python3
"""Revisa las tomas de voz de ElevenLabs: Whisper (español) dice qué se oye,
se compara con el texto de cada escena y se mide el habla real.

    python3 voz-revisar.py            # todas las tomas de hf/assets/audio/tomas
    python3 voz-revisar.py 07-a 07-b  # solo esas

Escribe tomas/NN-x.whisper.json y un resumen por toma: duración, palabras
que no coinciden y silencios largos.
"""
import json, re, subprocess, sys, tempfile, difflib, unicodedata
from pathlib import Path

AQUI = Path(__file__).parent
TOMAS = AQUI / "hf" / "assets" / "audio" / "tomas"
GUION = json.loads((AQUI / "voz-escenas.json").read_text())


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-z0-9]+", s)


def whisper(mp3):
    out = mp3.with_suffix(".whisper.json")
    if not out.exists():
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["npx", "--yes", "hyperframes@0.10.7", "transcribe", str(mp3), "-d", d, "-m", "small", "-l", "es", "-e", "whisper", "--json"],
                           capture_output=True, check=True, cwd=AQUI / "hf")
            out.write_text((Path(d) / "transcript.json").read_text())
    return json.loads(out.read_text())


def main():
    nombres = sys.argv[1:] or sorted(p.stem for p in TOMAS.glob("*.mp3"))
    for n in nombres:
        mp3 = TOMAS / f"{n}.mp3"
        esc = GUION[n.split("-")[0]]
        w = whisper(mp3)
        palabras = w if isinstance(w, list) else w.get("words", w.get("segments", []))
        oido = norm(" ".join(x.get("text", x.get("word", "")) for x in palabras))
        texto = norm(re.sub(r"\[[a-z ]+\]", " ", esc["tts"]))
        sm = difflib.SequenceMatcher(a=texto, b=oido, autojunk=False)
        malas = [(" ".join(texto[a1:a2]), " ".join(oido[b1:b2])) for op, a1, a2, b1, b2 in sm.get_opcodes() if op != "equal"]
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)], capture_output=True, text=True).stdout)
        sil = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp3), "-af", "silencedetect=n=-38dB:d=0.45", "-f", "null", "-"], capture_output=True, text=True).stderr
        largos = [round(float(x), 2) for x in re.findall(r"silence_duration: ([0-9.]+)", sil)]
        print(f"{n}  {dur:5.2f} s  parecido {sm.ratio():.2f}  silencios>0.45 s {largos}")
        for a, b in malas:
            print(f"     texto «{a}»  oído «{b}»")


if __name__ == "__main__":
    main()
