// Motor de «El camión se fue» (copiado de «Delivery Rush: clientes»): arma las escenas, las pinta
// que pide HyperFrames y las une con transiciones en un solo shader.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { HorizontalTiltShiftShader } from "three/addons/shaders/HorizontalTiltShiftShader.js";
import { VerticalTiltShiftShader } from "three/addons/shaders/VerticalTiltShiftShader.js";
import { ESCENAS, CORTES } from "./escenas.js";
import { reloj } from "./reloj.js";

// ?esc=0.5: vista previa a menos resolución (más rápida); el render usa 1.
const RES = parseFloat(new URLSearchParams(location.search).get("esc") || "1");
const W = 1080 * RES, H = 1920 * RES;
// Aspecto (pedido de Junior, 3 dic; eligió «luz arreglada» el 4 dic): luz
// principal y contraluz más bajos, plástico mate y sombras PCF. ?look=actual
// muestra el de antes; ?look=pixel, el pixel 3D de la prueba.
const LOOK = new URLSearchParams(location.search).get("look") || window.LOOK || "luz";
const PIX = LOOK === "pixel" ? 4 : 1;
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.localClippingEnabled = true;
renderer.shadowMap.type = LOOK === "actual" ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = LOOK === "actual" ? 0.86 : 0.8;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const rtOpt = PIX > 1
  ? { type: THREE.HalfFloatType, samples: 0, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
  : { type: THREE.HalfFloatType, samples: 4 };
const rtA = new THREE.WebGLRenderTarget(W / PIX, H / PIX, rtOpt);
const rtB = new THREE.WebGLRenderTarget(W / PIX, H / PIX, rtOpt);

// Mezcla de dos escenas. mode: 0 solo A, 1 fundido, 2 disolución con borde
// morado, 3 cortina diagonal, 4 zoom con desenfoque, 5 destello blanco.
const mixMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: rtA.texture }, tB: { value: rtB.texture }, k: { value: 0 }, mode: { value: 0 },
    px: { value: new THREE.Vector2(PIX / W, PIX / H) }, borde: { value: PIX > 1 ? 0.55 : 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
  fragmentShader: `
    uniform sampler2D tA; uniform sampler2D tB; uniform float k; uniform int mode; uniform vec2 px; uniform float borde; varying vec2 vUv;
    // Pixel 3D: contorno oscuro donde cambia mucho la luz entre píxeles vecinos.
    vec4 tx(sampler2D t, vec2 uv){
      vec4 c = texture2D(t, uv);
      if (borde <= 0.) return c;
      float l = dot(c.rgb, vec3(.3,.59,.11));
      float d = 0.;
      d = max(d, l - dot(texture2D(t, uv + vec2(px.x, 0.)).rgb, vec3(.3,.59,.11)));
      d = max(d, l - dot(texture2D(t, uv + vec2(0., px.y)).rgb, vec3(.3,.59,.11)));
      d = max(d, l - dot(texture2D(t, uv - vec2(px.x, 0.)).rgb, vec3(.3,.59,.11)));
      d = max(d, l - dot(texture2D(t, uv - vec2(0., px.y)).rgb, vec3(.3,.59,.11)));
      return vec4(c.rgb * (1. - borde * smoothstep(.06, .3, d)), c.a);
    }
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0., a = .5; for(int i=0;i<4;i++){ v += a*n(p); p *= 2.03; a *= .5; } return v; }
    vec4 zb(sampler2D t, vec2 uv, float s, float blur){
      vec2 c = vec2(.5); vec2 p = c + (uv - c) / s; vec4 acc = vec4(0.);
      // 32 muestras con un desfase por píxel: sin las copias en escalera que
      // el auditor vio en los latigazos (5 dic, v6).
      float j = h(uv * 1920.);
      for(int i=0;i<32;i++){ float f = 1. - blur * (float(i) + j) / 32.; acc += texture2D(t, c + (p - c) * f); }
      return acc / 32.;
    }
    void main(){
      vec4 a = tx(tA, vUv);
      if (mode == 0) { gl_FragColor = a; return; }
      vec4 b = tx(tB, vUv);
      float e = k*k*(3.-2.*k);
      if (mode == 1) { gl_FragColor = mix(a, b, e); return; }
      if (mode == 2) {
        float nz = fbm(vUv * vec2(4., 7.) + 3.1);
        float th = e * 1.25 - .12;
        float m = smoothstep(th - .06, th + .06, nz);
        float edge = 1. - smoothstep(0., .07, abs(nz - th));
        gl_FragColor = mix(b, a, m) + vec4(.62, .24, 1.6, 0.) * edge * 0.55 * (1. - abs(2.*e - 1.) * .4);
        return;
      }
      if (mode == 3) {
        float d = (vUv.x * .55 + (1. - vUv.y) * .45);
        float th = e * 1.35 - .17;
        float m = smoothstep(th - .1, th + .1, d);
        float edge = 1. - smoothstep(0., .05, abs(d - th));
        gl_FragColor = mix(b, a, m) + vec4(1.5, .42, .06, 0.) * edge * 0.8;
        return;
      }
      if (mode == 4) {
        vec4 za = zb(tA, vUv, 1. + e * .9, e * .35);
        vec4 zbb = zb(tB, vUv, .8 + e * .2, (1. - e) * .35);
        gl_FragColor = mix(za, zbb, smoothstep(.35, .65, e));
        return;
      }
      if (mode == 5) {
        float fl = 1. - abs(2. * k - 1.); fl = pow(fl, 2.6);
        vec4 base = k < .5 ? a : b;
        gl_FragColor = base + vec4(.62, .55, .45, 0.) * fl; // destello suave (auditor: se veía lechoso)
        return;
      }
      gl_FragColor = a;
    }`,
  depthTest: false, depthWrite: false,
});
class MixPass extends Pass {
  constructor() { super(); this.q = new FullScreenQuad(mixMat); this.needsSwap = true; }
  render(r, writeBuffer) { r.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q.render(r); }
}

// Viñeta y grano sembrado (la aberración de color solo en el «rebobinado», rew).
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, seed: { value: 0 }, vig: { value: 0.32 }, rew: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float seed; uniform float vig; uniform float rew; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main(){
      vec2 d = vUv - .5;
      float r2 = dot(d * vec2(1., 1.15), d * vec2(1., 1.15));
      vec2 off = vec2(rew * .006, 0.); // sin aberración en los bordes (auditor, 3.ª pasada: bordes rojo/azul)
      vec2 uv0 = vUv; uv0.x += rew * .01 * sin(vUv.y * 90. + seed * 7.);
      vec3 c = vec3(texture2D(tDiffuse, uv0 + off).r, texture2D(tDiffuse, uv0).g, texture2D(tDiffuse, uv0 - off).b);
      float lum = dot(c, vec3(.3, .59, .11));
      c = mix(c, vec3(lum) * vec3(.85, .8, 1.15), rew * .55);
      c *= 1. - rew * .18 * step(.5, fract(vUv.y * 240.));
      c *= 1. - vig * smoothstep(.12, .62, r2);
      c += (h(vUv * 1080.) - .5) * .035;
      gl_FragColor = vec4(c, 1.);
    }`,
});

const composer = new EffectComposer(renderer);
composer.setPixelRatio(1);
composer.setSize(W, H);
const mixPass = new MixPass();
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.3, 0.42, 1.25);
composer.addPass(mixPass);
composer.addPass(bloom);
composer.addPass(new OutputPass());
// Efecto miniatura: desenfoque suave arriba y abajo, nítido en el centro.
const tiltH = new ShaderPass(HorizontalTiltShiftShader), tiltV = new ShaderPass(VerticalTiltShiftShader);
tiltH.uniforms.h.value = 2.6 / W; tiltV.uniforms.v.value = 2.6 / H;
tiltH.uniforms.r.value = tiltV.uniforms.r.value = 0.52;
composer.addPass(tiltH);
composer.addPass(tiltV);
composer.addPass(finish);

let built = [];
let ready = false;
let rel = null;

function activas(t) {
  // Escena principal y, si hay un corte cerca, la siguiente con su mezcla.
  for (const c of CORTES) {
    const a = c.at - c.dur / 2, b = c.at + c.dur / 2;
    if (t >= a && t < b) return { A: c.from, B: c.to, k: (t - a) / (b - a), mode: c.mode };
  }
  const i = ESCENAS.findIndex((s) => t >= s.t0 && t < s.t1);
  return { A: i < 0 ? ESCENAS.length - 1 : i, B: -1, k: 0, mode: 0 };
}

function pintar(idx, t0, rt) {
  const s = built[idx];
  const t = t0 - (ESCENAS[idx].off || 0);
  s.update(t);
  // Cámara más lejos: la aleja de su punto de mira sin cambiar el encuadre.
  const cam = s.camera, tg = cam.userData.tg;
  const K = typeof s.dolly === "function" ? s.dolly(t) : s.dolly ?? 1.25;
  if (tg && K !== 1) { cam.position.sub(tg).multiplyScalar(K).add(tg); cam.userData.look(tg); }
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(s.scene, s.camera);
  // El reloj: la puertita de Rosa, arriba a la izquierda, encima de la escena.
  if (rel && rel.visible(t0)) {
    rel.update(t0);
    const [x, y, w] = rel.caja.map((v) => v * RES);
    rt.viewport.set(x, H - y - w, w, w); rt.scissor.set(x, H - y - w, w, w); rt.scissorTest = true;
    renderer.setRenderTarget(rt); renderer.autoClear = false; renderer.clearDepth(); renderer.render(rel.scene, rel.camera); renderer.autoClear = true;
    rt.viewport.set(0, 0, W, H); rt.scissor.set(0, 0, W, H); rt.scissorTest = false;
    renderer.setRenderTarget(rt);
  }
}

function renderAt(t) {
  if (!ready) return;
  const st = activas(t);
  pintar(st.A, t, rtA);
  if (st.B >= 0) pintar(st.B, t, rtB);
  mixMat.uniforms.mode.value = st.B >= 0 ? st.mode : 0;
  mixMat.uniforms.k.value = st.k;
  finish.uniforms.seed.value = Math.floor(t * 30) * 0.731;
  const s = built[st.B >= 0 && st.k > 0.5 ? st.B : st.A];
  bloom.strength = (s.bloom ?? 0.5) * (LOOK === "actual" ? 0.6 : 0.3);
  finish.uniforms.vig.value = s.vig ?? 0.32;
  const tf = LOOK === "actual" ? s.tilt ?? 1 : 0;
  tiltH.uniforms.h.value = (2.6 * tf) / W; tiltV.uniforms.v.value = (2.6 * tf) / H;
  tiltH.uniforms.r.value = tiltV.uniforms.r.value = s.focus ?? 0.52;
  finish.uniforms.rew.value = s.rew ? s.rew(t - (ESCENAS[built.indexOf(s)].off || 0)) : 0;
  composer.render();
}

// Luz y materiales de la prueba: luz principal más baja, contraluz suave,
// plástico mate (nada de brillos quemados) y sombras PCF que sí se suavizan.
function afinar(scene) {
  scene.traverse((o) => {
    if (o.isDirectionalLight) {
      o.intensity *= o.castShadow ? 0.65 : 0.45;
      if (o.castShadow) { o.shadow.radius = 3; o.shadow.normalBias = 0.02; }
    } else if (o.isHemisphereLight) o.intensity *= 0.8;
    else if (o.isSpotLight || o.isPointLight) o.intensity *= 0.7;
    const mats = o.isMesh ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      if (!m || !m.isMeshStandardMaterial) continue;
      if ((m.metalness ?? 0) < 0.5) m.roughness = Math.max(m.roughness ?? 0.6, 0.6);
      else m.roughness = Math.max(m.roughness ?? 0.35, 0.35);
      if ("sheen" in m) m.sheen = 0;
      if ("clearcoat" in m) m.clearcoat = 0;
      m.needsUpdate = true;
    }
  });
}

async function build() {
  await document.fonts.load("700 80px Poppins");
  await document.fonts.load("600 80px Poppins");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const loader = new FontLoader();
  const font = await new Promise((res, rej) => loader.load("assets/lib/fonts/poppins_bold.typeface.json", res, undefined, rej));
  const logo = await new THREE.TextureLoader().loadAsync("assets/img/logo-drf.png");
  logo.colorSpace = THREE.SRGBColorSpace;
  const ctx = { env, font, logo, renderer };
  built = [];
  // Para probar más rápido: ?solo=cuarto,cantera arma solo esas escenas.
  const solo = new URLSearchParams(location.search).get("solo");
  for (const s of ESCENAS) {
    const b = solo && !solo.split(",").includes(s.id)
      ? { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), update() {} }
      : await s.build(ctx);
    const cam = b.camera, look = cam.lookAt.bind(cam);
    cam.userData.look = look;
    cam.lookAt = (...a) => { const v = a.length === 1 ? a[0].clone() : new THREE.Vector3(a[0], a[1], a[2]); cam.userData.tg = v; look(v); };
    if (s.dolly !== undefined) b.dolly = s.dolly;
    b.scene.environment = env;
    b.scene.environmentIntensity = (b.envI ?? 0.55) * (LOOK === "actual" ? 1 : 0.6);
    if (LOOK !== "actual") afinar(b.scene);
    built.push(b);
  }
  rel = reloj(ctx); rel.scene.environment = env; rel.scene.environmentIntensity = 0.33; afinar(rel.scene);
  // Compila todo y pinta un cuadro de cada escena para que el primer cuadro
  // real no pague la compilación (contrato de HyperFrames).
  for (let i = 0; i < built.length; i++) {
    await renderer.compileAsync(built[i].scene, built[i].camera);
  }
  ready = true;
  for (let i = 0; i < built.length; i++) pintar(i, ESCENAS[i].t0 + 0.1, rtA);
  renderAt(0);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
}

window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady.escenas3d = build();
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
// Vista previa en el navegador sin HyperFrames: ?t=segundos
const q = new URLSearchParams(location.search).get("t");
if (q !== null) window.__hf.buildReady.escenas3d.then(() => {
  renderAt(parseFloat(q));
  const gl = renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  document.title = "listo";
});
