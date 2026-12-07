import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

// Versión del caché de build: 2026-11-25e. Cambiar esta línea invalida todo el
// caché de webpack que Vercel restaura entre builds (next.config.ts es una
// dependencia del build). Hace falta cuando una página nueva trae clases de
// Tailwind y producción sale con el CSS viejo: cambiar globals.css no bastó.

// Rutas donde el sitio viejo de Wix pudo registrar un service worker. Servimos
// ahi nuestro kill switch y le prohibimos al navegador cachearlo, para que en
// su proxima revision se instale y se autodestruya.
const SW_PATHS = [
  "/service-worker.js",
  "/sw.js",
  "/serviceworker.js",
  "/firebase-messaging-sw.js",
  "/wix-sw.js",
];

const nextConfig: NextConfig = {
  // Sin la cabecera X-Powered-By: no hay por qué anunciar el framework.
  poweredByHeader: false,
  images: {
    // Capturas del home de los websites del portafolio
    remotePatterns: [{ protocol: "https", hostname: "image.thum.io" }],
    // Una hora, no un día. El servicio de capturas contesta con un dibujo de
    // "cargando" la primera vez que le piden una dirección nueva, y con un día
    // de guardado ese dibujo se quedaba de portada hasta el otro día. Una hora
    // deja que se arregle solo, y sigue siendo tiempo de sobra para que el
    // visitante nunca espere a que saquen la foto.
    minimumCacheTTL: 3600,
  },
  // JuditoADS vive como app aparte (repo Judito-Ads) pero se sirve bajo
  // judomarketing.net/juditoads. JUDITOADS_URL es la URL del deploy de esa
  // app en Vercel (ej: https://judito-ads.vercel.app); sin la variable, la
  // ruta simplemente no existe y el sitio no se ve afectado.
  // Juditos (los asistentes de IA, repo AI-Assistants) sigue el mismo patrón:
  // app aparte con su propia base de datos, servida bajo /juditos. Igual que
  // arriba, sin JUDITOS_URL la ruta no existe y el sitio no se ve afectado.
  async rewrites() {
    const juditoads = process.env.JUDITOADS_URL;
    const juditos = process.env.JUDITOS_URL;
    const reglas = [];

    if (juditoads) {
      reglas.push(
        { source: "/juditoads", destination: `${juditoads}/juditoads` },
        { source: "/juditoads/:path*", destination: `${juditoads}/juditoads/:path*` },
      );
    }

    if (juditos) {
      reglas.push(
        { source: "/juditos", destination: `${juditos}/juditos` },
        { source: "/juditos/:path*", destination: `${juditos}/juditos/:path*` },
      );
    }

    return reglas;
  },

  // Las direcciones viejas del portafolio, por si Google alcanzó a verlas
  async redirects() {
    return [
      // El QR de las tarjetas de presentación (docs/tarjetas). Corto para que
      // el código salga grande y fácil de leer, medido en Analytics como
      // tarjeta, y temporal a propósito: si un día el QR debe llevar a otra
      // página, se cambia aquí sin reimprimir ninguna tarjeta.
      {
        source: "/card",
        destination: "/showcase?utm_source=business_card&utm_medium=print&utm_campaign=junior_osorio",
        permanent: false,
      },
      // El acceso ahora es de los clientes de JuditoADS; el portal de
      // vendedores se retiró. Las direcciones viejas llevan al portal nuevo.
      { source: "/login", destination: "/juditoads/login", permanent: false },
      { source: "/es/login", destination: "/juditoads/login", permanent: false },
      { source: "/register", destination: "/juditoads/registro", permanent: false },
      { source: "/es/registro", destination: "/juditoads/registro", permanent: false },
      { source: "/es/register", destination: "/juditoads/registro", permanent: false },
      { source: "/portal", destination: "/juditoads/app", permanent: false },
      { source: "/es/portal", destination: "/juditoads/app", permanent: false },
      { source: "/forgot", destination: "/juditoads/login", permanent: false },
      { source: "/es/recuperar", destination: "/juditoads/login", permanent: false },
      { source: "/reset", destination: "/juditoads/login", permanent: false },
      { source: "/es/reset", destination: "/juditoads/login", permanent: false },

      { source: "/portfolio", destination: "/showcase", permanent: true },
      { source: "/es/portafolio", destination: "/es/showcase", permanent: true },
      { source: "/es/portfolio", destination: "/es/showcase", permanent: true },
      { source: "/es/datos", destination: "/es/intake", permanent: true },

      // Direcciones del sitio anterior (Wix) que Google todavía tiene en su
      // índice en septiembre de 2026. Cada una lleva a lo que la reemplaza,
      // de forma permanente, para que Google pase el valor y deje de mostrar
      // páginas que ya no existen.
      { source: "/contact-judo", destination: "/contact", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/about-us", destination: "/about", permanent: true },
      { source: "/home", destination: "/", permanent: true },
      { source: "/web-design", destination: "/services", permanent: true },
      { source: "/social-media-marketing", destination: "/juditoads", permanent: true },
      { source: "/ai-marketing", destination: "/juditos", permanent: true },
      { source: "/pricing", destination: "/services", permanent: true },
      { source: "/blog", destination: "/", permanent: true },
      { source: "/blog/:path*", destination: "/", permanent: true },
    ];
  },

  async headers() {
    return [
      // Cabeceras de seguridad para todo el sitio. La CSP lleva solo las
      // reglas que no tocan scripts ni estilos (nadie nos enmarca, no se
      // cambia la base de los enlaces, nada de plugins, todo por HTTPS): el
      // sitio carga Stripe, Turnstile, Meta y Google, y una lista de orígenes
      // hay que probarla en modo reporte antes de imponerla.
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests" },
        ],
      },
      // Los PDFs no pueden llevar <link rel="canonical">, y Google marcó la
      // política en PDF como "duplicado sin canonical" de /legal, que dice lo
      // mismo en HTML. Un PDF sí puede decirlo por cabecera. El contrato no
      // tiene versión HTML que lo represente: no se indexa y listo.
      {
        source: "/legal/Service_Policy_and_Terms.pdf",
        headers: [
          { key: "Link", value: '<https://www.judomarketing.net/legal>; rel="canonical"' },
        ],
      },
      {
        source: "/legal/Acuerdo_de_Servicio_Cliente.pdf",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      ...SW_PATHS.map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      })),
    ];
  },
};

export default withNextIntl(nextConfig);
