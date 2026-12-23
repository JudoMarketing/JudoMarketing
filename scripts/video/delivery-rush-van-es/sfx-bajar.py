#!/usr/bin/env python3
"""Baja música y efectos de ElevenLabs desde los resultados guardados (JSON) y anota los ids.
    python3 sfx-bajar.py <resultado.json> [...]"""
import json, subprocess, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
AQUI = Path(__file__).parent; SAL = AQUI / "hf/assets/audio/sfx"; SAL.mkdir(parents=True, exist_ok=True)
N = {"Playful instr": "musica", "Box truck": "camion", "Soft cartoon breath": "vela", "Heavy cardboard": "caja", "Fast airy": "vuelo", "Metal roll-up": "persiana", "Gift box": "regalo", "Cartoon motorcycle": "acordeon", "Magic cartoon poof": "puf", "Delivery van": "van", "Single bright coin": "moneda", "Seat belt": "correa", "Cartoon character tumbling": "rueda", "Wooden broom": "escoba", "Van braking": "freno", "Surprise party": "fiesta", "Instant camera": "foto"}
ids, tareas = {}, []
for f in sys.argv[1:]:
    for g in json.load(open(f))["generations"]:
        n = next((v for k, v in N.items() if g["prompt"].startswith(k)), None)
        if g["status"] != "completed" or not n: print("pendiente", n, g["id"], g["status"]); continue
        ids.setdefault(n, []).append(g["id"]); tareas.append((SAL / f"{n}-{len(ids[n])}.mp3", g["content_url"]))
def baja(x):
    if not x[0].exists(): subprocess.run(["curl", "-sSf", "--max-time", "60", "-o", str(x[0]), x[1]], check=True)
with ThreadPoolExecutor(8) as p: list(p.map(baja, tareas))
json.dump({"nota": "Música y efectos del 23 dic 2026 (ElevenLabs, flujo JZUDQIsa1o23cCopMreo). Todos nuevos para este video.", **ids}, open(AQUI / "sfx-elevenlabs.json", "w"), ensure_ascii=False, indent=1)
print(len(tareas), "archivos")
