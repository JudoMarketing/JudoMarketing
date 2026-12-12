#!/usr/bin/env python3
"""Voz de «VanVenture MIA 3D»: elige la toma de cada escena, la pone en su segundo y arma los subtítulos.

Voz «Junior English» de ElevenLabs (eleven_v4, [friendly, clear, brisk pace]),
un clip por escena, dos tomas (hf/assets/audio/voz-tomas/NN-a.mp3 y NN-b.mp3;
la voz no va a git). Pedido de Junior del 10 dic: «no lo hagas tan lento»,
así que cada clip entra 0.12 s después del corte de su escena.

Por cada clip: se recorta el silencio del principio, se lleva a -24 LUFS y se
escribe hf/assets/audio/voz-NN.mp3. Nunca se acelera.
Después transcribe cada clip con Whisper (HyperFrames) para tener cada
palabra en su segundo y escribe tiempos.json y hf/assets/js/subs.js.

    python3 voz.py            # tomas, tiempos y subtítulos
    python3 voz.py --sin-transcribir   # reusa voz-palabras.json
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
OBJ = -24.0
ENTRA = 0.12
# Donde el clip anterior termina justo en el corte, este entra un poco después.
ENTRA_ESP = {3: 0.22, 10: -0.05}  # 10: entra 0.05 s antes del corte de 34.4

# (escena, segundo del corte, toma, [(texto del subtítulo, palabra con la que empieza)])
CLIPS = [
    ("gancho", 0.0, "c", [("Don't split your Miami group", None), ("into *three different rideshares.*", "into")]),  # c: 11 dic, «rideshares» para anuncios pagados
    ("vanentera", 3.5, "b", [("Rent one *private van* instead.", None), ("*The whole van.*", "the"), ("No strangers.", "no")]),
    ("grupo", 7.5, "b", [("Up to *ten people.*", None), ("A *local driver.*", "a"), ("*Seven hours.*", "seven")]),
    ("dia", 11.5, "b", [("By day: *Wynwood,*", None), ("*three beaches,*", "three"), ("or the *Upper Keys.*", "or")]),
    ("noche", 15.5, "a", [("By night: *rooftops,*", None), ("*Wynwood bars,*", 3), ("or *South Pointe* beach.", "or")]),
    ("ruta", 19.5, "a", [("Or build *your own route.*", None)]),
    ("precio", 21.5, "a", [("It's *$890* for the whole van.", None), ("With ten of you,", "with"), ("that's *$89 each.*", "thats"), ("Nights are *$99.*", "nights")]),
    ("abordo", 27.9, "a", [("*Snacks and soft drinks*", None), ("on board.", "on"), ("Your driver *waits outside*", "your"), ("every stop.", "every")]),
    ("nadie", 32.4, "a", [("Nobody drives.", None), ("*Nobody parks.*", 2)]),
    ("salida", 34.9, "a", [("*Full refund*", None), ("up to 48 hours before.", "up"), ("Pick your date: *link in bio.*", "pick")]),
]
PALABRAS = A / "voz-palabras.json"


def lufs(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def arranque(f):
    """Primer sonido de la toma (a -45 dB)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "silencedetect=n=-45dB:d=0.05", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_end: ([0-9.]+)", r)
    s0 = re.search(r"silence_start: ([0-9.]+)", r)
    if s0 and float(s0.group(1)) < 0.01 and m:
        return float(m.group(1))
    return 0.0


def limpia(p):
    return re.sub(r"[^a-z0-9]", "", p.lower())


def main():
    palabras = json.loads(PALABRAS.read_text()) if PALABRAS.exists() else {}
    tiempos = {"offsets": [], "palabras": []}
    subs = []
    for i, (esc, corte, toma, partes) in enumerate(CLIPS, 1):
        n = f"{i:02d}"
        src = A / "voz-tomas" / f"{n}-{toma}.mp3"
        ini = max(0.0, arranque(src) - 0.02)
        g = OBJ - lufs(src)
        out = A / f"voz-{n}.mp3"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{ini:.3f}", "-i", str(src), "-af", f"afade=t=in:d=0.005,volume={g:.2f}dB", "-c:a", "libmp3lame", "-q:a", "2", str(out)], check=True)
        if "--sin-transcribir" not in sys.argv or n not in palabras:
            with tempfile.TemporaryDirectory() as tmp:
                subprocess.run(["npx", "--yes", "hyperframes@0.10.7", "transcribe", str(out), "-d", tmp, "-m", "small.en", "-e", "whisper", "--json"], capture_output=True, check=True)
                w = json.loads((Path(tmp) / "transcript.json").read_text())
                w = w.get("words", w) if isinstance(w, dict) else w
                palabras[n] = [[x.get("text", x.get("word", "")).strip(), round(x.get("start", 0), 3), round(x.get("end", 0), 3)] for x in w]
        off = corte + ENTRA_ESP.get(i, ENTRA)
        ws = palabras[n]
        print(n, esc, f"entra {off:.2f}", "fin", f"{off + ws[-1][2]:.2f}", " ".join(p[0] for p in ws))
        tiempos["offsets"].append(off)
        for p in ws:
            tiempos["palabras"].append([n, p[0], round(off + p[1], 3), round(off + p[2], 3)])
        # Cada parte empieza en su palabra (buscada en orden).
        cortes, k = [], 0
        for j, (txt, desde) in enumerate(partes):
            if desde is None:
                cortes.append(ws[0][1])
                continue
            if isinstance(desde, int):  # Whisper no siempre escribe bien la palabra: va por posición
                k = desde
                cortes.append(ws[k][1])
                k += 1
                continue
            while k < len(ws) and limpia(ws[k][0]) != desde:
                k += 1
            if k >= len(ws):
                raise SystemExit(f"clip {n}: no encontré «{desde}» en {[p[0] for p in ws]}")
            cortes.append(ws[k][1])
            k += 1
        fin = ws[-1][2] + 0.25
        # El último subtítulo del clip no pasa al plano siguiente (auditor v5: «into three Ubers.» seguía tras el corte de 3.0).
        if i < len(CLIPS):
            fin = min(fin, CLIPS[i][1] - off)
        for j, (txt, _) in enumerate(partes):
            t1 = cortes[j + 1] if j + 1 < len(partes) else fin
            subs.append({"t0": round(off + cortes[j], 3), "t1": round(off + t1, 3), "txt": txt, "clip": i})
    # Si el subtítulo siguiente entra antes de que este se vaya, el cambio es
    # directo (sin dos subtítulos a la vez).
    for a, b in zip(subs, subs[1:]):
        if b["t0"] < a["t1"] + 0.2:
            a["t1"] = b["t0"]
    PALABRAS.write_text(json.dumps(palabras, ensure_ascii=False, indent=0) + "\n")
    (AQUI / "tiempos.json").write_text(json.dumps(tiempos, ensure_ascii=False, indent=0) + "\n")
    (AQUI / "hf" / "assets" / "js" / "subs.js").write_text(
        "// Generado por voz.py: no se edita a mano. *palabra* = resaltado.\nwindow.SUBS = " + json.dumps(subs, ensure_ascii=False, indent=0) + ";\n"
    )


if __name__ == "__main__":
    main()
