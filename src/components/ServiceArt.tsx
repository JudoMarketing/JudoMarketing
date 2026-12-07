import Image from "next/image";

/**
 * La ilustración de los servicios.
 *
 * Tiene un trabajo: explicar el servicio sin que haya que leer. Un párrafo
 * menos por cada dibujo que se entienda. Los archivos viven en
 * public/servicios.
 *
 * Se guardan recortadas al contenido y a 1200 de ancho, que es de sobra para
 * el tamaño más grande en que se muestran; Next/Image sirve la medida que haga
 * falta en cada pantalla.
 */

/**
 * `prioridad` va solo en la que aparece antes de bajar la página: si se le
 * pone a todas, compiten entre sí y no acelera ninguna.
 */
/**
 * Desvanecido opcional para un render que venga sobre fondo opaco: una
 * máscara radial funde sus orillas con el fondo del sitio. Hoy ninguna lo
 * usa (la de Websites es PNG transparente), pero quitarle el fondo a mano a un
 * render deja manchas, así que esto se queda por si llega otro sobre negro.
 */
const DESVANECIDO = "radial-gradient(ellipse 56% 56% at 50% 50%, #000 58%, transparent 100%)";

function Ilustracion({
  src,
  alto,
  className,
  prioridad = false,
  desvanecer = false,
}: {
  src: string;
  alto: number;
  className: string;
  prioridad?: boolean;
  desvanecer?: boolean;
}) {
  const mascara = desvanecer
    ? { maskImage: DESVANECIDO, WebkitMaskImage: DESVANECIDO }
    : undefined;
  // La imagen toma el ancho que le dé su alto (w-auto) en vez de estirar su
  // caja al ancho del contenedor: así la máscara se aplica sobre la imagen de
  // verdad y no sobre una caja con bandas vacías a los lados, donde los bordes
  // del render quedaban a la vista.
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <Image
        src={src}
        alt=""
        width={1200}
        height={alto}
        priority={prioridad}
        sizes="(max-width: 768px) 90vw, 560px"
        className="h-full w-auto max-w-full object-contain"
        style={mascara}
      />
    </div>
  );
}

/** Websites: la mascota con el panel de control en la mano. */
export function ArteWebsites({ className = "" }: { className?: string }) {
  return (
    <Ilustracion src="/servicios/websites.png" alto={686} className={className} prioridad />
  );
}

/**
 * App development & Automations: el asistente contestando y agendando, con el
 * reloj del 24/7 y el engranaje de lo que corre solo. Es la primera versión
 * del dibujo de los asistentes (agosto de 2026, sin el nombre de ningún
 * producto), recortada al contenido. Transparente de origen.
 */
export function ArteApps({ className = "" }: { className?: string }) {
  return <Ilustracion src="/servicios/apps-automatizaciones.png" alto={592} className={className} />;
}

/**
 * Paid Ads: el anuncio en el teléfono, saliendo a las redes, y los números
 * que se miden. Es la primera versión del dibujo de publicidad (agosto de
 * 2026, sin el nombre de JuditoADS), recortada al contenido. Transparente de
 * origen.
 */
export function ArteAnuncios({ className = "" }: { className?: string }) {
  return <Ilustracion src="/servicios/anuncios.png" alto={547} className={className} />;
}
