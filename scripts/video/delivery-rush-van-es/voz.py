#!/usr/bin/env python3
"""Voz de «Ahora también lo grande» (vanes, guion v8): elige la toma de cada clip, la recorta y la pone en su segundo.

Voz «Junior v2» de ElevenLabs (eleven_v4, español, [confident], stability 0.7),
13 clips, dos tomas (voz/NN-a.mp3 y NN-b.mp3; la voz no va a git). Las tomas
elegidas y sus tiempos por palabra están en voz-palabras-eleven.json.

Por clip: se recorta el silencio hasta 0.02 s antes del primer sonido (fundido
de 5 ms), va a -24 LUFS y un 10 % más rápido (atempo 1.1, el mismo en todos).
Escribe tiempos.json (segundo de cada clip y de cada palabra): lo leen
mezcla.py, subtitulos.py y las escenas.

    python3 voz.py
"""
import json, re, subprocess
from pathlib import Path

AQUI = Path(__file__).parent
A = AQUI / "hf" / "assets" / "audio"
OBJ = -24.0
INICIO = 0.08          # la primera palabra entra aquí
HUECO = 0.13           # silencio entre clips (fin de la última palabra -> primera del siguiente)
HUECO_ESP = {2: 0.62, 3: 0.48, 4: 0.4, 5: 0.35, 6: 0.68, 7: 0.42, 8: 0.62, 9: 0.4, 10: 0.55, 11: 0.45, 12: 1.45, 13: 0.4, 14: 1.6, 15: 1.45}   # la puerta baja y los faros; la puerta sube; el techo; la moto; los ojos tapados; sobra espacio; las vanes se abren por el mapa; la familia rebota; el buzón eructa; la van llega; «TAMBIÉN PARA: ROSA» quieta un segundo; el salto al camión
COLA = 1.45   # el camión arranca y empalma con el primer cuadro
ATEMPO = 1.1
INICIO_SUAVE = {}


def lufs(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def arranque(f):
    """Primer sonido de la toma (a -50 dB): ElevenLabs marca tarde algunas vocales
    iniciales («Así» del clip 05 empezaba 0.15 s antes de su marca)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-af", "silencedetect=noise=-50dB:d=0.04", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_start: (-?[0-9.]+).*?silence_end: ([0-9.]+)", r, re.S)
    return float(m.group(2)) if m and float(m.group(1)) <= 0.01 else 0.0


def main():
    d = json.load(open(AQUI / "voz-palabras-eleven.json"))
    tomas, pal = d["tomas"], d["palabras"]
    offsets, palabras, t = [], [], INICIO
    for k in sorted(tomas, key=int):
        n = int(k)
        src = AQUI / "voz" / f"{k}-{tomas[k]}.mp3"
        w = pal[k]
        ini = max(0.0, min(w[0][1], arranque(src)) - 0.02)
        if n > 1:
            t = fin_anterior + HUECO_ESP.get(n, HUECO)
        # el clip recortado entra de modo que su primer sonido caiga en t
        off = round(t - 0.02, 3)
        offsets.append(off)
        for txt, a, b in w:
            palabras.append({"clip": n, "w": txt, "a": round(off + (a - ini) / ATEMPO, 3), "b": round(off + (b - ini) / ATEMPO, 3)})
        fin_anterior = off + (w[-1][2] - ini) / ATEMPO
        gain = OBJ - lufs(src)
        env = ""
        if n in INICIO_SUAVE:
            g0, hasta, rampa = INICIO_SUAVE[n]
            env = f"volume='if(lt(t,{hasta}),{g0},if(lt(t,{hasta + rampa}),{g0}+(t-{hasta})/{rampa}*{1 - g0},1))':eval=frame,"
        out = A / f"voz-{k}.mp3"
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-af",
                        f"atrim=start={ini},asetpts=PTS-STARTPTS,atempo={ATEMPO},afade=t=in:d=0.005,{env}volume={gain:.2f}dB,alimiter=limit=0.94:level=false",
                        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "160k", str(out)], check=True)
        print(f"voz-{k} toma {tomas[k]} entra {off:6.2f}  fin {fin_anterior:6.2f}  -> {lufs(out):.1f} LUFS")
    dur = round(fin_anterior + COLA, 2)
    json.dump({"duracion": dur, "offsets": offsets, "palabras": palabras}, open(AQUI / "tiempos.json", "w"), ensure_ascii=False, indent=1)
    # Lo mismo para la página: window.VOZ.p[clip] = [[palabra, inicio, fin], ...]
    p = {}
    for w in palabras:
        p.setdefault(w["clip"], []).append([w["w"], w["a"], w["b"]])
    (AQUI / "hf/assets/js/voz-t.js").write_text("// Generado por voz.py: no se edita a mano.\nwindow.VOZ = " + json.dumps({"dur": dur, "p": p}, ensure_ascii=False) + ";\n")
    print("duración", dur)


if __name__ == "__main__":
    main()
