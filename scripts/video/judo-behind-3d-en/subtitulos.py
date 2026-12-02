#!/usr/bin/env python3
"""Subtítulos de «Behind the screen 3D»: tiempos de cada frase en el video.

Cada clip de voz va en su lugar (OFFSETS). Dentro del clip, las frases se
reparten por sílabas entre el inicio y el fin del habla, y cada corte se
pega a la pausa real más cercana (ffmpeg silencedetect) si está a menos de
0.35 s. Escribe hf/assets/js/subs.js.

    python3 subtitulos.py
"""
import json, re, subprocess
from pathlib import Path

AQUI = Path(__file__).parent
OFFSETS = [0.3, 5.45, 9.65, 15.05, 22.65, 34.85, 38.05, 45.65, 50.85, 56.05, 63.25, 70.05, 81.95]
# Frases de 2 a 5 palabras. *palabra* = resaltada.
FRASES = [
    ["Everyone knows", "*Latinos* work hard,", "and we always go", "for the *best result.*"],
    ["But few people talk", "about the *Latinos*", "who work in *tech.*"],
    ["My name is *Junior.*", "I'm from *Venezuela,*", "and I'm the director", "of *Judo Marketing.*"],
    ["*Why Judo?*", "In judo, the *biggest*", "fighter doesn't win.", "The one who turns", "the opponent's *momentum*", "to their advantage does."],
    ["Judo Marketing was born", "from that philosophy:", "we help *small* and", "*medium businesses*", "compete against *giants,*", "using *technology,*", "*artificial intelligence*", "and *strategy* as leverage."],
    ["We don't try to stop", "the big players *head-on.*"],
    ["We build *strategies*", "so your business has", "*less friction,*", "*more agility,*", "and can *scale*", "its online presence."],
    ["For just *$99,*", "I'll evaluate your business", "and its *online presence.*"],
    ["If you don't have", "anything yet,", "we build it *from scratch,*", "based on what *you need.*"],
    ["We can create a *strategy*", "to position your business", "where it *really belongs,*", "with a *clear plan*", "and an *honest budget.*"],
    ["Just tell me", "what your business *needs,*", "and I'll propose *simple,*", "*practical* solutions", "focused on *growth.*"],
    ["Our services run on", "a *monthly subscription,*", "so we *don't disappear*", "after we deliver the project.", "*Security, maintenance,*", "*updates* and *fixes*", "are *on us.*"],
    ["We want to *grow with you,*", "because your *prosperity*", "is *ours too.*"],
]


def silabas(texto):
    t = texto.lower().replace("$99", "ninety nine dollars").replace("*", "")
    n = 0
    for p in re.findall(r"[a-z']+", t):
        g = re.findall(r"[aeiouy]+", p)
        k = len(g) - (1 if p.endswith("e") and len(g) > 1 and not p.endswith("le") else 0)
        n += max(1, k)
    return n + (0.8 if re.search(r"[,.:?]$", texto.replace("*", "")) else 0)


def pausas(mp3):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp3), "-af", "silencedetect=noise=-38dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
    e = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
    dur = float(re.search(r"Duration: (\d+):(\d+):([0-9.]+)", out).groups()[2])
    return list(zip(s, e)), dur


def main():
    subs = []
    for i, frases in enumerate(FRASES):
        mp3 = AQUI / "hf" / "assets" / "audio" / f"voz-{i + 1:02d}.mp3"
        gaps, dur = pausas(mp3)
        ini = gaps[0][1] if gaps and gaps[0][0] < 0.05 else 0.02
        fin = gaps[-1][0] if gaps and gaps[-1][1] > dur - 0.05 else dur - 0.05
        medios = [(a + b) / 2 for a, b in gaps if a > ini + 0.1 and b < fin - 0.1]
        pesos = [silabas(f) for f in frases]
        total = sum(pesos)
        cortes, acc = [], 0
        for p in pesos[:-1]:
            acc += p
            c = ini + (fin - ini) * acc / total
            cerca = min(medios, key=lambda m: abs(m - c), default=None)
            if cerca is not None and abs(cerca - c) < 0.35:
                c = cerca
            cortes.append(c)
        bordes = [ini] + cortes + [fin]
        for j, f in enumerate(frases):
            subs.append({"t0": round(OFFSETS[i] + bordes[j], 2), "t1": round(OFFSETS[i] + bordes[j + 1], 2), "txt": f, "clip": i + 1})
    js = "// Generado por subtitulos.py: no se edita a mano.\nwindow.SUBS = " + json.dumps(subs, ensure_ascii=False, indent=0) + ";\n"
    (AQUI / "hf" / "assets" / "js" / "subs.js").write_text(js)
    for s in subs:
        print(f"{s['t0']:6.2f} {s['t1']:6.2f}  {s['txt']}")


if __name__ == "__main__":
    main()
