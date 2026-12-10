// Esqueleto: lo reemplaza el agente de estas escenas.
import * as THREE from "three";
import { stage, look } from "./kit.js";
import { sprinter, palmeraAlta } from "./vvm-kit.js";
function base(top, bottom) {
  return async () => {
    const st = stage({ top, bottom });
    const v = sprinter(); st.scene.add(v);
    const p = palmeraAlta(10, 3); p.position.set(-6, 0, -4); st.scene.add(p);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: "#e9d9be" })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; st.scene.add(piso);
    look(st.camera, [-12, 5, 9], [0, 2, 0]);
    return { scene: st.scene, camera: st.camera, update(t) { v.userData.abrirPuerta((t % 3) / 3); } };
  };
}
export const precio = base("#7fd3ff", "#ffe2b8"), abordo = base("#140a26", "#5a1a6e"), nadie = base("#7fd3ff", "#ffe2b8"), salida = base("#ffb38a", "#ffe2b8");
