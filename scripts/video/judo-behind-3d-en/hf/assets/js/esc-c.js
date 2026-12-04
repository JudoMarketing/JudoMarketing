// Escena 8: el diagnóstico de $99 (45.4 a 50.6 s).
import * as THREE from "three";
import { decoDiag } from "./ambientes.js";
import { prng, clamp, lerp, E, seg, key, mat, C, G, mesh, at, canvasTex, textTex, stage, sparkles, dustPuff, shake, blinkAt, text3d, roundRect } from "./kit.js";

// ---------- $99 y la revisión del negocio en el teléfono ----------
function phoneScreen() {
  return canvasTex(540, 1100, (g, w, h) => {
    g.fillStyle = "#f6f4fb"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1b1928"; g.font = "600 26px Poppins"; g.fillText("9:41", 34, 46);
    g.fillStyle = "#ffffff"; roundRect(g, 24, 74, w - 48, 64, 32); g.fill();
    g.strokeStyle = "#e3def0"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#8a85a0"; g.font = "600 26px Poppins"; g.fillText("Your business", 70, 116);
    const gr = g.createLinearGradient(0, 160, w, 400); gr.addColorStop(0, "#7b2dff"); gr.addColorStop(1, "#c08bff");
    g.fillStyle = gr; roundRect(g, 24, 160, w - 48, 230, 26); g.fill();
    // tiendita dibujada
    g.fillStyle = "#ffffff"; roundRect(g, w / 2 - 90, 220, 180, 130, 14); g.fill();
    g.fillStyle = "#ff5a1f"; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#ff5a1f"; g.fillRect(w / 2 - 100 + i * 33.3, 205, 33.3, 36); }
    g.fillStyle = "#7b2dff"; g.fillRect(w / 2 - 60, 280, 40, 70);
    g.fillStyle = "#ffd27a"; g.fillRect(w / 2 + 5, 270, 60, 45);
    g.fillStyle = "#1b1928"; g.font = "700 40px Poppins"; g.fillText("Your Business", 34, 450);
    g.fillStyle = "#6b6680"; g.font = "600 24px Poppins"; g.fillText("Local business · Open now", 34, 490);
    g.fillStyle = "#ffb400"; g.font = "700 34px Poppins"; g.fillText("★★★★★", 34, 545);
    g.fillStyle = "#1b1928"; g.font = "700 28px Poppins"; g.fillText("4.9", 230, 543);
    const btn = [["Website", "#7b2dff"], ["Directions", "#12111d"], ["Share", "#12111d"]];
    btn.forEach(([txt, c], i) => {
      const x = 34 + i * 160;
      g.fillStyle = i === 0 ? c : "#ffffff"; roundRect(g, x, 580, 148, 62, 31); g.fill();
      g.strokeStyle = "#d9d3ea"; g.stroke();
      g.fillStyle = i === 0 ? "#ffffff" : c; g.font = "600 22px Poppins"; g.fillText(txt, x + (148 - g.measureText(txt).width) / 2, 619);
    });
    // mapa dibujado
    g.fillStyle = "#e7f0e2"; roundRect(g, 24, 670, w - 48, 220, 22); g.fill();
    g.save(); roundRect(g, 24, 670, w - 48, 220, 22); g.clip();
    g.strokeStyle = "#ffffff"; g.lineWidth = 16;
    for (const [a, b, c, d] of [[24, 760, w, 720], [140, 670, 220, 900], [320, 670, 360, 900], [24, 850, w, 830]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    g.fillStyle = "#b9dcf2"; g.beginPath(); g.ellipse(430, 860, 90, 50, 0.3, 0, Math.PI * 2); g.fill();
    g.restore();
    g.fillStyle = "#7b2dff"; g.beginPath(); g.arc(w / 2, 765, 24, Math.PI, 0); g.lineTo(w / 2, 812); g.closePath(); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(w / 2, 765, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#1b1928"; g.font = "700 26px Poppins"; g.fillText("Reviews", 34, 940);
    for (let i = 0; i < 3; i++) { g.fillStyle = "#dcd6ec"; roundRect(g, 34, 965 + i * 40, 320 + ((i * 97) % 140), 18, 9); g.fill(); }
  });
}
function checkTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#7b2dff"; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 30; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(70, 132); g.lineTo(110, 172); g.lineTo(186, 92); g.stroke();
  });
}

export async function diagnostico(ctx) {
  const { scene, camera } = stage({ top: "#120a2e", bottom: "#3b1784", keyColor: "#fff0d8", key: 2.6, keyPos: [3, 8, 6], rimColor: "#a855f7", rim: 3.0, rimPos: [-5, 4, -4], hemiTop: "#8f6bff", hemiBottom: "#1a0f2e", hemi: 0.5, shadowSize: 6 });
  const floor = at(mesh(G.cyl(9, 9, 0.3, 64), new THREE.MeshStandardMaterial({ color: "#1e1440", roughness: 0.22, metalness: 0.3 })), 0, -0.15, 0); scene.add(floor);
  const ringsM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#a855f7").multiplyScalar(1.6) });
  for (const rr of [2.6, 4.2]) { const rg = at(mesh(new THREE.TorusGeometry(rr, 0.02, 6, 96), ringsM, false), 0, 0.02, 0); rg.rotation.x = Math.PI / 2; scene.add(rg); }
  decoDiag(scene);
  const goldM = new THREE.MeshStandardMaterial({ color: "#ffc533", metalness: 0.85, roughness: 0.3, emissive: "#ff9a1a", emissiveIntensity: 0.24 });
  const sideM = mat("#6a22e8", { r: 0.35, m: 0.4 });
  const price = text3d(ctx.font, "$99", { size: 2.0, depth: 0.7, mat: goldM, side: sideM, bevel: 0.08, bevelSize: 0.05 });
  scene.add(price);
  const shock = mesh(new THREE.TorusGeometry(1, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd27a").multiplyScalar(1.3), transparent: true }), false);
  shock.rotation.x = Math.PI / 2; scene.add(shock);
  const sp = sparkles(40, "#ffe3a0", 0.14, 13); scene.add(sp);
  // Teléfono
  const phone = new THREE.Group(); scene.add(phone);
  phone.add(mesh(G.box(1.55, 3.1, 0.14, 0.18), mat("#15131d", { r: 0.25, m: 0.6 })));
  const scrTex = phoneScreen();
  const scr = at(mesh(new THREE.PlaneGeometry(1.43, 2.92), new THREE.MeshBasicMaterial({ map: scrTex, color: new THREE.Color(0.95, 0.95, 0.95) }), false), 0, 0, 0.075); phone.add(scr);
  // Lupa con aumento real de la pantalla
  const lupa = new THREE.Group(); scene.add(lupa);
  const rimM = mat("#2a1f4a", { r: 0.3, m: 0.6 });
  lupa.add(mesh(new THREE.TorusGeometry(0.5, 0.07, 12, 48), rimM));
  const handle = at(mesh(G.cap(0.07, 0.75, 10), mat(C.purple, { r: 0.4 })), 0.55, -0.62, 0); handle.rotation.z = 0.7; lupa.add(handle);
  const zoomTex = scrTex.clone(); zoomTex.needsUpdate = true;
  const lens = at(mesh(new THREE.CircleGeometry(0.47, 48), new THREE.MeshBasicMaterial({ map: zoomTex, color: new THREE.Color(1.02, 1.0, 1.06) }), false), 0, 0, 0.01); lupa.add(lens);
  const shine = at(mesh(new THREE.CircleGeometry(0.47, 48, 0.6, 1.0), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.18 }), false), 0, 0, 0.02); lupa.add(shine);
  const checks = [0, 1, 2, 3].map(() => { const c = mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ map: checkTex(), transparent: true, color: new THREE.Color(1.3, 1.3, 1.3) }), false); scene.add(c); return c; });
  // Puntos de la pantalla que revisa (v de la textura, 0 arriba) y cuándo.
  const spots = [{ v: 0.25, t: 47.7 }, { v: 0.495, t: 48.35 }, { v: 0.71, t: 49.0 }, { v: 0.89, t: 49.6 }];

  const T = { drop: 45.62, slam: 45.92, up: 46.95 };
  function update(t) {
    const dk = seg(t, T.drop, T.slam, E.in);
    const squash = t > T.slam ? 1 - Math.sin(clamp((t - T.slam) / 0.3) * Math.PI) * 0.18 : 1;
    const uk = seg(t, T.up, T.up + 0.6, E.inOut);
    price.position.set(0, lerp(lerp(9, 1.0, dk), 4.45, uk), lerp(0, -0.6, uk));
    price.scale.set(lerp(1, 0.52, uk) / Math.sqrt(squash), lerp(1, 0.52, uk) * squash, lerp(1, 0.52, uk));
    price.rotation.y = Math.sin(t * 1.3) * 0.12 * (t > T.slam ? 1 : 0);
    price.rotation.x = lerp(-0.4, 0, dk) * (1 - uk);
    const sk = clamp((t - T.slam) / 0.6);
    shock.visible = t > T.slam && sk < 1; shock.position.set(0, 0.05, 0); shock.scale.setScalar(0.5 + E.out(sk) * 5); shock.material.opacity = 1 - sk;
    const ps = sp.geometry.attributes.position;
    sp.userData.seeds.forEach((s, i) => { const k = clamp((t - T.slam - s[3] * 0.2) / 1.0); const a = s[0] * Math.PI * 2; ps.setXYZ(i, Math.cos(a) * (1 + k * 2.6), 0.3 + s[1] * 2.6 * Math.sin(k * Math.PI), Math.sin(a) * (1 + k * 1.5)); });
    ps.needsUpdate = true; sp.material.opacity = t > T.slam ? 1 - clamp((t - T.slam - 0.7) / 0.6) : 0;
    // Teléfono sube
    // El teléfono aparece de pie sobre el piso (sin atravesarlo).
    const pk = seg(t, T.up + 0.15, T.up + 0.8, E.out);
    phone.position.set(0, 1.62, 0.4); phone.scale.setScalar(Math.max(0.001, pk)); phone.rotation.set(0, lerp(1.4, -0.12, pk) + Math.sin(t * 0.9) * 0.04, 0);
    phone.visible = t > T.up + 0.15;
    // Lupa recorre los puntos
    const lk = seg(t, 47.3, 47.6, E.outBack);
    lupa.visible = t > 47.3;
    let v = spots[0].v;
    for (let i = 0; i < spots.length; i++) { if (t > spots[i].t - 0.35) v = i === 0 ? spots[0].v : lerp(spots[i - 1].v, spots[i].v, seg(t, spots[i].t - 0.35, spots[i].t - 0.05, E.inOut)); }
    const lx = lerp(-0.25, 0.15, Math.sin(t * 1.5) * 0.5 + 0.5);
    const pw = new THREE.Vector3(lx, (0.5 - v) * 2.92, 0.075); phone.localToWorld(pw);
    lupa.position.set(lerp(2.4, pw.x, lk), lerp(2.6, pw.y, lk), pw.z + 0.35);
    lupa.rotation.set(0, phone.rotation.y, 0.1);
    lupa.scale.setScalar(Math.max(0.001, lk));
    const z = 0.45;
    zoomTex.repeat.set((0.47 * 2 / 1.43) * z, (0.47 * 2 / 2.92) * z);
    zoomTex.offset.set((lx + 0.715) / 1.43 - zoomTex.repeat.x / 2, 1 - v - zoomTex.repeat.y / 2);
    checks.forEach((c, i) => {
      const s = spots[i]; const k = seg(t, s.t, s.t + 0.3, E.outBack);
      const cp = new THREE.Vector3(0.5, (0.5 - s.v) * 2.92, 0.13); phone.localToWorld(cp);
      c.position.copy(cp); c.rotation.y = phone.rotation.y; c.scale.setScalar(Math.max(0.001, k)); c.visible = k > 0.001;
    });
    // Cámara
    const p = key(t, [[45.4, [0.0, 3.0, 11.4]], [45.9, [0.0, 2.6, 10.6], E.in], [46.9, [0.3, 2.3, 9.8], E.inOutSine], [47.6, [0.5, 2.5, 6.6], E.inOut], [50.6, [-0.3, 2.3, 5.6], E.inOutSine]]);
    const tg = key(t, [[45.4, [0, 2.4, 0]], [45.9, [0, -0.25, 0], E.in], [46.9, [0, 2.2, 0], E.inOutSine], [47.6, [0, 2.6, 0.3], E.inOut], [50.6, [0, 2.4, 0.3], E.inOutSine]]);
    const [sx, sy] = shake(t, T.slam, 0.16, 0.5);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]); camera.lookAt(...tg);
    camera.fov = key(t, [[45.4, 48], [47.6, 50]]);
    camera.updateProjectionMatrix();
  }
  return { scene, camera, update, bloom: 0.6, envI: 0.7, tilt: 0.5 };
}
