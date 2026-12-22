# La voz de Junior en el video: cada frase en su escena, con los tiempos de
# cada palabra que da ElevenLabs (voz/bloque-N-x.palabras.json).
#
# La regla de la casa (22 dic 2026, «la voz pareja»): el dibujo se adapta a la
# voz, no al revés.
#   - La voz no se acelera ni se corta dentro de una frase: un solo ritmo
#     (1.0) en todo el video.
#   - Cada toma se lleva al mismo volumen (lufs_toma) con una sola ganancia.
#   - Entre una frase y la siguiente hay siempre la misma pausa ("pausa",
#     medida de donde deja de sonar una a donde empieza a sonar la otra).
#   - Las escenas se alargan o se acortan para que su frase quepa. Cada corte
#     cae en el golpe de la música ("golpe", múltiplos de 0.6 s) dentro de la
#     pausa, entre el final de la frase anterior y el inicio de la nueva (la
#     palabra no suena sobre la escena anterior). Si no hay golpe ahí, en medio
#     golpe.
#   - La última escena dura lo que dura su voz más "cola_final" (el contacto
#     quieto), redondeado al golpe.
#
# voz.json:
#   {"video": "…mp4", "pausa": 0.45, "golpe": 0.6, "voz_desde": 0.12,
#    "cola_final": 3.4, "lufs_toma": -20,
#    "bloques": [{"toma": "voz/bloque-1-a.mp3",
#                 "frases": [{"escena": "e01", "texto": "Te llegué…"}, …]}, …]}
# Cada frase tiene tantas palabras como su tramo de palabras.json. Una escena
# puede tener varias frases; las frases de una escena van seguidas.
#
# Uso (desde la carpeta del video):
#   python3 calzar-voz.py voz.json            calcula y muestra la tabla
#   python3 calzar-voz.py voz.json --escribir además pone los tiempos de las
#       escenas en storyboard.html, y escribe salida/voz-calzada.wav y
#       salida/tiempos.json (escenas, frases y palabras en segundos del video)
import json, math, os, re, subprocess, sys
import numpy as np

D = os.path.dirname(os.path.abspath(__file__))
SR = 48000
UMBRAL_HUECO = -45   # dBFS: debajo de esto es silencio entre frases
UMBRAL_SONIDO = -55  # dBFS: desde aquí ya suena (para no comerse una consonante)


def ffmpeg():
    r = subprocess.run(["python3", "-c", "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"], capture_output=True, text=True)
    return r.stdout.strip() or "ffmpeg"


FF = ffmpeg()


def leer(archivo):
    raw = subprocess.run([FF, "-v", "error", "-i", archivo, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def envolvente(x, ventana=0.01, paso=0.005):
    v, p = int(ventana * SR), int(paso * SR)
    n = max(1, (len(x) - v) // p + 1)
    rms = np.array([np.sqrt(np.mean(x[i * p:i * p + v] ** 2) + 1e-12) for i in range(n)])
    return 20 * np.log10(rms), paso


def lufs(archivo):
    r = subprocess.run([FF, "-hide_banner", "-nostats", "-i", archivo, "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r)[-1])


def tramos(cfg):
    """Cada frase de cada toma: dónde empieza y termina de sonar dentro de la
    toma, y sus palabras."""
    salida = []
    for b in cfg["bloques"]:
        toma = os.path.join(D, b["toma"])
        palabras = json.load(open(os.path.splitext(toma)[0] + ".palabras.json", encoding="utf-8"))
        n_total = sum(len(f["texto"].split()) for f in b["frases"])
        if n_total != len(palabras):
            sys.exit(f"{b['toma']}: el texto tiene {n_total} palabras y la toma {len(palabras)}")
        x = leer(toma)
        env, paso = envolvente(x)
        largo = len(x) / SR
        ganancia = cfg.get("lufs_toma", -20) - lufs(toma)
        grupos, k = [], 0
        for f in b["frases"]:
            n = len(f["texto"].split())
            grupos.append(palabras[k:k + n]); k += n
        # El corte entre dos frases: el silencio más largo entre la última
        # palabra de una y la primera de la otra.
        cortes = [0.0]
        for g, h in zip(grupos, grupos[1:]):
            a, z = g[-1][1], h[0][1] + 0.05
            i0, i1 = int(a / paso), int(z / paso)
            mejor, ini = (0, None), None
            for i in range(i0, min(i1, len(env))):
                if env[i] < UMBRAL_HUECO:
                    ini = i if ini is None else ini
                    if i - ini > mejor[0]:
                        mejor = (i - ini, (ini + i) / 2)
                else:
                    ini = None
            if mejor[1] is None:
                sys.exit(f"{b['toma']}: no hay silencio antes de «{h[0][0]}»")
            cortes.append(mejor[1] * paso)
        cortes.append(largo)
        for j, (f, g) in enumerate(zip(b["frases"], grupos)):
            a, z = cortes[j], cortes[j + 1]
            ia, iz = int(a / paso), min(int(z / paso), len(env) - 1)
            suena = [i for i in range(ia, iz) if env[i] >= UMBRAL_SONIDO]
            if not suena:
                sys.exit(f"{b['toma']}: la frase «{f['texto']}» no suena")
            on = max(a, suena[0] * paso)
            off = min(z, suena[-1] * paso + 0.01)
            # La primera palabra según ElevenLabs no puede caer antes de lo que suena.
            if g[0][1] + 0.15 < on:
                print(f"  ojo: «{g[0][0]}» marcada en {g[0][1]:.2f} y suena desde {on:.2f} ({b['toma']})")
            salida.append({**f, "toma": b["toma"], "on": round(on, 3), "off": round(off, 3),
                           "desde": round(max(a, on - 0.03), 3), "hasta": round(min(z, off + 0.06), 3),
                           "ganancia": round(ganancia, 2), "palabras": g})
    return salida


def en_rejilla(ventana_a, ventana_z, ideal, golpe):
    for paso in (golpe, golpe / 2):
        k0, k1 = math.ceil(ventana_a / paso - 1e-6), math.floor(ventana_z / paso + 1e-6)
        if k0 <= k1:
            return round(min((k * paso for k in range(k0, k1 + 1)), key=lambda c: abs(c - ideal)), 3)
    return round(max(ventana_a, ideal), 3)


def calcular(cfg):
    frases = tramos(cfg)
    pausa, golpe = cfg.get("pausa", 0.45), cfg.get("golpe", 0.6)
    t = cfg.get("voz_desde", 0.12)
    for f in frases:
        f["t0"] = round(t, 3)
        f["t1"] = round(t + f["off"] - f["on"], 3)
        t = f["t1"] + pausa
    escenas, anterior = [], None
    for f in frases:
        if f["escena"] != anterior:
            if not escenas:
                c = 0.0
            else:
                fin_prev = escenas[-1]["frases"][-1]["t1"]
                # la voz entra con la escena ya puesta: el corte cae antes de la primera palabra
                c = en_rejilla(fin_prev, f["t0"] - 0.02, f["t0"] - 0.15, golpe)
            escenas.append({"id": f["escena"], "t0": c, "frases": []})
            anterior = f["escena"]
        escenas[-1]["frases"].append(f)
    total = math.ceil((frases[-1]["t1"] + cfg.get("cola_final", 3.4)) / golpe - 1e-6) * golpe
    for e, sig in zip(escenas, escenas[1:] + [{"t0": total}]):
        e["dur"] = round(sig["t0"] - e["t0"], 3)
    return frases, escenas, round(total, 3)


def tabla(frases, escenas, total, pausa):
    print(f"{'escena':>6} {'corte':>6} {'dura':>5}  {'voz':>11}  frase")
    for e in escenas:
        for i, f in enumerate(e["frases"]):
            cab = f"{e['id']:>6} {e['t0']:6.2f} {e['dur']:5.2f}" if i == 0 else " " * 19
            print(f"{cab}  {f['t0']:5.2f}–{f['t1']:5.2f}  {f['texto']}")
    huecos = [b["t0"] - a["t1"] for a, b in zip(frases, frases[1:])]
    print(f"\nduración {total:.2f} s · pausas entre frases {min(huecos):.2f} a {max(huecos):.2f} s (pedida {pausa})")
    for e in escenas:
        antes = e["frases"][0]["t0"] - e["t0"]
        if antes < -0.13 or antes > 0.5:
            print(f"  ojo: en {e['id']} la voz entra {antes:+.2f} s del corte")


def escribir(cfg, frases, escenas, total):
    sb = os.path.join(D, "storyboard.html")
    src = open(sb, encoding="utf-8").read()
    for e in escenas:
        a, z = e["t0"], round(e["t0"] + e["dur"], 3)
        src, n = re.subn(r'(\{ id: "%s", f: "f\d+", t: \[)[\d.]+, [\d.]+(\])' % e["id"],
                         lambda m: f"{m.group(1)}{a:g}, {z:g}{m.group(2)}", src)
        if n != 1:
            sys.exit(f"no encontré la escena {e['id']} en storyboard.html")
    open(sb, "w", encoding="utf-8").write(src)
    os.makedirs(os.path.join(D, "salida"), exist_ok=True)
    # La pista de voz: cada frase entera, con un fundido de 5 ms al entrar y 30 ms al salir.
    tomas = sorted({f["toma"] for f in frases})
    entradas = []
    for tm in tomas:
        entradas += ["-i", os.path.join(D, tm)]
    filtros, etiquetas = [], []
    for k, f in enumerate(frases):
        i = tomas.index(f["toma"])
        ms = int(round((f["t0"] - (f["on"] - f["desde"])) * 1000))
        largo = f["hasta"] - f["desde"]
        filtros.append(f"[{i}:a]aresample={SR},aformat=channel_layouts=mono,atrim=start={f['desde']:.3f}:end={f['hasta']:.3f},"
                       f"asetpts=PTS-STARTPTS,afade=t=in:d=0.005,afade=t=out:st={max(0, largo - 0.03):.3f}:d=0.03,"
                       f"volume={f['ganancia']:.2f}dB,adelay={ms}[f{k}]")
        etiquetas.append(f"[f{k}]")
    # Un silencio que empieza en 0 como entrada más del amix (CEREBRO: «todos los efectos sonaban 0.93 s antes»).
    entradas += ["-f", "lavfi", "-t", f"{total + 0.3:.3f}", "-i", f"anullsrc=r={SR}:cl=mono"]
    filtros.append(f"[{len(tomas)}:a]" + "".join(etiquetas) + f"amix=inputs={len(etiquetas) + 1}:normalize=0,"
                   f"apad=whole_dur={total + 0.25:.3f},atrim=end={total + 0.25:.3f}[voz]")
    salida = os.path.join(D, "salida", "voz-calzada.wav")
    subprocess.run([FF, "-y", "-loglevel", "error", *entradas, "-filter_complex", ";".join(filtros),
                    "-map", "[voz]", "-ar", str(SR), salida], check=True)
    tiempos = {"duracion": total,
               "escenas": [{"id": e["id"], "t0": e["t0"], "dur": e["dur"]} for e in escenas],
               "frases": [{"escena": f["escena"], "texto": f["texto"], "t0": f["t0"], "t1": f["t1"], "toma": f["toma"],
                           "palabras": [[w, round(f["t0"] + a - f["on"], 3), round(f["t0"] + min(z, f["off"]) - f["on"], 3)]
                                        for w, a, z in f["palabras"]]} for f in frases]}
    json.dump(tiempos, open(os.path.join(D, "salida", "tiempos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("voz:", salida)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Uso: python3 calzar-voz.py voz.json [--escribir]")
    cfg = json.load(open(sys.argv[1], encoding="utf-8"))
    frases, escenas, total = calcular(cfg)
    tabla(frases, escenas, total, cfg.get("pausa", 0.45))
    if "--escribir" in sys.argv:
        escribir(cfg, frases, escenas, total)
