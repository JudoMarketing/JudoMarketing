#!/usr/bin/env python3
"""Baja las tomas de ElevenLabs y sus tiempos por palabra desde el registro de la sesión.

    python3 bajar-voz.py <registro.jsonl>

Los audios van a voz/ (fuera de git). Los tiempos quedan en voz-palabras-todas.json.
"""
import json, sys, subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
AQUI = Path(__file__).parent
CLIPS = {k: v["sesiones"] for k, v in json.load(open(AQUI / "voz-elevenlabs.json"))["clips"].items()}
media = {}
def busca(o):
    if isinstance(o, dict):
        if o.get("kind") == "audio" and o.get("words") and "/content_generation/" in o.get("url", ""):
            media[o["url"].split("/content_generation/")[1].split("/")[0]] = o
        for v in o.values(): busca(v)
    elif isinstance(o, list):
        for v in o: busca(v)
    elif isinstance(o, str) and '"words"' in o and o.lstrip().startswith("{"):
        try: busca(json.loads(o))
        except ValueError: pass
for l in open(sys.argv[1]):
    if "content_generation" in l:
        try: busca(json.loads(l))
        except ValueError: pass
todas, tareas = {}, []
for k, ss in CLIPS.items():
    for letra, s in zip("ab", ss):
        m = media.get(s)
        if not m: print("falta", k, letra); continue
        todas[f"{k}-{letra}"] = [[w["text"], w["start"], w["end"]] for w in m["words"] if w["type"] == "word" and not w["text"].startswith("[")]
        tareas.append((AQUI / "voz" / f"{k}-{letra}.mp3", m["url"]))
def baja(x):
    f, u = x
    if not f.exists(): subprocess.run(["curl", "-sSf", "--max-time", "40", "-o", str(f), u], check=True)
with ThreadPoolExecutor(8) as p: list(p.map(baja, tareas))
json.dump(todas, open(AQUI / "voz-palabras-todas.json", "w"), ensure_ascii=False, indent=0)
print(len(tareas), "tomas")
