/**
 * El paquete de documentos que el cliente lee y firma desde un solo enlace
 * (/es/firmar y /sign; Junior, 27 de diciembre de 2026; docs/FIRMAR.md).
 *
 * Orden: 1) la Política de Servicio (src/content/service-policy.ts), 2) el
 * contrato de servicio, 3) el acuerdo de acceso como administradores y
 * protección de la base de datos, y 4) el BAA de HIPAA, que solo sale si el
 * cliente marca que su website recibe información de salud.
 *
 * Este archivo ES la versión maestra de los documentos 2, 3 y 4. Lo que el
 * cliente firma se guarda copiado en su fila (con su huella SHA-256): cambiar
 * el texto aquí no cambia lo ya firmado. Si cambia el texto, cambia VERSION.
 *
 * Ojo: esto lo escribió una IA con criterio, no un abogado. Que un abogado de
 * Florida lo lea, sobre todo el BAA. El BAA sigue los puntos que exige
 * 45 CFR 164.504(e) y 164.314(a). La firma de Junior va puesta, como en todos,
 * pero el BAA entra en vigor cuando él ACTIVA HIPAA en el portal: antes, el
 * sitio tiene que estar en proveedores con BAA (docs/FIRMAR.md, «HIPAA»).
 */

import { PRECIO_HOSTING } from "@/lib/pricing";
import { policyContent } from "@/content/service-policy";

export const VERSION_PAQUETE = "2026-12-27b";

/** Quien firma por Judo Marketing. Su firma va siempre puesta (Junior, 27 dic 2026). */
export const FIRMANTE_PAQUETE = { nombre: "Junior Osorio", cargo: "Director · Judo Marketing", correo: "admin@judomarketing.net" };

export type Idioma = "es" | "en";
export type DocId = "politica" | "contrato" | "acceso" | "baa";
export type Seccion = { titulo: string; parrafos: string[] };

export type DocumentoFirmable = {
  id: DocId;
  titulo: string;
  /** Una línea: qué es. */
  sub: string;
  /** Lo que está firmando, en corto. Se enseña antes de la firma. */
  resumen: string[];
  secciones: Seccion[];
};

/** Lo que Junior fija al crear un enlace para un cliente. Todo es opcional. */
export type Terminos = {
  plan: string | null;
  precioMensual: number | null;
  cuotaInicio: number | null;
  /** «libre» = sin plazo mínimo · «12» = doce meses. null = según el plan. */
  plazo: "libre" | "12" | null;
  nota: string | null;
};

export const SIN_TERMINOS: Terminos = { plan: null, precioMensual: null, cuotaInicio: null, plazo: null, nota: null };

export type DatosPaquete = {
  codigo: string;
  empresa: string;
  nombre: string;
  cargo: string;
  correo: string;
  telefono: string | null;
  website: string | null;
  hipaa: boolean;
  terminos: Terminos;
};

const DIRECCION = "66 W Flagler St Suite 900 PMB 11674, Miami, FL 33130";
const CORREO = "admin@judomarketing.net";

const dinero = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })} USD`;

/* ── 2. El contrato ────────────────────────────────────────────────── */

function precioEs(t: Terminos): string {
  if (t.precioMensual === null)
    return "El plan y el precio son los que el Cliente aprobó por escrito: la propuesta, el borrador aprobado, la factura o el enlace de pago de Judo Marketing. Ese documento forma parte de este contrato.";
  const cuota = t.cuotaInicio === null ? "" : t.cuotaInicio > 0 ? ` Además, una cuota de inicio de ${dinero(t.cuotaInicio)}, una sola vez, con el primer pago.` : " Sin cuota de inicio.";
  return `El plan es ${t.plan ?? "el acordado"}, por ${dinero(t.precioMensual)} al mes.${cuota}${t.nota ? ` ${t.nota}` : ""}`;
}

function precioEn(t: Terminos): string {
  if (t.precioMensual === null)
    return "The plan and price are the ones the Client approved in writing: the proposal, the approved draft, the invoice or the Judo Marketing payment link. That document is part of this contract.";
  const cuota = t.cuotaInicio === null ? "" : t.cuotaInicio > 0 ? ` Plus a one-time setup fee of ${dinero(t.cuotaInicio)}, with the first payment.` : " No setup fee.";
  return `The plan is ${t.plan ?? "the agreed plan"}, at ${dinero(t.precioMensual)} per month.${cuota}${t.nota ? ` ${t.nota}` : ""}`;
}

const PLAZO_ES = {
  libre: "Este plan no tiene plazo mínimo: sigue mes a mes mientras el Cliente pague.",
  "12": "El plazo inicial es de doce (12) meses. Después sigue mes a mes, al mismo precio, hasta que una de las partes lo termine. El Cliente puede cancelar antes sin multa; lo que cambia es la entrega del código (sección 5).",
  segun: "Si el plan aprobado es de una sola página (landing page o página de citas), no tiene plazo mínimo. En los demás planes de website y apps, el plazo inicial es de doce (12) meses y después sigue mes a mes al mismo precio, salvo que la propuesta aprobada diga otra cosa.",
};
const PLAZO_EN = {
  libre: "This plan has no minimum term: it continues month to month for as long as the Client pays.",
  "12": "The initial term is twelve (12) months. After that it continues month to month, at the same price, until either party ends it. The Client may cancel earlier with no penalty; what changes is delivery of the code (section 5).",
  segun: "If the approved plan is a single page (landing page or booking page), there is no minimum term. For all other website and app plans, the initial term is twelve (12) months and then month to month at the same price, unless the approved proposal says otherwise.",
};

function contratoEs(d: DatosPaquete): DocumentoFirmable {
  const t = d.terminos;
  return {
    id: "contrato",
    titulo: "Contrato de servicio",
    sub: `Entre ${d.empresa} y Judo Marketing`,
    resumen: [
      "Judo Marketing te diseña, publica, aloja y mantiene tu website o app por una cuota mensual.",
      t.precioMensual === null ? "El precio es el que ya aprobaste por escrito en tu propuesta, factura o enlace de pago." : `Pagas ${dinero(t.precioMensual)} al mes${t.cuotaInicio ? `, más ${dinero(t.cuotaInicio)} de inicio una sola vez` : t.cuotaInicio === 0 ? ", sin cuota de inicio" : ""}.`,
      "Puedes cancelar cuando quieras, sin multas. Al cancelar, el website se desactiva y lo ya pagado no se devuelve.",
      "Tu marca, tus fotos, tus textos y tus datos son tuyos siempre. El código pasa a ser tuyo al cumplir y pagar 12 meses.",
      "Si no entregamos en 30 días desde que nos diste todo, puedes pedir de vuelta tu primer pago.",
      "No prometemos ventas ni posiciones en Google, y nuestra responsabilidad tiene un límite.",
    ],
    secciones: [
      {
        titulo: "1. Las partes",
        parrafos: [
          `Este contrato es entre Judo Marketing, con domicilio en ${DIRECCION} («Judo Marketing»), y ${d.empresa}, representada por ${d.nombre}, ${d.cargo}, correo ${d.correo} (el «Cliente»). ${d.website ? `Proyecto: ${d.website}. ` : ""}Código del expediente: ${d.codigo}.`,
          "Quien firma declara que tiene autoridad para obligar a la empresa que nombra.",
        ],
      },
      {
        titulo: "2. Qué hace Judo Marketing",
        parrafos: [
          "Incluye. El diseño y la construcción del website o la aplicación aprobada; el alojamiento; el certificado de seguridad (https); las copias de seguridad; las actualizaciones de seguridad; el soporte; y los cambios menores del plan, como textos, precios, fotos y enlaces. Los planes que lo digan incluyen también un portal de administración para el Cliente.",
          "No incluye. Rediseños, páginas o funciones nuevas, integraciones que no estén en el plan, campañas de publicidad, el presupuesto de anuncios ni contenido que haya que producir desde cero. Eso se cotiza aparte y no se empieza sin la aprobación del Cliente.",
          "Aprobación. Judo Marketing muestra el trabajo al Cliente antes de publicarlo. Publicarlo o pagarlo después de verlo cuenta como aprobación.",
        ],
      },
      {
        titulo: "3. Precio y pagos",
        parrafos: [
          `Plan y precio. ${precioEs(t)}`,
          "Cómo se paga. La cuota mensual se paga por adelantado, con tarjeta, por el procesador de pagos de Judo Marketing (Stripe) o por otro medio acordado por escrito. Los precios no incluyen los impuestos que la ley exija.",
          "Autorización de cobro. El Cliente autoriza el cobro automático de la cuota cada mes hasta que cancele.",
          "Sin recargos. Judo Marketing no cobra intereses de mora ni multas por atraso. Si un pago no llega, se manda la factura, un recordatorio y un aviso de corte; pasados siete (7) días de gracia, el servicio se suspende y el website muestra una página neutral de «temporalmente deshabilitado», que el Cliente autoriza. Al ponerse al día, se reactiva sin costo.",
          "Cambios de precio. Cualquier cambio de precio se avisa por escrito con treinta (30) días de anticipación. Dentro de un plazo de doce meses, el precio no sube.",
        ],
      },
      {
        titulo: "4. Plazo, cancelación y garantía",
        parrafos: [
          `Plazo. ${t.plazo ? PLAZO_ES[t.plazo] : PLAZO_ES.segun}`,
          `Cancelación. El Cliente puede cancelar cuando quiera escribiendo a ${CORREO}. No hay multa. Al cancelar no se cobra el mes siguiente, el website se desactiva y lo ya pagado no se devuelve.`,
          "Garantía de entrega de 30 días. Si el proyecto inicial no está entregado dentro de los treinta (30) días siguientes a que el Cliente entregó todos los materiales, accesos y aprobaciones, el Cliente puede pedir la devolución completa de su primer pago, incluida la cuota de inicio si la pagó. El plazo se detiene cada día que Judo Marketing esté esperando algo del Cliente.",
          "Terminación por Judo Marketing. Judo Marketing puede terminar el contrato con treinta (30) días de aviso una vez cumplido el plazo inicial; de inmediato si el Cliente usa el servicio para algo ilegal o incumple de forma grave; y después de sesenta (60) días de suspensión por falta de pago.",
          "Al terminar. Los datos del Cliente quedan disponibles para exportarlos durante treinta (30) días y después se eliminan, salvo lo que la ley obligue a conservar.",
        ],
      },
      {
        titulo: "5. De quién es cada cosa",
        parrafos: [
          "Del Cliente, siempre. Su marca, sus logotipos, textos, fotos y videos, su lista de clientes y toda la información de su negocio. Judo Marketing los usa solo para construir y operar el servicio.",
          "Del Cliente, a los doce meses. Durante los primeros doce (12) meses, el código, el diseño y la configuración son de Judo Marketing. Con doce meses pagados y la cuenta al día, el Cliente puede pedir por escrito el código, una copia de su base de datos y el traspaso del dominio; Judo Marketing lo entrega dentro de los treinta (30) días siguientes. Las herramientas y componentes propios de Judo Marketing que estén dentro del código se entregan con licencia de uso permanente, sin derecho a revenderlos.",
          "El dominio. En los planes de una sola página, el dominio se registra a nombre del Cliente desde el primer día. En los demás planes, si lo registra Judo Marketing, se traspasa junto con el código. Un dominio que el Cliente ya tenía sigue siendo suyo.",
          `Solo alojamiento. Después de los doce meses, el Cliente también puede quedarse solo con el alojamiento por ${dinero(PRECIO_HOSTING)} al mes, sin cambios de diseño ni de contenido, para el consumo normal de un negocio pequeño o mediano.`,
          "Crédito y portafolio. Mientras Judo Marketing aloje el website, este lleva al pie un crédito discreto de Judo Marketing con enlace. Judo Marketing puede mostrar el trabajo público en su portafolio, salvo que el Cliente pida por escrito que no.",
        ],
      },
      {
        titulo: "6. Lo que le toca al Cliente",
        parrafos: [
          "Entregar a tiempo los materiales, accesos y aprobaciones que el proyecto necesite.",
          "Responder por que su contenido, precios, ofertas, testimonios y reseñas sean verdaderos y legales, y por sus propias licencias, permisos, impuestos y seguros.",
          "Tener su propia política de privacidad y los consentimientos que la ley le pida para los datos que recoge de sus clientes.",
          "No usar el servicio para actividades ilegales o engañosas, reseñas falsas, correo no solicitado ni contenido que infrinja derechos de otros.",
        ],
      },
      {
        titulo: "7. Acceso, seguridad y datos",
        parrafos: [
          "Acceso y base de datos. El Cliente autoriza a Judo Marketing a entrar como administrador a su website para arreglos, mantenimiento y chequeos de salud, y Judo Marketing protege su base de datos. Las reglas están en el Acuerdo de acceso y protección de datos, que se firma junto con este contrato.",
          d.hipaa
            ? "Información de salud (HIPAA). El Cliente declaró que su website recibirá información de salud protegida (PHI). Por eso firma también el Acuerdo de Asociado de Negocio (BAA). El website no recibirá PHI hasta que Judo Marketing confirme por escrito que el sitio está en su configuración para HIPAA, que puede tener un costo adicional acordado antes por escrito."
            : "Información de salud (HIPAA). El Cliente declaró que su website NO recibirá información de salud protegida (PHI), como diagnósticos, tratamientos o datos de pacientes. Si eso cambia, avisará por escrito antes y firmará un Acuerdo de Asociado de Negocio (BAA). Hasta entonces, el Cliente no pedirá ni enviará PHI por el website, el correo o el chat, y Judo Marketing puede eliminar la que reciba.",
          "Datos de pago. Los pagos con tarjeta los procesa un proveedor certificado. Judo Marketing no guarda números de tarjeta completos.",
        ],
      },
      {
        titulo: "8. Servicios de terceros",
        parrafos: [
          "El servicio depende de otras empresas: alojamiento, base de datos, correo, registradores de dominio, procesadores de pago, Google y Meta, entre otras. Judo Marketing elige proveedores serios y hace lo razonable para restablecer el servicio cuanto antes, pero no controla sus caídas, precios, reglas ni decisiones. No se garantiza que el website esté disponible el cien por ciento del tiempo.",
        ],
      },
      {
        titulo: "9. Garantías y límite de responsabilidad",
        parrafos: [
          "Sin resultados garantizados. Judo Marketing hace el trabajo con calidad profesional, pero no garantiza ventas, visitas, clientes, posiciones en buscadores ni aprobaciones de otras plataformas.",
          "Límite. La responsabilidad total de Judo Marketing por cualquier causa relacionada con este contrato no supera lo que el Cliente le pagó en los doce (12) meses anteriores al hecho. Judo Marketing no responde por ganancias perdidas ni por daños indirectos. Nada de esto limita lo que la ley no permite limitar.",
          "Indemnidad. El Cliente mantendrá indemne a Judo Marketing frente a reclamos, multas y costos razonables que vengan del contenido, los productos o las promesas del Cliente, de su relación con sus propios clientes o de su incumplimiento de la ley.",
        ],
      },
      {
        titulo: "10. Reglas generales",
        parrafos: [
          "Documentos. Este contrato, la propuesta aprobada, el Acuerdo de acceso y protección de datos, el BAA si se firmó y la Política de Servicio son el acuerdo completo. Si se contradicen: en información de salud manda el BAA; en lo demás, este contrato manda sobre la Política de Servicio.",
          `Avisos. Las solicitudes formales se hacen por escrito: al Cliente, a ${d.correo}; a Judo Marketing, a ${CORREO}.`,
          "Ley y disputas. Se rige por las leyes del Estado de Florida. Antes de demandar, las partes intentarán resolverlo de buena fe durante treinta (30) días. Los tribunales competentes son los del condado de Miami-Dade, Florida.",
          "Firma electrónica. Las partes aceptan firmar por medios electrónicos. Las firmas de este expediente, con nombre, fecha, hora y dirección IP, valen igual que una firma en papel conforme a la ley federal E-SIGN y a la ley de Florida.",
          "Cuándo empieza. Este contrato obliga a las dos partes desde que el Cliente lo firma y Judo Marketing recibe el primer pago o empieza el trabajo aprobado, lo que ocurra primero.",
          "Cambios e idioma. Solo se cambia por escrito y con la aceptación de las dos partes. Si una cláusula no vale, las demás siguen en pie. Vale la versión en el idioma en que se firmó.",
        ],
      },
    ],
  };
}

function contratoEn(d: DatosPaquete): DocumentoFirmable {
  const t = d.terminos;
  return {
    id: "contrato",
    titulo: "Service agreement",
    sub: `Between ${d.empresa} and Judo Marketing`,
    resumen: [
      "Judo Marketing designs, publishes, hosts and maintains your website or app for a monthly fee.",
      t.precioMensual === null ? "The price is the one you already approved in writing in your proposal, invoice or payment link." : `You pay ${dinero(t.precioMensual)} per month${t.cuotaInicio ? `, plus a one-time ${dinero(t.cuotaInicio)} setup fee` : t.cuotaInicio === 0 ? ", with no setup fee" : ""}.`,
      "You can cancel any time, with no penalty. When you cancel, the website is turned off and what you already paid is not refunded.",
      "Your brand, photos, text and data are always yours. The code becomes yours after 12 paid months.",
      "If we don't deliver within 30 days of getting everything from you, you can ask for your first payment back.",
      "We don't promise sales or Google rankings, and our liability has a limit.",
    ],
    secciones: [
      {
        titulo: "1. The parties",
        parrafos: [
          `This agreement is between Judo Marketing, located at ${DIRECCION} ("Judo Marketing"), and ${d.empresa}, represented by ${d.nombre}, ${d.cargo}, email ${d.correo} (the "Client"). ${d.website ? `Project: ${d.website}. ` : ""}File code: ${d.codigo}.`,
          "The person signing states that they have authority to bind the company they name.",
        ],
      },
      {
        titulo: "2. What Judo Marketing does",
        parrafos: [
          "Included. Design and construction of the approved website or application; hosting; the security certificate (https); backups; security updates; support; and the plan's minor changes, such as text, prices, photos and links. Plans that say so also include an admin portal for the Client.",
          "Not included. Redesigns, new pages or features, integrations not in the plan, advertising campaigns, the advertising budget, or content that has to be produced from scratch. Those are quoted separately and never started without the Client's approval.",
          "Approval. Judo Marketing shows the work to the Client before publishing it. Publishing it or paying for it after seeing it counts as approval.",
        ],
      },
      {
        titulo: "3. Price and payments",
        parrafos: [
          `Plan and price. ${precioEn(t)}`,
          "How it is paid. The monthly fee is paid in advance, by card, through Judo Marketing's payment processor (Stripe) or another method agreed in writing. Prices do not include taxes required by law.",
          "Charge authorization. The Client authorizes the automatic monthly charge until the Client cancels.",
          "No late fees. Judo Marketing does not charge interest or late penalties. If a payment does not arrive, we send the invoice, a reminder and a shut-off notice; after a seven (7) day grace period the service is suspended and the website shows a neutral \"temporarily out of service\" page, which the Client authorizes. Once the account is current, it is turned back on at no cost.",
          "Price changes. Any price change is announced in writing thirty (30) days in advance. Within a twelve-month term, the price does not go up.",
        ],
      },
      {
        titulo: "4. Term, cancellation and guarantee",
        parrafos: [
          `Term. ${t.plazo ? PLAZO_EN[t.plazo] : PLAZO_EN.segun}`,
          `Cancellation. The Client may cancel at any time by writing to ${CORREO}. There is no penalty. After canceling, the next month is not charged, the website is turned off and amounts already paid are not refunded.`,
          "30-day delivery guarantee. If the initial project is not delivered within thirty (30) days after the Client provided all materials, access and approvals, the Client may request a full refund of the first payment, including the setup fee if one was paid. The clock stops each day Judo Marketing is waiting for something from the Client.",
          "Termination by Judo Marketing. Judo Marketing may end this agreement with thirty (30) days' notice once the initial term is complete; immediately if the Client uses the service for something illegal or materially breaches it; and after sixty (60) days of suspension for non-payment.",
          "After it ends. The Client's data stays available for export for thirty (30) days and is then deleted, except what the law requires us to keep.",
        ],
      },
      {
        titulo: "5. Who owns what",
        parrafos: [
          "Always the Client's. Its brand, logos, text, photos and videos, its customer list and all of its business information. Judo Marketing uses them only to build and run the service.",
          "The Client's after twelve months. During the first twelve (12) months, the code, design and configuration belong to Judo Marketing. With twelve months paid and the account current, the Client may request in writing the code, a copy of its database and transfer of the domain; Judo Marketing delivers them within thirty (30) days. Judo Marketing's own tools and components inside the code are delivered with a permanent license to use them, without the right to resell them.",
          "The domain. On single-page plans, the domain is registered in the Client's name from day one. On other plans, if Judo Marketing registers it, it is transferred together with the code. A domain the Client already had remains the Client's.",
          `Hosting only. After the twelve months, the Client may also keep hosting only for ${dinero(PRECIO_HOSTING)} per month, with no design or content changes, for the normal usage of a small or medium business.`,
          "Credit and portfolio. While Judo Marketing hosts the website, it carries a discreet Judo Marketing credit with a link in the footer. Judo Marketing may show public work in its portfolio unless the Client asks in writing not to.",
        ],
      },
      {
        titulo: "6. What the Client does",
        parrafos: [
          "Provides on time the materials, access and approvals the project needs.",
          "Is responsible for its content, prices, offers, testimonials and reviews being truthful and legal, and for its own licenses, permits, taxes and insurance.",
          "Has its own privacy policy and the consents the law requires for the data it collects from its customers.",
          "Does not use the service for illegal or deceptive activity, fake reviews, unsolicited email or content that infringes the rights of others.",
        ],
      },
      {
        titulo: "7. Access, security and data",
        parrafos: [
          "Access and database. The Client authorizes Judo Marketing to enter its website as an administrator for repairs, maintenance and health checks, and Judo Marketing protects its database. The rules are in the Access and data protection agreement, signed together with this agreement.",
          d.hipaa
            ? "Health information (HIPAA). The Client stated that its website will receive protected health information (PHI). For that reason it also signs the Business Associate Agreement (BAA). The website will not receive PHI until Judo Marketing confirms in writing that the site is in its HIPAA configuration, which may carry an additional cost agreed beforehand in writing."
            : "Health information (HIPAA). The Client stated that its website will NOT receive protected health information (PHI), such as diagnoses, treatments or patient data. If that changes, the Client will give written notice first and sign a Business Associate Agreement (BAA). Until then, the Client will not request or send PHI through the website, email or chat, and Judo Marketing may delete any it receives.",
          "Payment data. Card payments are processed by a certified provider. Judo Marketing does not store full card numbers.",
        ],
      },
      {
        titulo: "8. Third-party services",
        parrafos: [
          "The service depends on other companies: hosting, database, email, domain registrars, payment processors, Google and Meta, among others. Judo Marketing chooses reputable providers and makes reasonable efforts to restore the service as soon as possible, but does not control their outages, prices, rules or decisions. We do not guarantee that the website will be available one hundred percent of the time.",
        ],
      },
      {
        titulo: "9. Warranties and limit of liability",
        parrafos: [
          "No guaranteed results. Judo Marketing does the work with professional quality, but does not guarantee sales, traffic, customers, search rankings or approvals from other platforms.",
          "Limit. Judo Marketing's total liability for any cause related to this agreement does not exceed what the Client paid it in the twelve (12) months before the event. Judo Marketing is not liable for lost profits or indirect damages. None of this limits what the law does not allow to be limited.",
          "Indemnity. The Client will hold Judo Marketing harmless from claims, fines and reasonable costs arising from the Client's content, products or promises, its relationship with its own customers, or its failure to follow the law.",
        ],
      },
      {
        titulo: "10. General rules",
        parrafos: [
          "Documents. This agreement, the approved proposal, the Access and data protection agreement, the BAA if signed, and the Service Policy are the complete agreement. If they conflict: the BAA controls for health information; otherwise, this agreement controls over the Service Policy.",
          `Notices. Formal requests are made in writing: to the Client, at ${d.correo}; to Judo Marketing, at ${CORREO}.`,
          "Law and disputes. Governed by the laws of the State of Florida. Before suing, the parties will try to resolve the matter in good faith for thirty (30) days. The competent courts are those of Miami-Dade County, Florida.",
          "Electronic signature. The parties agree to sign electronically. The signatures in this file, with name, date, time and IP address, have the same effect as a signature on paper under the federal E-SIGN Act and Florida law.",
          "When it starts. This agreement binds both parties once the Client signs it and Judo Marketing receives the first payment or starts the approved work, whichever happens first.",
          "Changes and language. It is changed only in writing and with both parties' acceptance. If one clause is not valid, the rest stay in force. The version in the language in which it was signed is the one that counts.",
        ],
      },
    ],
  };
}

/* ── 3. Acceso como administradores y protección de la base de datos ── */

function accesoEs(d: DatosPaquete): DocumentoFirmable {
  return {
    id: "acceso",
    titulo: "Acuerdo de acceso y protección de datos",
    sub: "Entramos como administradores para cuidar tu website, y protegemos tu base de datos",
    resumen: [
      "Nos das permiso de entrar como administradores a tu website, su hosting y su base de datos.",
      "Solo para arreglos, actualizaciones, copias de seguridad, soporte y chequeos de salud.",
      "No vendemos ni usamos los datos de tus clientes para otra cosa.",
      "Protegemos tu base de datos: conexión cifrada, accesos limitados y copias de seguridad.",
      "Si hay una filtración que afecte tus datos, te avisamos en un máximo de 10 días.",
      "Puedes quitarnos el acceso cuando quieras, por escrito.",
    ],
    secciones: [
      {
        titulo: "1. El permiso",
        parrafos: [
          `${d.empresa} (el «Cliente») autoriza a Judo Marketing a entrar como administrador a su website${d.website ? ` (${d.website})` : ""}, su portal, su alojamiento, su base de datos, su dominio y las cuentas conectadas que el Cliente comparta.`,
          "El permiso dura mientras Judo Marketing le preste servicio al Cliente, y no le da a Judo Marketing la propiedad de los datos del Cliente.",
        ],
      },
      {
        titulo: "2. Para qué entramos",
        parrafos: [
          "Arreglos. Corregir errores, caídas, formularios que no llegan y problemas que el Cliente reporte.",
          "Mantenimiento. Instalar actualizaciones y parches de seguridad, hacer copias de seguridad y restaurarlas si hace falta.",
          "Chequeos de salud. Revisar de forma automática y manual que el website esté en línea, rápido y sin errores, y buscar señales de ataque o de uso extraño.",
          "Soporte y cambios. Hacer los cambios que el Cliente pida y ayudarlo a usar su portal.",
          "Urgencias. Si hay un ataque o un riesgo serio, Judo Marketing puede actuar de inmediato, incluso apagar una función o el website por un tiempo, y le avisa al Cliente en cuanto sea posible.",
        ],
      },
      {
        titulo: "3. Lo que no hacemos",
        parrafos: [
          "No vendemos, alquilamos ni compartimos los datos del Cliente ni de sus clientes con fines de publicidad.",
          "No miramos más datos de los que hacen falta para la tarea.",
          "No contactamos a los clientes del Cliente por cuenta propia.",
          "No damos acceso a personas ajenas a Judo Marketing, salvo los proveedores que hacen funcionar el servicio, que solo reciben lo necesario.",
        ],
      },
      {
        titulo: "4. Cómo protegemos la base de datos",
        parrafos: [
          "Cifrado. Los datos viajan cifrados (https) y se guardan con proveedores que cifran la información almacenada.",
          "Acceso limitado. Solo entra personal autorizado de Judo Marketing, con cuentas protegidas. Las claves se guardan fuera del código, y las reglas de la base impiden que un visitante lea datos que no son suyos.",
          "Copias de seguridad. Se hacen copias automáticas de la base de datos mientras Judo Marketing la aloja. Son una protección, no una garantía de recuperación total: el Cliente guarda los originales de sus fotos, textos y catálogos.",
          "Honestidad. Ningún sistema es cien por ciento seguro. Judo Marketing se compromete a medidas razonables y profesionales, no a que un incidente sea imposible.",
        ],
      },
      {
        titulo: "5. Si pasa algo",
        parrafos: [
          "Aviso. Si Judo Marketing determina que hubo una filtración de datos personales del Cliente o de sus clientes, o tiene motivos para creerlo, le avisa al Cliente sin demora y a más tardar en diez (10) días, con lo que se sepa: qué pasó, qué datos y qué se está haciendo.",
          "Colaboración. Judo Marketing ayuda a contener el problema y le da al Cliente la información que necesite para cumplir con los avisos que la ley le exija, incluida la ley de Florida (sección 501.171 de los Estatutos de Florida).",
        ],
      },
      {
        titulo: "6. Información de salud",
        parrafos: [
          d.hipaa
            ? "El Cliente maneja información de salud protegida (PHI). El acceso a esa información se rige, además, por el Acuerdo de Asociado de Negocio (BAA). Si este acuerdo y el BAA se contradicen, manda el BAA."
            : "El Cliente declaró que su website no recibe información de salud protegida (PHI). Este acuerdo no autoriza a guardarla. Si el Cliente la necesita, primero se firma un Acuerdo de Asociado de Negocio (BAA).",
        ],
      },
      {
        titulo: "7. Lo que le toca al Cliente",
        parrafos: [
          "Usar contraseñas fuertes y propias en su portal, no compartirlas y activar la verificación en dos pasos donde exista.",
          "Avisar a Judo Marketing cuando una persona con acceso deje su empresa, o si sospecha que alguien entró sin permiso.",
          "No dar acceso de administrador a terceros sin avisar. Judo Marketing no responde por cambios que haga otra persona.",
        ],
      },
      {
        titulo: "8. Quitar el acceso",
        parrafos: [
          `El Cliente puede quitar este permiso cuando quiera escribiendo a ${CORREO}. Desde ese momento Judo Marketing no puede arreglar, actualizar ni vigilar el website, y no responde por lo que pase por falta de ese acceso.`,
          "Al terminar el servicio, Judo Marketing cierra sus accesos y elimina los datos del Cliente dentro de los treinta (30) días siguientes al período de exportación, salvo lo que la ley obligue a conservar.",
          "Este acuerdo se rige por el contrato de servicio, incluidos su límite de responsabilidad y la ley de Florida.",
        ],
      },
    ],
  };
}

function accesoEn(d: DatosPaquete): DocumentoFirmable {
  return {
    id: "acceso",
    titulo: "Access and data protection agreement",
    sub: "We enter as administrators to take care of your website, and we protect your database",
    resumen: [
      "You allow us to enter your website, its hosting and its database as administrators.",
      "Only for repairs, updates, backups, support and health checks.",
      "We don't sell your customers' data or use it for anything else.",
      "We protect your database: encrypted connection, limited access and backups.",
      "If a breach affects your data, we tell you within 10 days at most.",
      "You can remove our access whenever you want, in writing.",
    ],
    secciones: [
      {
        titulo: "1. The permission",
        parrafos: [
          `${d.empresa} (the "Client") authorizes Judo Marketing to enter as an administrator its website${d.website ? ` (${d.website})` : ""}, portal, hosting, database, domain and the connected accounts the Client shares.`,
          "The permission lasts while Judo Marketing provides service to the Client, and does not give Judo Marketing ownership of the Client's data.",
        ],
      },
      {
        titulo: "2. Why we enter",
        parrafos: [
          "Repairs. Fix errors, outages, forms that don't arrive and problems the Client reports.",
          "Maintenance. Install updates and security patches, make backups and restore them if needed.",
          "Health checks. Check, automatically and by hand, that the website is online, fast and free of errors, and look for signs of an attack or unusual use.",
          "Support and changes. Make the changes the Client asks for and help it use its portal.",
          "Emergencies. If there is an attack or a serious risk, Judo Marketing may act immediately, including turning off a feature or the website for a time, and tells the Client as soon as possible.",
        ],
      },
      {
        titulo: "3. What we don't do",
        parrafos: [
          "We don't sell, rent or share the data of the Client or its customers for advertising.",
          "We don't look at more data than the task needs.",
          "We don't contact the Client's customers on our own.",
          "We don't give access to people outside Judo Marketing, except the providers that make the service work, who receive only what is necessary.",
        ],
      },
      {
        titulo: "4. How we protect the database",
        parrafos: [
          "Encryption. Data travels encrypted (https) and is stored with providers that encrypt stored information.",
          "Limited access. Only authorized Judo Marketing personnel enter, with protected accounts. Keys are kept out of the code, and database rules prevent a visitor from reading data that isn't theirs.",
          "Backups. Automatic backups of the database are made while Judo Marketing hosts it. They are a protection, not a guarantee of full recovery: the Client keeps the originals of its photos, text and catalogs.",
          "Honesty. No system is one hundred percent secure. Judo Marketing commits to reasonable, professional measures, not to an incident being impossible.",
        ],
      },
      {
        titulo: "5. If something happens",
        parrafos: [
          "Notice. If Judo Marketing determines that there was a breach of personal data of the Client or its customers, or has reason to believe so, it notifies the Client without delay and no later than ten (10) days, with what is known: what happened, which data and what is being done.",
          "Cooperation. Judo Marketing helps contain the problem and gives the Client the information it needs to meet the notices the law requires of it, including Florida law (section 501.171, Florida Statutes).",
        ],
      },
      {
        titulo: "6. Health information",
        parrafos: [
          d.hipaa
            ? "The Client handles protected health information (PHI). Access to that information is also governed by the Business Associate Agreement (BAA). If this agreement and the BAA conflict, the BAA controls."
            : "The Client stated that its website does not receive protected health information (PHI). This agreement does not authorize storing it. If the Client needs to, a Business Associate Agreement (BAA) is signed first.",
        ],
      },
      {
        titulo: "7. What the Client does",
        parrafos: [
          "Uses strong, unique passwords in its portal, doesn't share them and turns on two-step verification where available.",
          "Tells Judo Marketing when a person with access leaves the company, or if it suspects someone entered without permission.",
          "Doesn't give administrator access to third parties without telling us. Judo Marketing is not responsible for changes made by someone else.",
        ],
      },
      {
        titulo: "8. Removing access",
        parrafos: [
          `The Client may remove this permission at any time by writing to ${CORREO}. From then on Judo Marketing cannot repair, update or monitor the website, and is not responsible for what happens because of that lack of access.`,
          "When the service ends, Judo Marketing closes its access and deletes the Client's data within thirty (30) days after the export period, except what the law requires us to keep.",
          "This agreement is governed by the service agreement, including its limit of liability and Florida law.",
        ],
      },
    ],
  };
}

/* ── 4. BAA (HIPAA) ────────────────────────────────────────────────── */

function baaEn(d: DatosPaquete): DocumentoFirmable {
  return {
    id: "baa",
    titulo: "Business Associate Agreement (HIPAA)",
    sub: `Between ${d.empresa} (Covered Entity) and Judo Marketing (Business Associate)`,
    resumen: [
      "It covers your patients' health information (PHI) that passes through the website we manage.",
      "It is not active yet: it starts when Judo Marketing confirms in writing that your site is in its HIPAA configuration.",
      "Until then, please do not collect or send patient information through the website, email or chat.",
      "We use PHI only to give you the service, and we protect it as HIPAA requires.",
      "We report breaches to you within 10 days at most.",
      "When it ends, we return or destroy the PHI.",
    ],
    secciones: [
      {
        titulo: "1. Parties and effective date",
        parrafos: [
          `This Business Associate Agreement ("BAA") is between ${d.empresa} ("Covered Entity") and Judo Marketing, ${DIRECCION} ("Business Associate"), and is part of their service agreement. If the Client is itself a business associate of another entity, it acts here in that role and this BAA applies equally.`,
          "Effective date. Both parties sign this BAA now, but it takes effect only on the date Business Associate confirms in writing that the site is in its HIPAA configuration (the \"Activation Date\"). Until then, Covered Entity will not send, collect or store Protected Health Information through the services.",
          "Definitions. Terms used but not defined here have the meaning given in the HIPAA Rules (45 CFR Parts 160 and 164). \"PHI\" means Protected Health Information that Business Associate creates, receives, maintains or transmits on behalf of Covered Entity.",
        ],
      },
      {
        titulo: "2. Permitted uses and disclosures",
        parrafos: [
          "Business Associate may use and disclose PHI only to provide the services in the service agreement (hosting, maintenance, repairs, backups, support, monitoring and security), or as required by law.",
          "Business Associate may not use or disclose PHI in a way that would violate Subpart E of 45 CFR Part 164 if done by Covered Entity, except that it may use PHI for its own proper management and administration and to carry out its legal responsibilities. It may disclose PHI for those purposes only if the disclosure is required by law, or if the recipient gives reasonable assurances that the PHI will remain confidential, will be used only for the purpose for which it was disclosed, and that any breach of confidentiality will be reported.",
          "Business Associate will limit uses, disclosures and requests to the minimum necessary, will not sell PHI, and will not use it for marketing. It will not de-identify PHI for its own use without Covered Entity's written permission.",
        ],
      },
      {
        titulo: "3. Obligations of Business Associate",
        parrafos: [
          "Safeguards. Use appropriate administrative, physical and technical safeguards, and comply with Subpart C of 45 CFR Part 164 for electronic PHI, to prevent use or disclosure not provided for by this BAA.",
          "Reporting. Report to Covered Entity any use or disclosure of PHI not provided for by this BAA, any security incident and any breach of unsecured PHI as required by 45 CFR 164.410, without unreasonable delay and no later than ten (10) calendar days after discovering it, with the information available about the individuals affected, what happened and the steps taken. Unsuccessful attempts that do not result in access to PHI, such as pings and blocked logins, are hereby reported as occurring from time to time.",
          "Subcontractors. Ensure, under 45 CFR 164.502(e)(1)(ii) and 164.308(b)(2), that any subcontractor that creates, receives, maintains or transmits PHI on its behalf agrees in writing to the same restrictions, conditions and requirements.",
          "Access. Make PHI in a designated record set available to Covered Entity within fifteen (15) days of a request, so it can meet 45 CFR 164.524.",
          "Amendment. Make amendments to PHI in a designated record set within fifteen (15) days of a request, so Covered Entity can meet 45 CFR 164.526.",
          "Accounting. Keep and make available, within fifteen (15) days of a request, the information needed for an accounting of disclosures under 45 CFR 164.528.",
          "Requests from individuals. Forward to Covered Entity within five (5) business days any request it receives directly from an individual about their PHI.",
          "Delegated obligations. When it carries out an obligation of Covered Entity under Subpart E, comply with the requirements of Subpart E that apply to that obligation.",
          "Government access. Make its internal practices, books and records available to the Secretary of Health and Human Services to determine compliance with the HIPAA Rules.",
          "Mitigation. Mitigate, to the extent practicable, any harmful effect it knows of from a use or disclosure that violates this BAA.",
        ],
      },
      {
        titulo: "4. Obligations of Covered Entity",
        parrafos: [
          "Notify Business Associate of limits in its notice of privacy practices, of changes to or revocation of an individual's permission, and of any restriction it has agreed to, when they affect Business Associate's use of PHI.",
          "Not ask Business Associate to use or disclose PHI in a way the HIPAA Rules would not allow if done by Covered Entity.",
          "Send PHI only through the parts of the site and the channels that Business Associate has confirmed in writing for PHI, never through ordinary email, chat or text message, and give access only to people who need it.",
          "Remain responsible for its own HIPAA compliance, including its risk analysis, policies, training and notices to individuals.",
        ],
      },
      {
        titulo: "5. Term and termination",
        parrafos: [
          "Term. This BAA lasts from its effective date until the service agreement ends and all PHI is returned or destroyed.",
          "Termination for cause. If either party learns of a material breach of this BAA by the other, it may give written notice and a period of up to thirty (30) days to cure it, and may terminate this BAA and the affected services if it is not cured. If a cure is not possible, it may terminate immediately.",
          "Return or destruction. When it ends, Business Associate will return or destroy all PHI it or its subcontractors keep, and will keep no copies. If that is not feasible for some PHI, such as backups that expire on their own, it will continue to protect it under this BAA and limit its use to what makes the return or destruction infeasible.",
        ],
      },
      {
        titulo: "6. General",
        parrafos: [
          "Regulatory changes. The parties will amend this BAA when needed to comply with changes in the HIPAA Rules. References to a rule mean the rule in effect at the time.",
          "Interpretation. Any ambiguity is resolved in favor of a meaning that allows compliance with the HIPAA Rules. If this BAA conflicts with the service agreement or the Service Policy regarding PHI, this BAA controls.",
          "No third-party beneficiaries. This BAA gives rights only to the parties. It is governed by federal law and, where that does not apply, by the laws of the State of Florida.",
          "Survival. The obligations about PHI that Business Associate still keeps survive termination.",
        ],
      },
    ],
  };
}

function baaEs(d: DatosPaquete): DocumentoFirmable {
  return {
    id: "baa",
    titulo: "Acuerdo de Asociado de Negocio (BAA, HIPAA)",
    sub: `Entre ${d.empresa} (Entidad Cubierta) y Judo Marketing (Asociado de Negocio)`,
    resumen: [
      "Cubre la información de salud de tus pacientes (PHI) que pase por el website que manejamos.",
      "Todavía no está activo: empieza cuando Judo Marketing te confirme por escrito que tu sitio está en su configuración para HIPAA.",
      "Hasta entonces, no recojas ni mandes información de pacientes por el website, el correo o el chat.",
      "Usamos la PHI solo para darte el servicio, y la protegemos como exige HIPAA.",
      "Te avisamos de una filtración en un máximo de 10 días.",
      "Al terminar, devolvemos o destruimos la PHI.",
    ],
    secciones: [
      {
        titulo: "1. Las partes y la fecha de inicio",
        parrafos: [
          `Este Acuerdo de Asociado de Negocio («BAA») es entre ${d.empresa} («Entidad Cubierta») y Judo Marketing, ${DIRECCION} («Asociado de Negocio»), y forma parte de su contrato de servicio. Si el Cliente es a su vez asociado de negocio de otra entidad, actúa aquí en ese papel y este BAA se aplica igual.`,
          "Fecha de inicio. Las dos partes firman este BAA ahora, pero entra en vigor solo en la fecha en que el Asociado de Negocio confirme por escrito que el sitio está en su configuración para HIPAA (la «Fecha de Activación»). Hasta entonces, la Entidad Cubierta no enviará, recogerá ni guardará Información de Salud Protegida por medio de los servicios.",
          "Definiciones. Los términos que se usan y no se definen aquí tienen el significado de las Reglas de HIPAA (45 CFR Partes 160 y 164). «PHI» es la Información de Salud Protegida que el Asociado de Negocio crea, recibe, mantiene o transmite por cuenta de la Entidad Cubierta.",
        ],
      },
      {
        titulo: "2. Usos y divulgaciones permitidos",
        parrafos: [
          "El Asociado de Negocio puede usar y divulgar PHI solo para prestar los servicios del contrato (alojamiento, mantenimiento, arreglos, copias de seguridad, soporte, monitoreo y seguridad), o cuando la ley lo exija.",
          "El Asociado de Negocio no puede usar ni divulgar PHI de una forma que violaría la Subparte E de 45 CFR Parte 164 si lo hiciera la Entidad Cubierta, salvo que puede usarla para su propia gestión y administración y para cumplir sus responsabilidades legales. Para esos fines solo puede divulgarla si la ley lo exige, o si quien la recibe da garantías razonables de que la mantendrá confidencial, la usará solo para ese fin y avisará de cualquier violación de confidencialidad.",
          "El Asociado de Negocio limitará los usos, divulgaciones y solicitudes al mínimo necesario, no venderá PHI y no la usará para mercadeo. No la convertirá en datos sin identificación para su propio uso sin permiso escrito de la Entidad Cubierta.",
        ],
      },
      {
        titulo: "3. Obligaciones del Asociado de Negocio",
        parrafos: [
          "Protecciones. Usar protecciones administrativas, físicas y técnicas adecuadas, y cumplir la Subparte C de 45 CFR Parte 164 para la PHI electrónica, para evitar usos o divulgaciones no previstos en este BAA.",
          "Avisos. Informar a la Entidad Cubierta de cualquier uso o divulgación de PHI no previsto en este BAA, de cualquier incidente de seguridad y de cualquier filtración de PHI no asegurada según 45 CFR 164.410, sin demora injustificada y a más tardar diez (10) días calendario después de descubrirlo, con la información disponible sobre las personas afectadas, lo que pasó y las medidas tomadas. Los intentos fallidos que no llegan a la PHI, como los pings y los inicios de sesión bloqueados, quedan informados por este medio como algo que ocurre de vez en cuando.",
          "Subcontratistas. Asegurar, según 45 CFR 164.502(e)(1)(ii) y 164.308(b)(2), que todo subcontratista que cree, reciba, mantenga o transmita PHI por su cuenta acepte por escrito las mismas restricciones, condiciones y requisitos.",
          "Acceso. Poner la PHI de un conjunto de registros designado a disposición de la Entidad Cubierta dentro de los quince (15) días de pedirla, para que cumpla 45 CFR 164.524.",
          "Correcciones. Hacer las correcciones a la PHI de un conjunto de registros designado dentro de los quince (15) días de pedirlas, para que la Entidad Cubierta cumpla 45 CFR 164.526.",
          "Registro de divulgaciones. Conservar y entregar, dentro de los quince (15) días de pedirla, la información necesaria para un informe de divulgaciones según 45 CFR 164.528.",
          "Solicitudes de personas. Remitir a la Entidad Cubierta, dentro de cinco (5) días hábiles, cualquier solicitud que reciba directamente de una persona sobre su PHI.",
          "Obligaciones delegadas. Cuando cumpla una obligación de la Entidad Cubierta bajo la Subparte E, cumplir los requisitos de la Subparte E que apliquen a esa obligación.",
          "Acceso del gobierno. Poner sus prácticas internas, libros y registros a disposición del Secretario de Salud y Servicios Humanos para determinar el cumplimiento de las Reglas de HIPAA.",
          "Mitigación. Reducir, en lo posible, cualquier efecto dañino que conozca de un uso o divulgación que viole este BAA.",
        ],
      },
      {
        titulo: "4. Obligaciones de la Entidad Cubierta",
        parrafos: [
          "Avisar al Asociado de Negocio de los límites de su aviso de prácticas de privacidad, de los cambios o la revocación del permiso de una persona y de cualquier restricción que haya aceptado, cuando afecten el uso de la PHI por el Asociado de Negocio.",
          "No pedir al Asociado de Negocio que use o divulgue PHI de una forma que las Reglas de HIPAA no permitirían a la Entidad Cubierta.",
          "Enviar PHI solo por las partes del sitio y los canales que el Asociado de Negocio haya confirmado por escrito para PHI, nunca por correo, chat o mensaje de texto comunes, y dar acceso solo a quien lo necesite.",
          "Seguir siendo responsable de su propio cumplimiento de HIPAA, incluidos su análisis de riesgos, políticas, entrenamiento y avisos a las personas.",
        ],
      },
      {
        titulo: "5. Duración y terminación",
        parrafos: [
          "Duración. Este BAA dura desde su fecha de inicio hasta que termine el contrato de servicio y toda la PHI se haya devuelto o destruido.",
          "Terminación con causa. Si una parte conoce una violación material de este BAA por la otra, puede avisarle por escrito y darle hasta treinta (30) días para corregirla, y puede terminar este BAA y los servicios afectados si no se corrige. Si no se puede corregir, puede terminarlo de inmediato.",
          "Devolución o destrucción. Al terminar, el Asociado de Negocio devolverá o destruirá toda la PHI que él o sus subcontratistas conserven, sin guardar copias. Si no es viable para alguna PHI, como las copias de seguridad que vencen solas, la seguirá protegiendo bajo este BAA y limitará su uso a lo que hace inviable devolverla o destruirla.",
        ],
      },
      {
        titulo: "6. Generales",
        parrafos: [
          "Cambios en las reglas. Las partes modificarán este BAA cuando haga falta para cumplir los cambios en las Reglas de HIPAA. Una referencia a una regla es a la regla vigente en ese momento.",
          "Interpretación. Cualquier ambigüedad se resuelve a favor del significado que permita cumplir las Reglas de HIPAA. Si este BAA contradice el contrato de servicio o la Política de Servicio en lo relativo a PHI, manda este BAA.",
          "Sin terceros beneficiarios. Este BAA da derechos solo a las partes. Se rige por la ley federal y, donde esta no aplique, por las leyes del Estado de Florida.",
          "Supervivencia. Las obligaciones sobre la PHI que el Asociado de Negocio aún conserve sobreviven a la terminación.",
        ],
      },
    ],
  };
}

/* ── 1. La política, desde su propio maestro ───────────────────────── */

function politica(idioma: Idioma): DocumentoFirmable {
  const p = policyContent[idioma];
  return idioma === "es"
    ? {
        id: "politica",
        titulo: "Política de Servicio y Términos",
        sub: "Las reglas generales de Judo Marketing. La versión en inglés es la oficial.",
        resumen: [
          "Son las reglas generales para todos los clientes de Judo Marketing.",
          "Explican pagos, cancelación, garantía de 30 días, propiedad y uso aceptable.",
          "Explican cómo cuidamos los datos: no se venden.",
          "Si tu contrato dice algo distinto, manda tu contrato.",
        ],
        secciones: p.sections.map((s) => ({ titulo: s.title, parrafos: s.body })),
      }
    : {
        id: "politica",
        titulo: "Service Policy & Terms",
        sub: `Judo Marketing's general rules. ${p.effective}`,
        resumen: [
          "These are the general rules for every Judo Marketing client.",
          "They explain payments, cancellation, the 30-day guarantee, ownership and acceptable use.",
          "They explain how we take care of data: it is not sold.",
          "If your agreement says something different, your agreement controls.",
        ],
        secciones: p.sections.map((s) => ({ titulo: s.title, parrafos: s.body })),
      };
}

/** El paquete completo, en orden. El BAA solo va si el cliente maneja PHI. */
export function paquete(idioma: Idioma, d: DatosPaquete): DocumentoFirmable[] {
  const es = idioma === "es";
  return [
    politica(idioma),
    es ? contratoEs(d) : contratoEn(d),
    es ? accesoEs(d) : accesoEn(d),
    ...(d.hipaa ? [es ? baaEs(d) : baaEn(d)] : []),
  ];
}
