// El reloj: puerta enrollable en miniatura con Rosa detrás, fija arriba a la
// izquierda de la escena «ninja» a la «amarre». Baja un tramo por escena; en la
// «cuenta» Rosa la traba con una escoba, y en la «amarre» la escoba se parte.
import * as THREE from "three";
import { clamp, lerp, E, seg, mat, G, mesh, at, blinkAt } from "./kit.js";
import { clienta, DRC, caja0 } from "./drf-kit.js";
import { enrollable, suave, rebote, luz, PI } from "./van-kit.js";
import { S, W, F } from "./tiempo.js";

export function reloj() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  scene.add(new THREE.HemisphereLight("#fff3e0", "#5a4634", 1.6));
  const k = new THREE.DirectionalLight("#fff0dc", 2.4); k.position.set(2, 5, 7); scene.add(k);
  const g = new THREE.Group(); scene.add(g);
  // Placa redondeada con el hueco de la puerta.
  g.add(at(mesh(G.box(4.3, 4.3, 0.2, 0.45), mat(DRC.naranja, { r: 0.6 }), false), 0, 1.65, -1.2));
  g.add(at(mesh(G.box(3.98, 3.98, 0.2, 0.36), mat("#274a66", { r: 0.8 }), false), 0, 1.65, -1.1));
  g.add(at(mesh(G.box(2.7, 3.0, 0.1, 0.05), luz("#ffdf9e", 0.55), false), 0, 1.4, -1.02));
  const pu = enrollable(2.7, 2.9, { marco: "#f5f5f7" }); pu.position.set(0, -0.1, 0.55); g.add(pu);
  g.add(at(mesh(G.box(3.6, 0.2, 1.3, 0.06), mat("#5a5d66", { r: 0.8 }), false), 0, -0.2, 0.2));
  // Rosa de la cintura para arriba (lo de abajo se recorta en el piso).
  const rosa = clienta({ camisa: "turquesa" }); rosa.scale.setScalar(1.02); g.add(rosa);
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.1), M = new Map();
  rosa.traverse((o) => { if (o.isMesh) { if (!M.has(o.material)) { const c = o.material.clone(); c.clippingPlanes = [pl]; M.set(o.material, c); } o.material = M.get(o.material); o.castShadow = o.receiveShadow = false; } });
  // Escoba en dos mitades (se parte por el medio).
  const L = 1.72, mitad = [], palo = mat("#d9a55f", { r: 0.7 });
  const esc = at(new THREE.Group(), 0.82, 0, 0.62); g.add(esc);
  const ab = new THREE.Group(), ar = at(new THREE.Group(), 0, L, 0); esc.add(ab, ar);
  ab.add(at(mesh(G.cyl(0.05, 0.05, L / 2 - 0.3, 14), palo, false), 0, 0.3 + (L / 2 - 0.3) / 2, 0)); ab.add(at(mesh(G.box(0.62, 0.34, 0.2, 0.05), mat("#f0c65a", { r: 0.9 }), false), 0, 0.17, 0)); ab.add(at(mesh(G.box(0.64, 0.08, 0.22, 0.03), mat("#c8342a", { r: 0.7 }), false), 0, 0.33, 0));
  ar.add(at(mesh(G.cyl(0.05, 0.05, L / 2, 14), palo, false), 0, -L / 4, 0)); mitad.push(ab, ar);
  camera.position.set(0, 2.0, 9.6); camera.lookAt(0, 1.62, 0);
  const t0 = S.ninja + 0.25, t1 = S.carrera, TR = S.cuenta + 0.3, TP = F(7, -1) - 0.25; // traba, se parte
  const HT = L / 2.9 + 0.035; // la puerta apoyada en la escoba
  return {
    scene, camera, caja: [52, 384, 290],
    visible: (t) => t > t0 && t < t1 + 0.2,
    update(t) {
      const kIn = E.outBack(clamp((t - t0) / 0.35)); g.scale.setScalar(Math.max(0.01, kIn));
      const ab0 = suave(t, [[t0, 0.98], [t0 + 0.9, 0.98], [t0 + 1.5, 0.88], [S.vanes + 1.6, 0.88], [S.vanes + 2.3, 0.76], [S.cuenta - 0.25, 0.76], [TR + 0.55, HT], [TP, HT], [TP + 0.34, 0.24]]);
      pu.userData.abrir(ab0 + rebote(t, TR + 0.55, 0.4, 0.03, 30));
      // Escoba: entra desde la derecha, de pie, y recibe la puerta; al partirse se dobla y cae.
      const e = seg(t, TR - 0.1, TR + 0.35, E.out), q = clamp((t - TP) / 0.34);
      esc.visible = t > TR - 0.1; esc.position.x = lerp(2.2, 0.82, e); esc.rotation.z = lerp(-0.5, 0, e);
      ar.position.y = L - 0.05 * rebote(t, TR + 0.55, 0.3, 1, 30) - q * 0.95; ar.position.x = q * 0.34; ar.rotation.z = q * 1.15; ab.rotation.z = -q * 0.5; ab.position.x = -q * 0.1;
      // Rosa mira por el hueco: se agacha con la puerta.
      const alto = ab0 * 2.9 - 0.1, y = Math.min(-0.62, alto - 2.62), susto = seg(t, TP, TP + 0.2) ;
      rosa.position.set(-0.28, y, -0.35);
      const em = seg(t, TR - 0.1, TR + 0.3);
      rosa.pose({ look: suave(t, [[t0, -0.35], [t0 + 1.0, -0.35], [t0 + 1.4, 0.3], [TR - 0.4, 0.3], [TR, 0.55], [TR + 1.0, 0.1], [TP, 0.1], [TP + 0.2, 0.55]]), nod: -0.05 + 0.1 * Math.sin(t * 2.4), cock: 0.05 * Math.sin(t * 3), brow: 0.02 + 0.05 * susto, shRx: -1.2 * em, elR: -0.4 - 0.5 * em, shLx: -0.3, elL: -1.2, smile: lerp(0.5, 0.9, em) * (1 - 0.6 * susto), smileW: 1 - 0.35 * susto, blink: blinkAt(t, 3) });
    },
  };
}
