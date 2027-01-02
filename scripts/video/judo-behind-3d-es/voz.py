#!/usr/bin/env python3
"""Arma los 13 clips de voz en español (Junior v2, eleven_v4, 2 ene 2027).

Una toma por frase, con la misma indicación [calm] en todas. Las tomas están en
hf/assets/audio/voz-inf/NNx.mp3 (no van a git) y sus tiempos por palabra, los que
da ElevenLabs, en hf/assets/audio/tomas-palabras.json.

Por cada clip: la toma más pareja de las dos (tono y volumen medidos), sin el
silencio del principio ni del final, y las pausas de adentro de más de 0.2 s
(0.28 s después de un punto) acortadas dentro del silencio. Nunca se acelera.
Cada clip queda a -24 LUFS. Escribe voz-01.mp3 ... voz-13.mp3 y voz-palabras.json
(tiempos ya corregidos, con [inicio, fin] reales del sonido).

El clip 8 usa «reviso»: «evalúo» se oía «evaluó» en las dos tomas (Whisper).
"""
import json, re, subprocess
from pathlib import Path
import numpy as np

A = Path(__file__).parent / "hf" / "assets" / "audio"
TOMA = {1: "a", 2: "a", 3: "b", 4: "a", 5: "a", 6: "b", 7: "b", 8: "c", 9: "b", 10: "b", 11: "a", 12: "b", 13: "a"}
SR = 44100


def pcm(f):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).copy()


def lufs(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(f), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def main():
    tomas, todo = json.loads((A / "tomas-palabras.json").read_text()), {}
    for n, c in TOMA.items():
        src = A / "voz-inf" / f"{n:02d}{c}.mp3"
        x = pcm(src)
        ws = [w for w in tomas[f"{n:02d}{c}"] if not w[0].startswith("[")]
        # Nivel por ventanas de 10 ms, contra el tope del clip.
        h = SR // 100
        r = np.sqrt((x[: len(x) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-7
        db = 20 * np.log10(r / np.percentile(r, 95))
        son = np.where(db > -38)[0]
        ini, fin = max(0, son[0] * 0.01 - 0.03), min(len(x) / SR, son[-1] * 0.01 + 0.08)
        quitar = []
        k = son[0]
        while k < son[-1]:
            if db[k] > -38:
                k += 1; continue
            j = k
            while db[j] <= -38:
                j += 1
            a, b = k * 0.01, j * 0.01
            antes = [w for w in ws if w[1] < (a + b) / 2][-1]
            tope = 0.28 if antes[0][-1] in ".?" else 0.2
            if b - a > tope + 0.02:
                s = (b - a - tope) / 2
                m = (a + b) / 2
                quitar.append((m - s, m + s, antes[0]))
            k = j
        partes, pos = [], ini
        for a, b, _ in quitar + [(fin, None, None)]:
            y = x[int(pos * SR): int(a * SR)].copy()
            f = int(0.005 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
            partes.append(y); pos = b
        y = np.concatenate(partes)

        def nuevo(t):
            return max(0.0, t - ini - sum(min(max(t - a, 0), b - a) for a, b, _ in quitar))
        out = A / f"voz-{n:02d}.mp3"
        g = -24.0 - lufs(src)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"volume={g:.2f}dB,alimiter=limit=0.94:level=false", "-c:a", "libmp3lame", "-b:a", "160k", str(out)], input=y.astype(np.float32).tobytes(), check=True)
        d = len(y) / SR
        todo[f"{n:02d}"] = {"dur": round(d, 3), "fin": round(d - 0.08, 3), "palabras": [[w.replace("Yudo", "Judo").replace("yudo", "judo"), round(nuevo(a), 3), round(min(nuevo(b), d - 0.06), 3)] for w, a, b in ws]}
        print(f"{n:02d}{c} {d:5.2f} s {lufs(out):.1f} LUFS  acortadas: " + ", ".join(f"{w} -{b - a:.2f}" for a, b, w in quitar))
    (A / "voz-palabras.json").write_text(json.dumps(todo, ensure_ascii=False, indent=0) + "\n")


if __name__ == "__main__":
    main()
