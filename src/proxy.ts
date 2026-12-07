import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

// Next.js 16 cambió el nombre: lo que antes era src/middleware.ts ahora es
// src/proxy.ts (al mismo nivel que la carpeta app; puesto en la raíz no da
// error, simplemente nunca corre) y la función se exporta como `proxy`. Corre
// en Node.js, no en Edge.

/**
 * Kill switch universal de service workers: la única protección contra el
 * service worker del sitio viejo de Wix.
 *
 * Ese service worker se queda instalado en el navegador de quien visitó el
 * sitio viejo y le sirve el HTML de antes desde su caché. Pero el navegador
 * igual revisa, en cada visita, si hay versión nueva del archivo del service
 * worker, y esa revisión siempre va a la red con la cabecera
 * `Sec-Fetch-Dest: serviceworker` (o la vieja `Service-Worker: script`). Da
 * igual en qué ruta lo haya registrado Wix: respondemos siempre con este
 * archivo, que se instala, borra los cachés, se desregistra y recarga la
 * pestaña. Así no dependemos de adivinar el nombre del archivo.
 *
 * Hasta el 7 de diciembre de 2026 había cuatro capas (esta, los archivos
 * public/sw.js y compañía, sus cabeceras en next.config.ts, y el componente
 * ServiceWorkerPurge más /reparar). Esta las cubre a todas: el proxy
 * corre antes que los archivos de public, así que esos archivos nunca le
 * llegaban al navegador en una revisión del service worker.
 */
const KILL_SWITCH = `self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",(e)=>{e.waitUntil((async()=>{
try{const k=await caches.keys();await Promise.all(k.map((x)=>caches.delete(x)))}catch{}
try{await self.registration.unregister()}catch{}
try{const w=await self.clients.matchAll({type:"window"});for(const c of w)c.navigate(c.url)}catch{}
})())});
self.addEventListener("fetch",()=>{});`;

function esPeticionDeServiceWorker(request: NextRequest) {
  return (
    request.headers.get("sec-fetch-dest") === "serviceworker" ||
    request.headers.get("service-worker") === "script"
  );
}

export function proxy(request: NextRequest) {
  if (esPeticionDeServiceWorker(request)) {
    return new NextResponse(KILL_SWITCH, {
      headers: {
        "content-type": "application/javascript; charset=utf-8",
        "cache-control": "no-store, max-age=0, must-revalidate",
        "service-worker-allowed": "/",
      },
    });
  }

  // Archivos con extension (imagenes, pdf, js sueltos): van directo a estatico.
  if (/\.[^/]+$/.test(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  return intlMiddleware(request);
}

export const config = {
  // Dejamos pasar los .js/.png sueltos para poder atrapar el service worker
  // viejo; api, _next y _vercel siguen fuera. juditoads y juditos también:
  // son otras apps (rewrites en next.config.ts) y el proxy de idiomas
  // no debe tocarlas — si las toca, /juditos acaba redirigido a /es/juditos
  // y la app no carga.
  // judimental es el landing de promoción, con su propio layout y sin idiomas.
  matcher: "/((?!api|trpc|juditoads|juditos|judimental|_next|_vercel).*)",
};
