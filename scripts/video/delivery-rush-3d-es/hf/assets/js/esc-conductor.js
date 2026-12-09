// Escena provisional: la reemplaza el agente dueño de este archivo.
import { stage, mesh, G, mat, at } from "./kit.js";
function provisional(color) { return async () => { const { scene, camera } = stage({ top: color, bottom: "#0b0b0c" }); camera.position.set(0, 3, 9); camera.lookAt(0, 1, 0); scene.add(at(mesh(G.box(2, 2, 2), mat("#ff7a3d")), 0, 1, 0)); return { scene, camera, update() {} }; }; }
export const ganancia = provisional("#2a2a30");
export const eliges = provisional("#2a2a30");
export const caminos = provisional("#2a2a30");
