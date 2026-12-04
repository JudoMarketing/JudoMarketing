// Elenco de «Behind the screen 3D» (desde el 4 dic 2026): los mismos
// personajes con esqueleto en todas las escenas (personajes.js).
//
// Uso en una escena:
//   const jr = (await junior()).montar(scene);   // agrega cuerpo y accesorios
//   jr.root.position.set(...);
//   update(t) { jr.anima([["Idle_Loop", t, 1]]); ikBrazo(jr, ...); jr.seguir(); }
// jr.seguir() va al final de cada cuadro, después de mover el cuerpo, el IK
// y la cabeza: pone lentes y casco donde quedó la cabeza.
import * as THREE from "three";
import { persona, lentes, casco, seguirCabeza } from "./personajes.js";

function piel(p, r, g, b) {
  // El color del material multiplica la textura de piel: >1 aclara, <1 oscurece.
  p.escena.traverse((x) => {
    if (x.isSkinnedMesh && Array.isArray(x.material)) x.material[0].color.setRGB(r, g, b);
  });
}

// Los accesorios se calzan una vez en la pose de partida y después siguen al
// hueso de la cabeza con su giro completo: si mira abajo, los lentes bajan con
// los ojos (el método de esc-a, «lentesEnCara», ahora para todos).
function conAccesorios(p, accs) {
  p.accesorios = accs;
  const H = p.hueso("Head");
  p.root.updateMatrixWorld(true);
  const _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  const calces = accs.map((a) => {
    seguirCabeza(p, a.obj, a.ajuste);
    const hq = H.getWorldQuaternion(new THREE.Quaternion());
    const hs = H.getWorldScale(new THREE.Vector3()).y;
    return { off: H.worldToLocal(a.obj.position.clone()), q: hq.invert().multiply(a.obj.quaternion), s: a.obj.scale.x / hs };
  });
  p.montar = (padre) => {
    padre.add(p.root);
    // Los accesorios van en coordenadas del mundo: hijos directos de la escena.
    let raiz = padre;
    while (raiz.parent) raiz = raiz.parent;
    for (const a of accs) raiz.add(a.obj);
    return p;
  };
  p.seguir = () => {
    p.root.updateMatrixWorld(true);
    const hq = H.getWorldQuaternion(_q), hs = H.getWorldScale(_s).y;
    accs.forEach((a, i) => {
      const c = calces[i];
      a.obj.visible = p.root.visible;
      a.obj.position.copy(c.off); H.localToWorld(a.obj.position);
      a.obj.quaternion.copy(hq).multiply(c.q);
      a.obj.scale.setScalar(c.s * hs);
    });
  };
  return p;
}

/** Junior: pelo al ras con barba, lentes de montura clara con cristal naranja, franela negra. */
export async function junior(o = {}) {
  const p = await persona({
    cuerpo: "male", camisa: "#17151f", pantalon: "#262a36", zapatos: "#f1f1f4", manga: "corta",
    pelo: "buzzed", barba: true, colorPelo: "#140e0b", ...o,
  });
  piel(p, 0.9, 0.82, 0.78);
  return conAccesorios(p, [{ obj: lentes(), ajuste: { alto: 0.01, frente: 0.01, escala: 0.9 } }]);
}

/** El cliente («YOU»): camisa verde, pantalón oscuro, pelo castaño con raya. */
export async function cliente(o = {}) {
  const p = await persona({
    cuerpo: "male", camisa: "#1f9d5c", pantalon: "#2b3245", zapatos: "#1d1a19", manga: "corta",
    pelo: "simpleparted", colorPelo: "#4a2f1c", ...o,
  });
  piel(p, 1.28, 1.14, 1.05);
  return conAccesorios(p, []);
}

/** El obrero de la cantera: casco amarillo, camisa naranja de seguridad, jean. */
export async function obrero(o = {}) {
  const p = await persona({
    cuerpo: "male", camisa: "#f26b1d", pantalon: "#2c4a7c", zapatos: "#2a211b", manga: "corta",
    pelo: "simpleparted", colorPelo: "#1c130e", barba: false, ...o,
  });
  piel(p, 1.08, 0.98, 0.92);
  return conAccesorios(p, [{ obj: casco("#ffc61a"), ajuste: {} }]);
}

/** Otra persona cualquiera (dueños de negocio, judokas): mismas opciones que persona(). */
export async function extra(o = {}, tono = [1, 1, 1]) {
  const p = await persona(o);
  piel(p, ...tono);
  return conAccesorios(p, []);
}

export { THREE };
