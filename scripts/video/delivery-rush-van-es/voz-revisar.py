#!/usr/bin/env python3
"""Revisa las tomas: lo que oye Whisper contra el texto, y el tono (mediana y rango).

    <python con faster-whisper> voz-revisar.py      # todas; guarda voz/NN-x.whisper.json y no repite
"""
import json, re, subprocess, difflib, unicodedata
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
AQUI = Path(__file__).parent
CL = json.load(open(AQUI / "voz-elevenlabs.json"))["clips"]
def norm(s):
    s = unicodedata.normalize("NFD", re.sub(r"\[[a-z ]+\]", " ", s.lower()))
    return re.findall(r"[a-z0-9]+", "".join(c for c in s if unicodedata.category(c) != "Mn"))
MODELO = None
def oir(f):
    global MODELO
    out = f.with_suffix(".whisper.json")
    if not out.exists():
        from faster_whisper import WhisperModel
        if MODELO is None: MODELO = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=1)
        segs, _ = MODELO.transcribe(np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32), language="es", word_timestamps=True)
        out.write_text(json.dumps([{"text": w.word.strip(), "start": round(float(w.start), 3), "end": round(float(w.end), 3)} for x in segs for w in x.words], ensure_ascii=False))
    return " ".join(x["text"] for x in json.loads(out.read_text()))
def tono(f):
    sr = 16000
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    n, fs = 640, []
    tope = np.sqrt(np.mean(x ** 2))
    for i in range(0, len(x) - n * 2, 160):
        y = x[i:i + n * 2]
        if np.sqrt(np.mean(y ** 2)) < tope * 0.4: continue
        y = y - y.mean(); a = np.correlate(y, y, "full")[len(y) - 1:]
        lo, hi = sr // 300, sr // 95
        k = lo + int(np.argmax(a[lo:hi]))
        if a[k] > 0.5 * a[0]: fs.append(sr / k)
    return np.percentile(fs, [10, 50, 90]) if fs else [0, 0, 0]
def una(f):
    t = norm(CL[f.stem[:2]]["texto"]); crudo = oir(f); o = norm(crudo)
    m = [f"«{' '.join(t[a:b])}»→«{' '.join(o[c:d])}»" for op, a, b, c, d in difflib.SequenceMatcher(a=t, b=o, autojunk=False).get_opcodes() if op != "equal"]
    p = tono(f)
    return f"{f.stem} tono {p[1]:.0f} ({p[0]:.0f} a {p[2]:.0f})  {'igual' if not m else ' '.join(m) + ' | ' + crudo[-300:]}"
if __name__ == "__main__":
    with ProcessPoolExecutor(4) as ex:
        for l in ex.map(una, sorted((AQUI / "voz").glob("*.mp3"))): print(l, flush=True)
