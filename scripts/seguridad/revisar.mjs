#!/usr/bin/env node
// Revisión de seguridad de la casa (CEREBRO, sección 9: «Los 23 ataques»).
//
// Corre sin dependencias, con Node 18 o más nuevo. Cada sitio lleva una copia
// en scripts/seguridad/revisar.mjs y estas dos líneas en package.json:
//   "prebuild":  "node scripts/seguridad/revisar.mjs"
//   "postbuild": "node scripts/seguridad/revisar.mjs --bundle"
// Si encuentra un error, el build falla y Vercel no publica. Nadie se lo
// salta, tampoco Junior: las excepciones van en seguridad.json con su motivo.
//
// Modos:
//   (sin nada)   revisa el código del repo
//   --bundle     revisa lo que se publica (.next/static, páginas armadas, out/)
//   --ci         además exige los ganchos de package.json y la copia de la casa
//   --historia   busca claves en todo el historial de git
//   --json       salida en JSON
//
// Nunca imprime un secreto: solo el archivo, la línea y qué tipo de clave es.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = process.cwd();
const ARGS = new Set(process.argv.slice(2));
const MODO_BUNDLE = ARGS.has("--bundle");
const MODO_CI = ARGS.has("--ci");
const MODO_HISTORIA = ARGS.has("--historia");
const COMO_JSON = ARGS.has("--json");
const YO = fileURLToPath(import.meta.url);

const hallazgos = [];
const err = (ataque, regla, donde, que, arreglo) => hallazgos.push({ nivel: "error", ataque, regla, donde, que, arreglo });
const aviso = (ataque, regla, donde, que, arreglo) => hallazgos.push({ nivel: "aviso", ataque, regla, donde, que, arreglo });

// ---------- configuración del repo (excepciones con motivo) ----------
let CONFIG = { permitidos: [], guardias: [], limitadores: [] };
const rutaConfig = path.join(RAIZ, "seguridad.json");
if (fs.existsSync(rutaConfig)) {
  try { CONFIG = { ...CONFIG, ...JSON.parse(fs.readFileSync(rutaConfig, "utf8")) }; }
  catch { err(12, "config", "seguridad.json", "seguridad.json no es JSON válido.", "Arréglalo: un error aquí apagaría las excepciones sin avisar."); }
  for (const p of CONFIG.permitidos || []) {
    if (!p.regla || !p.ruta || !p.motivo || String(p.motivo).trim().length < 10) {
      err(8, "config", "seguridad.json", `Excepción sin regla, ruta o motivo: ${JSON.stringify(p)}`, "Cada excepción lleva regla, ruta y un motivo de verdad.");
    }
  }
}
const permitido = (regla, archivo) => (CONFIG.permitidos || []).some((p) => p.regla === regla && p.motivo && (p.ruta === archivo || (p.ruta.endsWith("*") && archivo.startsWith(p.ruta.slice(0, -1)))));

// ---------- archivos ----------
const IGNORAR_DIRS = new Set(["node_modules", ".next", ".git", ".vercel", "out", "dist", "build", "coverage", ".turbo", ".expo", "ios", "android"]);
const BINARIOS = /\.(png|jpe?g|gif|webp|avif|ico|svgz|mp4|mov|webm|mp3|wav|ogg|woff2?|ttf|otf|eot|pdf|zip|gz|tgz|br|wasm|psd|ai|heic|glb|gltf|bin|lockb)$/i;
const LOCKS = /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb)$/;

function listarArchivos() {
  try {
    const salida = execFileSync("git", ["ls-files", "-z"], { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return { enGit: true, archivos: salida.split("\0").filter(Boolean) };
  } catch {
    const out = [];
    const caminar = (dir) => {
      for (const d of fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })) {
        const rel = dir ? `${dir}/${d.name}` : d.name;
        if (d.isDirectory()) { if (!IGNORAR_DIRS.has(d.name)) caminar(rel); }
        else if (d.isFile()) {
          // Fuera de git (en Vercel no hay .git) los .env locales no son del repo.
          if (/^\.env/.test(d.name) && d.name !== ".env.example") continue;
          out.push(rel);
        }
      }
    };
    caminar("");
    return { enGit: false, archivos: out };
  }
}
const { enGit, archivos: ARCHIVOS } = listarArchivos();
const leer = (rel) => { try { return fs.readFileSync(path.join(RAIZ, rel), "utf8"); } catch { return ""; } };
const esTexto = (rel) => !BINARIOS.test(rel) && !LOCKS.test(rel);
const lineaDe = (texto, indice) => texto.slice(0, indice).split("\n").length;
const esCodigo = (rel) => /\.(m?[jt]sx?|cjs)$/.test(rel) && !/(^|\/)(scripts\/seguridad\/revisar\.mjs)$/.test(rel);
const CODIGO = ARCHIVOS.filter(esCodigo).filter((f) => !/\.(test|spec)\.[jt]sx?$/.test(f) && !/(^|\/)(__tests__|e2e|tests?)\//.test(f));

// ---------- 1 · API key expuesta (y 10 · fuga de datos) ----------
const CLAVES = [
  ["clave secreta de Stripe", /\b[sr]k_(live|test)_[0-9a-zA-Z]{20,}/g],
  ["secreto de webhook de Stripe", /\bwhsec_[0-9a-zA-Z]{20,}/g],
  ["clave de Resend", /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/g],
  ["clave de Anthropic", /\bsk-ant-[A-Za-z0-9_-]{20,}/g],
  ["clave de OpenAI", /\bsk-(proj-)?[A-Za-z0-9_-]{32,}/g],
  ["token de GitHub", /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{50,}/g],
  ["llave de AWS", /\bAKIA[0-9A-Z]{16}\b/g],
  ["token de Slack", /\bxox[baprs]-[A-Za-z0-9-]{10,}/g],
  ["clave de SendGrid", /\bSG\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{30,}/g],
  ["clave secreta de Supabase", /\bsb_secret_[A-Za-z0-9_-]{20,}/g],
  ["llave privada", /-----BEGIN (RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY-----/g],
  ["cuenta de servicio de Google", /"private_key_id"\s*:\s*"[0-9a-f]{20,}"/g],
  ["base de datos con contraseña", /\bpostgres(?:ql)?:\/\/[^:\s'"`/]+:(?!password|contrase|\*|x{3}|\[|<|\$\{)[^@\s'"`]{6,}@/gi],
];
const JWT = /\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g;
function rolDeJwt(payload) {
  try { return JSON.parse(Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")).role || ""; }
  catch { return ""; }
}
function buscarClaves(texto, donde, ataque = 1) {
  for (const [nombre, re] of CLAVES) {
    re.lastIndex = 0; let m;
    while ((m = re.exec(texto))) {
      err(ataque, "clave-expuesta", `${donde}:${lineaDe(texto, m.index)}`, `Hay una ${nombre} escrita aquí (no se muestra).`,
        "Bórrala del archivo, cámbiala en el proveedor (el historial de git no se borra) y guárdala solo en Vercel como variable Sensitive.");
    }
  }
  JWT.lastIndex = 0; let j;
  while ((j = JWT.exec(texto))) {
    if (rolDeJwt(j[1]) === "service_role") {
      err(ataque, "clave-expuesta", `${donde}:${lineaDe(texto, j.index)}`, "Hay una llave service_role de Supabase escrita aquí (no se muestra).",
        "Esa llave salta RLS y abre toda la base. Cámbiala en Supabase y úsala solo en el servidor, desde Vercel.");
    }
  }
}

function revisarClavesYArchivos() {
  for (const f of ARCHIVOS) {
    const base = path.basename(f);
    if (enGit && /^\.env/.test(base) && !/\.(example|sample|template)$/.test(base)) {
      err(1, "env-en-repo", f, "Un archivo .env está dentro del repo.", "Sácalo con git rm --cached, agrégalo a .gitignore y cambia cada clave que tenía.");
    }
    if (/^public\//.test(f) && /\.(sql|env|pem|key|p12|pfx|bak|dump|db|sqlite3?|csv|xlsx?|zip|tar|gz|7z|log)$/i.test(f)) {
      if (!permitido("archivo-publico", f)) err(4, "archivo-publico", f, "Un archivo de datos o de llaves está en public/: cualquiera lo descarga.", "Sácalo de public/. Si un cliente lo necesita, va a un bucket privado con enlace firmado.");
    }
    if (/\.(php[0-9]?|phtml|phar)$/i.test(f)) err(23, "php", f, "Archivo PHP en el proyecto.", "La casa no usa PHP (CEREBRO, sección 9).");
    if (!esTexto(f) || f.endsWith("scripts/seguridad/revisar.mjs")) continue;
    const t = leer(f);
    if (t.length > 2_000_000) continue;
    buscarClaves(t, f);
    // NEXT_PUBLIC_ viaja al navegador
    const re = /\bNEXT_PUBLIC_[A-Z0-9_]*(SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|PASSWD|WEBHOOK|ADMIN)[A-Z0-9_]*/g; let m;
    while ((m = re.exec(t))) {
      if (!permitido("next-public", f)) err(1, "next-public", `${f}:${lineaDe(t, m.index)}`, `${m[0]}: todo lo que empieza con NEXT_PUBLIC_ queda a la vista en el navegador.`, "Quítale el NEXT_PUBLIC_ y léela solo en el servidor.");
    }
  }
  const gi = leer(".gitignore");
  if (enGit && !/^\s*\.env/m.test(gi)) err(1, "gitignore", ".gitignore", "El .gitignore no excluye los .env.", "Agrega una línea .env* (y !.env.example si hace falta).");
}

// ---------- configuración de Next ----------
function revisarNextConfig() {
  const conf = ARCHIVOS.find((f) => /^next\.config\.(m?[jt]s|cjs)$/.test(f));
  const pkg = leerPkg();
  const esNext = !!(pkg && ((pkg.dependencies || {}).next || (pkg.devDependencies || {}).next));
  if (!esNext) return;
  const t = conf ? leer(conf) : "";
  const vercelJson = leer("vercel.json");
  const proxy = ARCHIVOS.filter((f) => /(^|\/)(src\/)?(proxy|middleware)\.[jt]s$/.test(f)).map(leer).join("\n");
  if (/ignoreBuildErrors\s*:\s*true/.test(t)) err(12, "ignore-build-errors", conf, "typescript.ignoreBuildErrors está en true: se publica con errores de tipos.", "Quítalo y arregla los errores.");
  if (/ignoreDuringBuilds\s*:\s*true/.test(t)) aviso(12, "ignore-lint", conf, "eslint.ignoreDuringBuilds está en true.", "Que el lint corra en el build.");
  if (/productionBrowserSourceMaps\s*:\s*true/.test(t)) err(10, "source-maps", conf, "productionBrowserSourceMaps publica el código fuente completo.", "Quítalo.");
  if (/hostname:\s*["'`]\*{1,2}["'`]/.test(t)) err(6, "optimizador-abierto", conf, "remotePatterns con hostname comodín: cualquiera usa el optimizador de imágenes (y Vercel lo cobra).", "Pon solo los dominios que usa <Image>.");
  const cabeceras = t + vercelJson + proxy;
  if (!/X-Content-Type-Options/i.test(cabeceras)) err(3, "cabeceras", conf || "next.config", "Falta la cabecera X-Content-Type-Options: nosniff.", "Agrega las cabeceras de la sección 9 en headers() de next.config.");
  if (!/X-Frame-Options|frame-ancestors/i.test(cabeceras)) err(17, "clickjacking", conf || "next.config", "Falta protección contra clickjacking (X-Frame-Options o frame-ancestors).", "Agrega X-Frame-Options: SAMEORIGIN y frame-ancestors 'self'.");
  if (!/Strict-Transport-Security/i.test(cabeceras)) aviso(16, "hsts", conf || "next.config", "Sin Strict-Transport-Security propio (Vercel pone uno básico).", "Agrega Strict-Transport-Security: max-age=63072000; includeSubDomains; preload.");
  if (!/poweredByHeader\s*:\s*false/.test(t)) aviso(10, "powered-by", conf || "next.config", "La cabecera X-Powered-By dice qué framework usa el sitio.", "poweredByHeader: false en next.config.");
}

// ---------- rutas: admin, cron, webhooks, formularios, IA, pagos ----------
const GUARDIA = new RegExp(`\\b(${["autorizado", "requireAdmin", "requireAuth", "requireUser", "requireSession", "getServerSession", "getSession", "getUser", "isAdmin", "esAdmin", "verifyAdmin", "checkAdmin", "currentUser", "verificarSesion", "verificarAdmin", "sesionAdmin", "validarAdmin", "auth", ...(CONFIG.guardias || [])].join("|")})\\s*\\(`);
const RESPONDE_401 = /status\s*:\s*40[13]\b|\b(401|403)\s*\)/;
const LIMITE = new RegExp(`\\b(${["rateLimit", "rateLimited", "ratelimit", "Ratelimit", "limiter", "limitar", "limitePorIp", "pasoElLimite", "checkLimit", "tooManyRequests", ...(CONFIG.limitadores || [])].join("|")})\\b|status\\s*:\\s*429`);
const CAPTCHA = /turnstile|recaptcha|hcaptcha|captcha/i;
const TRAMPA = /honeypot|trampa|["'`](hp|_gotcha|o_web|website|url_web|fax_number)["'`]/i;
const ESCRIBE = /\.(insert|upsert|update|delete)\(|emails\.send\(|sendMail\(|resend\.|nodemailer|\.messages\.create\(|twilio/i;
const IA = /@anthropic-ai\/sdk|from ["']openai["']|from ["']ai["']|@ai-sdk\//;
const FIRMA = /constructEvent(Async)?\(|verifySignature|verifyWebhook|svix|new Webhook\(|createHmac\(|timingSafeEqual|webhooks\.unwrap|\.verify\(/;

function protegido(f, t) {
  if (GUARDIA.test(t) || RESPONDE_401.test(t)) return true;
  // una página se protege también en su layout
  let dir = path.dirname(f);
  while (dir && dir !== "." && /\/(admin|panel|dashboard)(\/|$)/.test(dir + "/")) {
    const lay = ARCHIVOS.find((x) => new RegExp(`^${dir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/layout\\.[jt]sx?$`).test(x));
    if (lay && (GUARDIA.test(leer(lay)) || /redirect\(/.test(leer(lay)))) return true;
    dir = path.dirname(dir);
  }
  return false;
}

function revisarRutas() {
  const proxy = ARCHIVOS.filter((f) => /(^|\/)(src\/)?(proxy|middleware)\.[jt]s$/.test(f)).map(leer).join("\n");
  const proxyCuidaAdmin = /["'`]\/admin/.test(proxy) && (GUARDIA.test(proxy) || /redirect|401|403/.test(proxy));
  for (const f of CODIGO) {
    const t = leer(f);
    const esRuta = /(^|\/)app\/.*\/route\.[jt]s$/.test(f);
    const esPagina = /(^|\/)app\/.*\/page\.[jt]sx?$/.test(f);
    const esAccion = /^\s*["']use server["']/m.test(t);
    const ruta = f.replace(/^src\//, "");
    const seg = ruta.split("/");
    const enAdmin = seg.some((s) => /^(admin|panel|dashboard|backoffice)$/i.test(s));
    const esDiag = seg.some((s) => /^(diag|diagnostico|debug|test|prueba|pruebas|seed|reset|dev)$/i.test(s));
    const esWebhook = /webhook/i.test(ruta);
    const esCron = seg.some((s) => /^cron$/i.test(s));
    const guardada = protegido(f, t);

    // 20 · admin sin contraseña, 7 · acceso roto
    if (enAdmin && (esRuta || esAccion) && !guardada && !permitido("admin-abierto", f)) {
      err(20, "admin-abierto", f, "Ruta de administración sin comprobar la sesión en el servidor.", "Llama a la guardia (requireAdmin o la del repo) al principio y responde 401 si no hay sesión de admin.");
    }
    if (enAdmin && esPagina && !guardada && !proxyCuidaAdmin && !permitido("admin-abierto", f)) {
      const leeDatos = /createClient|supabase|prisma|\.from\(|fetch\(|sql`|db\./.test(t);
      (leeDatos ? err : aviso)(20, "admin-abierto", f, leeDatos ? "Página de administración que lee datos sin guardia ni en la página, ni en su layout, ni en proxy.ts." : "Página de administración sin guardia en el servidor (parece solo la pantalla de entrada).", leeDatos ? "Protégela en el servidor: esconder el botón no basta." : "Confirma que cada dato llega por una ruta /api/admin con guardia; si la página lee algo, ponle guardia.");
    }
    // 8 · backdoor: rutas de diagnóstico abiertas
    if (esDiag && esRuta && !guardada && !permitido("diagnostico-abierto", f)) {
      err(8, "diagnostico-abierto", f, "Ruta de prueba o diagnóstico abierta a cualquiera.", "Bórrala o exige sesión de admin.");
    }
    // cron sin secreto
    if (esCron && esRuta && !/CRON_SECRET|authorization/i.test(t) && !permitido("cron-abierto", f)) {
      err(6, "cron-abierto", f, "Un cron que cualquiera puede disparar desde afuera.", "Compara Authorization con `Bearer ${process.env.CRON_SECRET}`.");
    }
    // 22 · suplantación: webhook sin firma
    if (esWebhook && esRuta && !FIRMA.test(t) && !permitido("webhook-sin-firma", f)) {
      err(22, "webhook-sin-firma", f, "Webhook que no verifica la firma: cualquiera puede hacerse pasar por Stripe o el proveedor.", "Verifica la firma con el cuerpo crudo (stripe.webhooks.constructEvent) antes de hacer nada.");
    }
    // 6 · DDoS, 18 · bots: límite en lo público que escribe, manda o llama a la IA
    // Una server action exportada es un endpoint público más: cualquiera la llama con un POST.
    const publicaPost = (esRuta && /export\s+(async\s+)?function\s+(POST|PUT|PATCH|DELETE)|export\s+const\s+(POST|PUT|PATCH|DELETE)/.test(t)) ||
      (esAccion && /export\s+(async\s+)?function\s+\w+|export\s+const\s+\w+\s*=\s*async/.test(t));
    if (publicaPost && !enAdmin && !esWebhook && !esCron && !guardada) {
      const usaIA = IA.test(t);
      if ((ESCRIBE.test(t) || usaIA) && !LIMITE.test(t) && !permitido("sin-limite", f)) {
        err(18, "sin-limite", f, usaIA ? "Ruta pública que llama a la IA sin límite por IP: un bot vacía el presupuesto." : "Ruta pública que escribe o manda correos sin límite por IP.", "Agrega un límite compartido (Vercel KV, Upstash o una tabla) y responde 429.");
      }
      if (ESCRIBE.test(t) && /emails\.send|sendMail|resend|nodemailer|\.insert\(|\.upsert\(/.test(t) && !usaIA) {
        if (!CAPTCHA.test(t) && !TRAMPA.test(t) && !permitido("sin-captcha", f)) {
          err(18, "sin-captcha", f, "Formulario público sin trampa anti-bots ni captcha.", "Trampa (honeypot) aceptada en el esquema y descartada después, más Turnstile verificado en el servidor.");
        } else if (!CAPTCHA.test(t) && !permitido("sin-captcha", f)) {
          aviso(18, "sin-captcha", f, "Formulario público con trampa pero sin captcha verificado en el servidor.", "Agrega Turnstile y verifícalo en esta ruta.");
        }
      }
      if (usaIA && /\btools\s*:/.test(t) && !permitido("ia-con-herramientas", f)) {
        aviso(5, "ia-con-herramientas", f, "Asistente público con herramientas: un prompt injection puede usarlas.", "Que ninguna herramienta escriba, cobre, mande correos ni lea datos de otros clientes.");
      }
    }
    // 7 · pagos sin verificar: el precio no lo pone el navegador
    if (/unit_amount(_decimal)?\s*:\s*(Math\.round\(\s*)?(body|data|input|payload|params|req|json|form)\b/.test(t) ||
        (/paymentIntents\.create/.test(t) && /\bamount\s*:\s*(Math\.round\(\s*)?(body|data|input|payload|params|req|json|form)\b/.test(t))) {
      if (!permitido("precio-del-cliente", f)) err(7, "precio-del-cliente", f, "El monto del cobro sale de lo que mandó el navegador.", "Recalcula el total en el servidor con los precios de la base; del navegador solo llegan ids y cantidades.");
    }
    // 9 · errores que revelan todo (fuga de datos)
    if ((esRuta || esAccion) && /json\(\s*\{[^}]{0,120}\b(error|err|e|ex)\.(message|stack|details|hint)\b/.test(t)) {
      if (!permitido("error-detallado", f)) (guardada || esWebhook ? aviso : err)(10, "error-detallado", f, "La respuesta devuelve el mensaje interno del error (base, Stripe, stack).", "Al usuario, un mensaje genérico con un número de referencia; el detalle, solo en console.error.");
    }
    if (!permitido("log-de-secretos", f)) {
      const reLog = /console\.(log|info|error|warn|debug)\(([^;]{0,300}?)\)\s*;?/g; let l;
      while ((l = reLog.exec(t))) {
        const args = l[2];
        const todo = /^\s*process\.env\s*$/.test(args);
        const reVar = /process\.env\.([A-Z0-9_]*(KEY|SECRET|TOKEN|PASSWORD|SERVICE_ROLE|DATABASE_URL)[A-Z0-9_]*)/g; let v; let fuga = todo;
        while (!fuga && (v = reVar.exec(args))) {
          const antes = args.slice(Math.max(0, v.index - 9), v.index);
          if (!/!!|Boolean\(|typeof\s/.test(antes) && !/^\s*(\?\.)?\.?length|^\s*\)?\s*(\?|!==|===|&&|\|\|)/.test(args.slice(v.index + v[0].length))) fuga = true;
        }
        if (fuga) { err(10, "log-de-secretos", `${f}:${lineaDe(t, l.index)}`, "Se imprime una clave (o todo process.env) en los logs.", "Registra solo si existe: Boolean(process.env.X)."); break; }
      }
    }
  }
}

// ---------- código peligroso ----------
function revisarCodigo() {
  for (const f of CODIGO.filter((x) => !/^scripts\//.test(x))) {
    const t = leer(f);
    const reglas = [
      [8, "puerta-trasera", /\b(ADMIN_BYPASS|SKIP_AUTH|BYPASS_AUTH|DISABLE_AUTH|AUTH_DISABLED|NO_AUTH)\b/, "Interruptor para saltarse la autenticación.", "Bórralo: una puerta trasera la encuentra cualquiera."],
      [8, "puerta-trasera", /searchParams\.get\(\s*["'](debug|bypass|backdoor|admin|god|master)["']\s*\)/, "Un parámetro de la URL cambia permisos.", "Los permisos salen de la sesión del servidor, nunca de la URL."],
      [13, "clave-fija", /\b(password|passwd|contrase(ñ|n)a|adminPass(word)?|secret|apiKey)\s*(===|==|!==|!=)\s*["'`][^"'`\s]{3,}["'`]/i, "Contraseña escrita en el código.", "Usa Supabase Auth (o el login del repo) con contraseña de 12+ caracteres y segundo factor."],
      [3, "eval", /(^|[^.\w$])eval\s*\(|new Function\s*\(/, "eval o new Function: ejecuta texto como código.", "Quítalo."],
      [4, "sql-inyectable", /\$queryRawUnsafe|\$executeRawUnsafe|\.unsafe\(|sql\.raw\(/, "SQL armado con texto sin parámetros.", "Usa consultas con parámetros ($1) o el cliente de Supabase."],
      [4, "sql-inyectable", /\.(query|execute)\(\s*`[^`]*\$\{/, "SQL con ${} dentro: inyección SQL.", "Pasa los valores como parámetros, nunca dentro del texto."],
      [4, "filtro-inyectable", /\.(or|filter|textSearch|not)\(\s*`[^`]*\$\{/, "Filtro de Supabase armado con texto del usuario: se le pueden colar condiciones.", "Limpia el valor (solo letras, números y espacios) antes, o usa .ilike() con el valor como parámetro."],
      [11, "token-en-localstorage", /localStorage\.setItem\(\s*["'`][^"'`]*(token|session|sesion|auth|jwt|password|secret)[^"'`]*["'`]/i, "Un token de sesión en localStorage: cualquier script lo roba.", "La sesión va en una cookie HttpOnly, Secure y SameSite."],
    ];
    for (const [ataque, regla, re, que, arreglo] of reglas) {
      const m = re.exec(t);
      if (m && !permitido(regla, f)) err(ataque, regla, `${f}:${lineaDe(t, m.index)}`, que, arreglo);
    }
    // 11 · robo de cookies y 14 · secuestro de sesión
    const reCookie = /(cookies\(\)|cookieStore|\.cookies)\.set\(([\s\S]{0,400}?)\)\s*;?/g; let c;
    while ((c = reCookie.exec(t))) {
      const cuerpo = c[2];
      const nombre = (cuerpo.match(/^\s*["'`]([^"'`]+)["'`]/) || cuerpo.match(/name\s*:\s*["'`]([^"'`]+)["'`]/) || [])[1] || "";
      if (/sess|token|auth|sid|admin|jwt|login|user/i.test(nombre)) {
        if (!/httpOnly\s*:\s*true/.test(cuerpo) && !permitido("cookie-insegura", f)) err(11, "cookie-insegura", `${f}:${lineaDe(t, c.index)}`, `La cookie «${nombre}» no es HttpOnly: un script la puede robar.`, "httpOnly: true, secure: true, sameSite: 'lax' y una vida corta.");
        else if (!/secure\s*:/.test(cuerpo)) aviso(14, "cookie-insegura", `${f}:${lineaDe(t, c.index)}`, `La cookie «${nombre}» no dice secure.`, "secure: true (solo viaja por HTTPS).");
      }
    }
    // XSS: HTML del usuario sin limpiar
    const reHtml = /dangerouslySetInnerHTML\s*=\s*\{\{\s*__html\s*:\s*([^}]{0,160})\}\}/g; let h;
    while ((h = reHtml.exec(t))) {
      const alrededor = t.slice(Math.max(0, h.index - 300), h.index + 300);
      if (/ld\+json|JSON\.stringify/.test(alrededor)) continue;
      if (/<style\s*$/.test(t.slice(Math.max(0, h.index - 12), h.index))) continue; // CSS fijo
      if (permitido("html-sin-limpiar", f)) continue;
      if (/\b(body|input|req|params|searchParams|message|mensaje|comment|comentario|query)\b/.test(h[1])) err(11, "html-sin-limpiar", `${f}:${lineaDe(t, h.index)}`, "HTML que viene del usuario se pinta sin limpiar (XSS: roba cookies y sesiones).", "Píntalo como texto, o límpialo con una lista blanca antes.");
      else aviso(11, "html-sin-limpiar", `${f}:${lineaDe(t, h.index)}`, "dangerouslySetInnerHTML: confirma que el HTML no viene de un usuario.", "Si puede venir de afuera, límpialo con una lista blanca.");
    }
  }
}

// ---------- 21 · base de datos sin RLS, 9 · bucket público ----------
function revisarBase() {
  const sqls = ARCHIVOS.filter((f) => /\.sql$/i.test(f)).sort();
  const buckets = new Map(); // id → { publico, donde }
  const tablas = new Map(); const conRls = new Set();
  for (const f of sqls) {
    const t = leer(f).replace(/--[^\n]*/g, "");
    let m; const reTabla = /create\s+table\s+(if\s+not\s+exists\s+)?((["\w]+)\.)?["]?(\w+)["]?/gi;
    while ((m = reTabla.exec(t))) {
      const esquema = (m[3] || "public").replace(/"/g, "").toLowerCase();
      if (esquema !== "public") continue;
      const nombre = m[4].toLowerCase();
      if (!tablas.has(nombre)) tablas.set(nombre, `${f}:${lineaDe(t, m.index)}`);
    }
    const reRls = /alter\s+table\s+(if\s+exists\s+)?(only\s+)?((["\w]+)\.)?["]?(\w+)["]?\s+enable\s+row\s+level\s+security/gi;
    while ((m = reRls.exec(t))) conRls.add(m[5].toLowerCase());
    const reDef = /create\s+(or\s+replace\s+)?function[\s\S]*?(\$\$|\$function\$)[\s\S]*?\2[^;]*;/gi;
    while ((m = reDef.exec(t))) {
      const bloque = m[0];
      if (/security\s+definer/i.test(bloque) && !/set\s+search_path/i.test(bloque) && !permitido("definer-sin-search-path", f)) {
        err(21, "definer-sin-search-path", `${f}:${lineaDe(t, m.index)}`, "Función SECURITY DEFINER sin search_path fijo: se puede secuestrar.", "Agrega SET search_path = '' (o public) a la función.");
      }
    }
    // El estado de cada bucket se sigue migración por migración: cuenta el último.
    const reIns = /insert\s+into\s+storage\.buckets\s*\(([^)]*)\)\s*values\s*\(([^)]*)\)/gi;
    while ((m = reIns.exec(t))) {
      const cols = m[1].split(",").map((x) => x.trim().replace(/"/g, ""));
      const vals = m[2].split(",").map((x) => x.trim().replace(/^'|'$/g, ""));
      const id = vals[cols.indexOf("id")] ?? vals[0];
      const pub = cols.indexOf("public") >= 0 ? /^true$/i.test(vals[cols.indexOf("public")]) : false;
      buckets.set(id, { publico: pub, donde: `${f}:${lineaDe(t, m.index)}` });
    }
    const reUpd = /update\s+storage\.buckets\s+set\s+([^;]*?)\s+where\s+id\s*(=|in)\s*\(?([^;)]*)\)?\s*;/gi;
    while ((m = reUpd.exec(t))) {
      const pub = /public\s*=\s*(true|false)/i.exec(m[1]);
      if (!pub) continue;
      for (const id of m[3].split(",").map((x) => x.trim().replace(/^'|'$/g, ""))) buckets.set(id, { publico: /true/i.test(pub[1]), donde: `${f}:${lineaDe(t, m.index)}` });
    }
  }
  for (const [id, b] of buckets) {
    if (b.publico && !permitido("bucket-publico", id)) err(9, "bucket-publico", `${b.donde} (bucket ${id})`, `El bucket ${id} de Storage es público.`, "Hazlo privado y entrega enlaces firmados que vencen. Un bucket público solo para fotos del sitio, en seguridad.json (ruta: el id del bucket) con su motivo.");
  }
  for (const [tabla, donde] of tablas) {
    if (!conRls.has(tabla) && !permitido("sin-rls", tabla)) err(21, "sin-rls", donde, `La tabla ${tabla} no tiene RLS: la llave anon la lee y la escribe desde el navegador.`, `ALTER TABLE ${tabla} ENABLE ROW LEVEL SECURITY; y sus políticas.`);
  }
  for (const f of CODIGO) {
    const t = leer(f);
    const m = /createBucket\([^)]*public\s*:\s*true/.exec(t);
    if (m && !permitido("bucket-publico", f)) err(9, "bucket-publico", `${f}:${lineaDe(t, m.index)}`, "Bucket creado como público.", "Privado, con enlaces firmados.");
    const b = /\bput\([^)]*access\s*:\s*["']public["']/.exec(t);
    if (b && /formData\(\)|request\.body|req\.body/.test(t) && !permitido("bucket-publico", f)) aviso(9, "bucket-publico", `${f}:${lineaDe(t, b.index)}`, "Lo que sube un visitante queda público en Vercel Blob.", "Para archivos de clientes, guárdalos privados y entrega enlaces que vencen.");
    if (/createClient\([^)]*SERVICE_ROLE/.test(t) && /^\s*["']use client["']/m.test(t)) err(21, "service-role-en-cliente", f, "La llave service_role se usa en un componente del navegador.", "Solo en el servidor.");
  }
}

// ---------- 19 · paquete infectado (cadena de suministro) ----------
function leerPkg() { try { return JSON.parse(leer("package.json")); } catch { return null; } }
function revisarPaquetes() {
  const pkg = leerPkg(); if (!pkg) return;
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}), ...(pkg.optionalDependencies || {}) };
  for (const [n, v] of Object.entries(deps)) {
    if (/^(\*|latest|x|next|canary)$/i.test(String(v)) || /^(git|github:|https?:|git\+)/.test(String(v))) {
      if (!permitido("version-suelta", n)) err(19, "version-suelta", `package.json (${n})`, `«${n}»: «${v}» instala lo que haya ese día, aunque esté infectado.`, "Fija una versión del registro de npm (con ^ está bien) y deja que el lockfile la congele.");
    }
  }
  if (Object.keys(deps).length && !ARCHIVOS.some((f) => LOCKS.test(f))) err(19, "sin-lockfile", "package.json", "No hay lockfile en el repo: cada build puede bajar versiones distintas.", "Sube package-lock.json y construye con npm ci.");
  const npmrc = leer(".npmrc");
  if (/registry\s*=\s*(?!https:\/\/registry\.npmjs\.org)/.test(npmrc)) err(19, "registro-raro", ".npmrc", "Las dependencias se bajan de un registro que no es npm.", "Quítalo, salvo que el motivo esté en seguridad.json.");
  const scripts = JSON.stringify(pkg.scripts || {});
  const flujos = ARCHIVOS.filter((f) => /^\.github\/workflows\/.*\.ya?ml$/.test(f));
  for (const [donde, t] of [["package.json", scripts], ["vercel.json", leer("vercel.json")], ...flujos.map((f) => [f, leer(f)])]) {
    if (/(curl|wget)[^|\n"]*\|\s*(sudo\s+)?(ba|z)?sh\b/.test(t)) err(3, "curl-sh", donde, "Se baja un script de internet y se ejecuta sin revisarlo.", "Instálalo desde un paquete con versión fija.");
  }
  for (const f of flujos) {
    const t = leer(f); const re = /uses:\s*([\w.-]+)\/([\w.-]+)(\/[\w./-]+)?@([\w.-]+)/g; let m;
    while ((m = re.exec(t))) if (!/^(actions|github)$/.test(m[1]) && !/^[0-9a-f]{40}$/.test(m[4])) aviso(19, "accion-sin-fijar", `${f}:${lineaDe(t, m.index)}`, `${m[1]}/${m[2]}@${m[4]}: una acción de terceros que puede cambiar sola.`, "Fíjala al SHA del commit.");
  }
}

// ---------- --ci: los ganchos siguen puestos y la copia es la de la casa ----------
function revisarGanchos() {
  const pkg = leerPkg(); if (!pkg) return;
  const s = pkg.scripts || {};
  if (!/revisar\.mjs/.test(s.prebuild || "")) err(8, "sin-gancho", "package.json", "Falta \"prebuild\": \"node scripts/seguridad/revisar.mjs\": el build ya no revisa nada.", "Vuelve a ponerlo. Quitarlo es apagar la seguridad (CEREBRO, sección 13).");
  if (!/revisar\.mjs\s+--bundle/.test(s.postbuild || "")) err(1, "sin-gancho", "package.json", "Falta \"postbuild\": \"node scripts/seguridad/revisar.mjs --bundle\".", "Vuelve a ponerlo: revisa que ninguna clave llegue al navegador.");
  const local = path.join(RAIZ, "scripts/seguridad/revisar.mjs");
  if (!fs.existsSync(local)) err(8, "sin-copia", "scripts/seguridad/revisar.mjs", "El repo no tiene la revisión de la casa.", "Cópiala de JudoMarketing/scripts/seguridad/revisar.mjs.");
  else if (path.resolve(local) !== path.resolve(YO)) {
    const norm = (x) => x.replace(/\r\n/g, "\n").trim();
    if (norm(fs.readFileSync(local, "utf8")) !== norm(fs.readFileSync(YO, "utf8"))) err(8, "copia-cambiada", "scripts/seguridad/revisar.mjs", "La copia del repo no es igual a la de la casa: o está vieja o alguien la cambió.", "Cópiala otra vez de JudoMarketing. Las excepciones van en seguridad.json, nunca editando la revisión.");
  }
}

// ---------- --bundle: nada secreto en lo que se publica ----------
function revisarBundle() {
  const raices = [".next/static", ".next/server/app", ".next/server/pages", "out"].map((d) => path.join(RAIZ, d)).filter((d) => fs.existsSync(d));
  if (!raices.length) { aviso(1, "sin-bundle", ".next", "No encontré lo publicado (.next/static u out/).", "Corre --bundle después de next build."); return; }
  const publicos = [];
  const caminar = (dir) => {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) caminar(p);
      else if (/\.(js|mjs|html|rsc|body|json|txt|css|map)$/.test(d.name)) {
        if (p.includes(`${path.sep}.next${path.sep}server${path.sep}`) && !/\.(html|rsc|body)$/.test(d.name)) continue;
        publicos.push(p);
      }
    }
  };
  raices.forEach(caminar);
  const publicas = new Set(Object.entries(process.env).filter(([k]) => k.startsWith("NEXT_PUBLIC_")).map(([, v]) => v));
  const secretas = Object.entries(process.env).filter(([k, v]) =>
    !k.startsWith("NEXT_PUBLIC_") && v && v.length >= 16 && !publicas.has(v) &&
    /(KEY|SECRET|TOKEN|PASSWORD|PASSWD|PASS|SERVICE_ROLE|PRIVATE|CREDENTIALS?|DATABASE_URL|POSTGRES_URL|DSN)(_|$)/i.test(k) &&
    !/PUBLISHABLE|PUBLIC|_(USER|USERNAME|FROM|TO|EMAILS?|HOST|PORT|ID|NAME|REGION)$/i.test(k) &&
    !/^(VERCEL|NEXT_|NODE_|npm_|GITHUB_|CI|RUNNER_|ACTIONS_|TURBO_)/.test(k) &&
    !/^https?:\/\/[^@]+$/.test(v) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
  for (const p of publicos) {
    const rel = path.relative(RAIZ, p);
    let t; try { t = fs.readFileSync(p, "utf8"); } catch { continue; }
    buscarClaves(t, rel, 1);
    for (const [k, v] of secretas) if (t.includes(v) && !permitido("clave-en-el-navegador", k)) err(1, "clave-en-el-navegador", rel, `El valor de ${k} quedó en lo que se publica (no se muestra).`, `Esa variable se lee en un componente del navegador. Muévela al servidor y cambia la clave en el proveedor.`);
    if (/\.map$/.test(p) && p.includes(`${path.sep}static${path.sep}`)) { err(10, "source-maps", rel, "Se publica un source map con el código fuente.", "Quita productionBrowserSourceMaps."); }
  }
  if (!COMO_JSON) console.log(`Revisé ${publicos.length} archivos publicados contra ${secretas.length} variables secretas.`);
}

// ---------- --historia ----------
function revisarHistoria() {
  let log = "";
  try { log = execFileSync("git", ["log", "--all", "-p", "--no-color", "-U0", "--diff-filter=AM", "--", ".", ":(exclude)*.lock", ":(exclude)package-lock.json", ":(exclude)scripts/seguridad/revisar.mjs"], { cwd: RAIZ, encoding: "utf8", maxBuffer: 512 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }); }
  catch { aviso(1, "historia", "git", "No pude leer el historial (¿clon superficial?).", "En el flujo, checkout con fetch-depth: 0."); return; }
  let commit = "", archivo = "";
  const antes = hallazgos.length;
  for (const linea of log.split("\n")) {
    if (linea.startsWith("commit ")) commit = linea.slice(7, 14);
    else if (linea.startsWith("+++ b/")) archivo = linea.slice(6);
    else if (linea.startsWith("+") && !linea.startsWith("+++")) buscarClaves(linea, `${archivo} (commit ${commit})`, 1);
  }
  for (const h of hallazgos.slice(antes)) { h.regla = "clave-en-historia"; h.arreglo = "Esa clave sigue en el historial aunque ya no esté en el archivo: cámbiala en el proveedor hoy."; }
}

// ---------- correr ----------
if (MODO_BUNDLE) revisarBundle();
else {
  revisarClavesYArchivos();
  revisarNextConfig();
  revisarRutas();
  revisarCodigo();
  revisarBase();
  revisarPaquetes();
  if (MODO_CI) revisarGanchos();
  if (MODO_HISTORIA) revisarHistoria();
}

const vistos = new Set();
const unicos = hallazgos.filter((h) => { const k = `${h.nivel}|${h.regla}|${h.donde}|${h.que}`; if (vistos.has(k)) return false; vistos.add(k); return true; });
const errores = unicos.filter((h) => h.nivel === "error");
const avisos = unicos.filter((h) => h.nivel === "aviso");

if (COMO_JSON) {
  console.log(JSON.stringify({ errores, avisos, modo: MODO_BUNDLE ? "bundle" : "codigo", enGit }, null, 2));
} else {
  const NOMBRES = { 1: "API key expuesta", 2: "Phishing", 3: "Caballo de Troya", 4: "Inyección SQL", 5: "Prompt injection", 6: "DDoS", 7: "Acceso roto", 8: "Puerta trasera", 9: "Bucket público", 10: "Fuga de datos", 11: "Robo de cookies", 12: "Bug", 13: "Contraseña débil", 14: "Secuestro de sesión", 16: "Man in the middle", 17: "Clickjacking", 18: "Bots", 19: "Paquete infectado", 20: "Admin sin contraseña", 21: "Base sin RLS", 22: "Suplantación", 23: "Zero-day" };
  const pinta = (h) => `  [${h.ataque} · ${NOMBRES[h.ataque] || ""}] ${h.donde}\n      ${h.que}\n      → ${h.arreglo}`;
  if (errores.length) console.log(`\n✗ ${errores.length} error(es) de seguridad. El build no sigue hasta arreglarlos (CEREBRO, sección 9):\n\n${errores.map(pinta).join("\n\n")}\n`);
  if (avisos.length) console.log(`\n! ${avisos.length} aviso(s) para revisar:\n\n${avisos.map(pinta).join("\n\n")}\n`);
  if (!errores.length) console.log(`✓ Seguridad de la casa: 0 errores${avisos.length ? `, ${avisos.length} aviso(s)` : ""}${MODO_BUNDLE ? " en lo publicado" : ""}.`);
}
process.exit(errores.length ? 1 : 0);
