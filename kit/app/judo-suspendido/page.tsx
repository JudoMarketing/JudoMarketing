/**
 * Judo Site Kit: página de suspensión (Junior, 10 dic 2026: «al website que
 * corresponda ponle un aviso que diga "temporalmente fuera de servicio" en
 * inglés»).
 * Las dos imágenes viven en www.judomarketing.net (horizontal para
 * computadoras, vertical para teléfonos): si cambian, se cambian allá y no hay
 * que volver a publicar cada sitio.
 * Autocontenida: estilos inline para funcionar en cualquier proyecto.
 * src/lib/sitios.ts (tieneKit) reconoce esta página por «Temporarily out of
 * service»; no quites esa frase.
 */

export const metadata = {
  title: "Temporarily out of service",
  robots: { index: false, follow: false },
};

const IMG = "https://www.judomarketing.net/fuera-de-servicio";

export default function JudoSuspendidoPage() {
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        margin: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0b0712",
        overflow: "hidden",
      }}
    >
      <h1
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          whiteSpace: "nowrap",
        }}
      >
        Temporarily out of service
      </h1>
      <picture style={{ display: "block", width: "100%", height: "100%" }}>
        <source media="(orientation: portrait)" srcSet={`${IMG}/vertical.webp`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${IMG}/horizontal.webp`}
          alt="Temporarily out of service"
          style={{ display: "block", width: "100%", height: "100%", objectFit: "contain" }}
        />
      </picture>
    </main>
  );
}
