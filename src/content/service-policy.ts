/**
 * Service Policy & Terms: este archivo es el maestro (lo usa la página /legal).
 * La versión legalmente vigente es la de INGLÉS; la de español es una
 * traducción informativa fiel. docs/legal/service-policy.md es solo un aviso
 * que apunta aquí. El PDF que se descarga es
 * public/legal/Service_Policy_and_Terms.pdf: si cambia el texto, el PDF se
 * rehace para que diga lo mismo.
 */

export type PolicySection = { title: string; body: string[] };

export const policyContent: Record<
  "es" | "en",
  { effective: string; sections: PolicySection[] }
> = {
  en: {
    effective: "Effective Date: 12/10/2026",
    sections: [
      {
        title: "1. Agreement",
        body: [
          'This Service Policy & Terms ("Policy") governs all services provided by Judo Marketing, including website design and maintenance, mobile and web applications, admin portals, digital products, virtual assistants, automations, marketing packages, advertising support, and consulting. By requesting services, signing a service agreement, paying an invoice, creating an account, or using a delivered product, the client agrees to this Policy. If a signed service agreement conflicts with this Policy, the signed agreement controls for that project.',
        ],
      },
      {
        title: "2. Services and Plans",
        body: [
          "Services are provided as monthly subscriptions (such as Essential Websites, Complex Websites, Mobile Apps, JuditoADS, and AI Assistants), one-time projects, or custom proposals. JuditoADS and AI Assistants have their own terms in Sections 18 and 19. The exact scope, price, and inclusions of each plan are stated on www.judomarketing.net, the applicable proposal, or the signed service agreement. Anything not expressly included is outside scope and may require an additional quote. Minor updates included in subscription plans cover small text edits, image replacements, link changes, basic form updates, and small layout adjustments, not new pages, redesigns, new branding, or new integrations.",
        ],
      },
      {
        title: "3. Client Responsibilities",
        body: [
          "The client is responsible for providing accurate information, timely approvals, and the materials needed to complete the work (logos, content, access, service descriptions). The client must review and approve deliverables before use and must ensure that all claims, prices, testimonials, and offers about its business are truthful and legally permitted. The client is responsible for its own licenses, insurance, and industry-specific compliance. The client must not send unnecessary sensitive information; see Section 12.",
        ],
      },
      {
        title: "4. Payments and Billing",
        body: [
          "Subscription payments are due monthly in advance on the agreed billing date. Some plans carry a one-time setup fee (today, the Essential Website and Mobile Apps); it is shown on www.judomarketing.net before payment and charged once with the first month. Where www.judomarketing.net offers it (today, the Essential Website and Mobile Apps), the client may instead pay the full twelve-month term at once, for the single-payment price shown before payment and with no setup fee; everything else in these terms applies the same. A client who pays the full term at once and later cancels keeps the service active until the end of that term; the amount paid is not refunded except under the 30-Day Delivery Guarantee in Section 6. Judo Marketing does not charge late fees or non-payment penalties: if a payment is not received, the only consequences are suspension of services as described in Section 8 and pausing of the ownership-transfer clock in Section 7. The client is responsible for third-party costs (advertising budgets, premium software, stock assets) unless expressly included in writing.",
        ],
      },
      {
        title: "5. Subscriptions, Renewal, and Cancellation",
        body: [
          "Subscriptions renew monthly until canceled. The client may cancel at any time, free of charge, by written request to admin@judomarketing.net or through the client portal. Cancellation stops future billing; the service and the website are deactivated immediately upon cancellation. Where applicable law requires an online cancellation method, Judo Marketing provides one.",
        ],
      },
      {
        title: "6. Refunds and the 30-Day Delivery Guarantee",
        body: [
          "Because services are customized digital work, payments are non-refundable once work has started or a subscription period has begun, with one exception: the 30-Day Delivery Guarantee. If Judo Marketing fails to deliver the client's initial website or agreed project within thirty (30) days after receiving all required client materials, information, access, and approvals, the client may request a full refund of the first subscription payment, including the setup fee if one was paid. This guarantee does not apply to delays caused by the client, incomplete materials, third-party platforms, or scope changes requested after the project started. Refunds are not provided because a campaign or website did not produce a specific business result (see Section 9). Third-party fees are non-refundable.",
        ],
      },
      {
        title: "7. Twelve-Month Ownership Rule",
        body: [
          "Judo Marketing owns and retains administrative control of the website code, design, portals, hosting configuration, and domain during the first twelve (12) months of service. Ownership transfer becomes available when all of the following are satisfied:",
          "• The client has completed the twelve (12) month term and paid it in full, whether in twelve (12) monthly payments or in a single payment for the term.",
          "• The account has no unpaid invoices, chargebacks, disputes, or outstanding balances.",
          "• The client has complied with this Policy and any applicable service agreement.",
          "• Any third-party transfer, registrar, hosting, or platform fees have been paid.",
          "A client who decides to end the service after the twelve-month term may request delivery of the domain and website code by formal written request to admin@judomarketing.net or through the contact page at www.judomarketing.net. Transfers are subject to registrar rules and third-party fees. Judo Marketing's internal templates, reusable systems, frameworks, and proprietary tools are not transferred. Client-provided materials always remain the client's property. A discretionary buyout before the twelve-month term may be offered in writing.",
        ],
      },
      {
        title: "8. Suspension for Non-Payment",
        body: [
          "If an account becomes past due, Judo Marketing may temporarily disable the client's website and display a neutral suspension page stating that the site is temporarily disabled, identified with Judo Marketing branding and a link to www.judomarketing.net, with no advertising. The client expressly authorizes this suspension page. Service is restored promptly once the account is current, with no late fees, penalties, or reactivation charges for a first occurrence. Judo Marketing may also suspend or terminate services for illegal requests, abusive conduct, security risks, or violations of Section 10.",
        ],
      },
      {
        title: "9. No Guarantee of Results",
        body: [
          "Judo Marketing uses professional efforts to improve presentation, visibility, lead capture, and client experience, but does not guarantee sales, leads, revenue, appointments, search rankings, platform approvals, audience growth, or any specific business outcome. Results depend on market conditions, competition, budget, offer quality, platform algorithms, and other factors outside Judo Marketing's control. Any promotional guarantee (for example, a traffic-growth guarantee) is defined exclusively by its written remedy, such as continued work at no additional cost until the target is met, and never as a promise of a specific business outcome.",
        ],
      },
      {
        title: "10. Acceptable Use",
        body: [
          "Clients may not use Judo Marketing services or deliverables for: illegal, fraudulent, deceptive, or abusive activity; phishing, impersonation, scams, or malware; false advertising, unsupported claims, fake testimonials, or fabricated reviews; harassment, hate speech, or exploitation; sexually explicit commercial content or illegal services; unlawful collection or disclosure of personal, health, financial, or children's data; or any use that damages Judo Marketing's systems, reputation, or platform accounts. Clients in regulated industries (healthcare, ABA therapy, financial, legal, insurance, education) are responsible for their own regulatory compliance. Judo Marketing may refuse, pause, or remove work that creates legal, ethical, platform, or reputational risk.",
        ],
      },
      {
        title: "11. Advertising and Third-Party Platforms",
        body: [
          "Advertising and integrations depend on third-party platforms (Meta, Google, TikTok, email/SMS providers, payment processors, hosting, registrars). Judo Marketing does not control platform approvals, suspensions, pricing, reach, or algorithmic delivery, and is not responsible for third-party outages or policy changes. The client is responsible for truthful claims, honoring advertised offers, and advertising spend. Testimonials and endorsements must be truthful and properly disclose any material connection.",
        ],
      },
      {
        title: "12. Privacy and Data Protection",
        body: [
          "Judo Marketing collects basic business and contact information (name, business name, email, phone, billing and service information) from visitors, prospects, and clients, through forms, communications, and service delivery. Information is used to provide and manage services, respond to inquiries, send service and promotional communications (subject to opt-out), and maintain business records. Information is not sold. Information is shared only with service providers needed to deliver the work (hosting, payment processing, software platforms), to comply with law, or to protect Judo Marketing's rights. Mobile phone numbers and SMS opt-in consent are never sold, rented, or shared with third parties or affiliates for their marketing or promotional purposes. Text messaging originator opt-in data and consent are shared only with the vendors that deliver our messages (the messaging platform and carriers), and only to send the messages you agreed to receive.",
          "Safeguards include encrypted systems, access controls, and limited personnel access. Sensitive information processed for a project is deleted after 90 days unless retention is required for legal, billing, security, or active-service purposes. If a security incident creates a legal notification obligation, Judo Marketing will provide notices required by applicable law, including Florida breach-notification requirements. For healthcare or regulated clients, HIPAA-compliant and encrypted platforms are used when applicable; a Business Associate Agreement must be signed before any protected health information is processed, and clients must not send PHI through unsecured channels or without a signed BAA. Judo Marketing provides business-to-business services and does not knowingly collect personal information from children under 13. Requests for access, correction, deletion, or opt-out: admin@judomarketing.net.",
        ],
      },
      {
        title: "13. Communications, SMS Program, and Opt-Out",
        body: [
          'By contacting Judo Marketing or providing contact information, you agree that Judo Marketing may contact you by email, phone, or social media about inquiries, services, and related business matters, including occasional promotional messages. Text messages (SMS) are sent only to people who opted in, as described below. You may opt out of promotional communications at any time by replying "unsubscribe" or "STOP," or by contacting admin@judomarketing.net. Service-related and transactional communications (billing, security, legal notices, appointment reminders) continue after a promotional opt-out.',
          'SMS / text messaging program. Judo Marketing sends text messages under the program name "Judo Marketing" to people who have opted in. Messages may include appointment confirmations and reminders, replies to your inquiries, notices of new orders, bookings, or leads from a client\'s website, service status notices, billing reminders, and, only if you agreed to them, occasional offers.',
          "Consent. Account messages for clients (notices of new orders, bookings, or leads from the client's website, service status notices, and billing reminders) are sent only to clients who checked the separate, optional SMS consent box (\"Text me about my account\") on our contract acceptance page, client intake form, or SMS consent page (www.judomarketing.net/sms); nothing else counts as consent for these messages. For appointment confirmations and reminders and for replies to your inquiry, you opt in by checking the SMS consent box on our booking or contact form; if you text us first, we reply only in that conversation. Consent to receive text messages is not a condition of purchasing or using any service.",
          "Frequency and rates. Message frequency varies depending on your inquiries and services. Message and data rates may apply. Carriers are not liable for delayed or undelivered messages.",
          "Opt-out and help. Reply STOP to any message to stop receiving texts; you will receive one final confirmation message. Reply HELP for help, or contact admin@judomarketing.net or +1 305 934 9981.",
          "Your data. Mobile numbers and opt-in consent are not shared with third parties for marketing (see Section 12). This Policy is our privacy policy for the program.",
        ],
      },
      {
        title: "14. Communication Channel",
        body: [
          "The client's primary point of contact is the assigned Judo Marketing representative. Clients who wish to communicate directly with administration may do so through the contact page at www.judomarketing.net. Formal requests (cancellation, ownership transfer, billing disputes) must be submitted in writing to admin@judomarketing.net.",
        ],
      },
      {
        title: "15. Confidentiality and Portfolio Use",
        body: [
          "Each party will use reasonable care to protect the other's nonpublic business information and use it only to provide or receive services. Unless the client requests confidentiality in writing, Judo Marketing may show completed public-facing work in its portfolio and marketing materials without disclosing confidential information.",
        ],
      },
      {
        title: "16. Limitation of Liability and Indemnification",
        body: [
          "To the maximum extent permitted by law, Judo Marketing is not liable for indirect, incidental, consequential, punitive, or lost-profit damages, and its total liability for any claim is limited to the amounts paid by the client for the specific service during the three (3) months before the event giving rise to the claim. The client agrees to defend, indemnify, and hold harmless Judo Marketing from claims arising from client-provided materials, the client's products and operations, regulatory violations, or misuse of deliverables.",
        ],
      },
      {
        title: "17. Electronic Agreements, Governing Law, and Updates",
        body: [
          "Electronic signatures, checkbox agreements, online approvals, and digital records have the same legal effect as paper records where permitted by law. This Policy is governed by the laws of the State of Florida; venue for disputes is the state or federal courts of Miami-Dade County, Florida. Judo Marketing may update this Policy from time to time; updates are posted on www.judomarketing.net with a revised effective date, and continued use of services constitutes acceptance.",
        ],
      },
      {
        title: "18. JuditoADS, Meta, and Platform Data",
        body: [
          "JuditoADS is a self-service subscription tool that lets the client create and run advertising on Meta platforms (Facebook and Instagram) from the client's own Meta account. Judo Marketing acts as a technology provider operating the tool on the client's behalf and at the client's direction.",
          "Connecting the account. The client connects a Meta account through Meta's own authorization flow and grants the permissions the tool needs. The client keeps ownership and control of its ad account, Pages, and business portfolio, and may disconnect at any time from the tool or from the client's Meta settings.",
          "Advertising spend. The JuditoADS subscription fee is separate from advertising spend. Ad budget is charged by Meta directly to the payment method on the client's ad account. Judo Marketing does not collect, hold, or refund advertising spend.",
          "Platform Data. Data obtained from Meta (\"Platform Data\") — including access tokens, account and Page identifiers, campaign structures, and performance metrics such as reach, spend, and results — is used only to operate the service for the client who authorized it: creating and managing that client's campaigns, and showing that client its own metrics and reports. Judo Marketing does not sell, license, or transfer Platform Data; does not use it for Judo Marketing's own advertising; does not combine it with data from other clients; and does not use it to build profiles of individuals. Access tokens are stored encrypted, are never exposed in the browser, and are used only for calls the client's own actions require.",
          "Retention and deletion. Platform Data is retained only while the client's account is active. When the client disconnects the Meta account, cancels the service, or requests deletion, tokens are revoked and Platform Data is deleted within 30 days, except records Judo Marketing must keep for legal, tax, or billing purposes. When an account is closed, active campaigns are paused before the account record is removed; if campaigns cannot be paused, the closure is refused and the client is told which campaign to stop manually, so no advertising keeps running unattended.",
          "How to request deletion of your data. Write to admin@judomarketing.net from the email address on the account, with the subject \"Data deletion\". Judo Marketing confirms receipt and completes the deletion within 30 days. The client can also disconnect Judo Marketing at any time from Meta: Settings → Business integrations → remove the app; doing so immediately revokes our access.",
          "Platform rules. Use of JuditoADS is also subject to Meta's Terms, Advertising Standards, and Platform Terms. The client is responsible for the content, claims, and targeting of its ads. Meta may reject, restrict, or remove ads, accounts, or permissions; Judo Marketing does not control those decisions. Some Meta features require app review, Live mode, or business verification, and are unavailable until Meta grants them.",
        ],
      },
      {
        title: "19. AI Assistants",
        body: [
          "AI Assistants are subscription virtual assistants that answer the client's customers on Instagram, Facebook, and the client's website, configured with information the client provides (what it sells, prices, hours, policies).",
          "It is not a person and does not hide it. The assistant identifies itself as an automated assistant when asked. It does not impersonate a human being.",
          "It does not commit the business. Prices, availability, and orders are confirmed against the client's own records, not invented by the assistant. Judo Marketing is not responsible for a commercial commitment the client chooses to honor beyond what its own records support.",
          "Conversations. Messages are processed by third-party AI providers to generate the reply and are retained only as needed to operate the service and improve the client's own assistant. They are not sold, are not used to train third-party public models beyond what the provider's terms allow, and are not shared with other clients. The client must not configure the assistant to request payment details, passwords, or sensitive personal or health information; conversations that require them must be moved to a secure channel.",
          "Accuracy and supervision. An AI assistant can make mistakes. The client is responsible for reviewing its configuration, keeping its information current, and supervising conversations that matter. Deletion of conversation data follows Section 18, \"How to request deletion of your data\".",
        ],
      },
      {
        title: "20. Government and Law Enforcement Requests",
        body: [
          "Judo Marketing sometimes holds personal information belonging to its clients and to their customers. When a public authority — police, a court, a regulator, or any government body, in the United States or elsewhere — asks for that information, the following procedure applies to every request, without exception.",
          "1. Legality review. No data is disclosed on the strength of a request alone. Before anything is handed over, Judo Marketing verifies that the request is genuine, that it comes from an authority with jurisdiction, and that it carries the legal instrument the disclosure requires (a subpoena, court order, or warrant, as applicable). A request that arrives by email or phone without a verifiable legal instrument is not honored; verification is sought through the authority's official channels. Where the law requires a warrant, a subpoena is not accepted in its place.",
          "2. Challenging unlawful requests. If a request appears to lack a legal basis, exceeds the authority's jurisdiction, is overly broad, or conflicts with the law of the country where the data subject resides, Judo Marketing objects and, where warranted, retains counsel to move to quash, narrow, or otherwise oppose it. Judo Marketing does not comply merely because complying is easier or cheaper than objecting.",
          "3. Data minimization. Only the minimum information the request actually compels is disclosed — never a whole account, a whole database, or a whole client because that is simpler to extract. What is disclosed is limited to the identified individuals, the identified time period, and the identified data categories. If the request is broader than its legal basis supports, Judo Marketing asks that it be narrowed before responding.",
          "4. Documentation. Every request is recorded in an internal register: date received, requesting authority, legal instrument, data requested, the legality assessment and its reasoning, who was involved in the decision, what was disclosed or refused, and the date of response. The register is retained even when nothing is disclosed.",
          "Notice to the affected party. Unless prohibited by law or by a court order, Judo Marketing notifies the affected client before disclosing, so the client can seek its own protection. Where notice is prohibited, Judo Marketing notifies as soon as the prohibition lapses.",
          "Emergencies. In a request involving an imminent risk of death or serious physical harm, information may be disclosed before the full review is completed. The review and the record are completed afterward, and the disclosure is documented the same way.",
          "Contact for legal requests: admin@judomarketing.net, subject \"Legal request\".",
        ],
      },
      {
        title: "21. Contact",
        body: [
          "Judo Marketing · 66 W Flagler St Suite 900 PMB 11674, Miami, FL 33130 · www.judomarketing.net · admin@judomarketing.net · 305-934-9981",
        ],
      },
    ],
  },
  es: {
    effective: "Fecha efectiva: 12/10/2026",
    sections: [
      {
        title: "1. Acuerdo",
        body: [
          'Esta Política de Servicio y Términos ("Política") rige todos los servicios de Judo Marketing: diseño y mantenimiento de websites, aplicaciones móviles y web, portales de administración, productos digitales, asistentes virtuales, automatizaciones, paquetes de marketing, soporte publicitario y consultoría. Al solicitar servicios, firmar un acuerdo de servicio, pagar una factura, crear una cuenta o usar un producto entregado, el cliente acepta esta Política. Si un acuerdo de servicio firmado contradice esta Política, el acuerdo firmado prevalece para ese proyecto.',
        ],
      },
      {
        title: "2. Servicios y planes",
        body: [
          "Los servicios se ofrecen como suscripciones mensuales (Websites Esenciales, Websites Complejos, Apps Móviles, JuditoADS y Asistentes con IA), proyectos únicos o propuestas personalizadas. JuditoADS y los Asistentes con IA tienen sus propios términos en las secciones 18 y 19. El alcance, precio e inclusiones exactas de cada plan se indican en www.judomarketing.net, la propuesta aplicable o el acuerdo firmado. Lo que no esté expresamente incluido está fuera de alcance y puede requerir cotización adicional. Las actualizaciones menores incluidas cubren pequeños cambios de texto, reemplazo de imágenes, cambios de enlaces, ajustes básicos de formularios y pequeños ajustes de diseño, no páginas nuevas, rediseños, nueva marca ni nuevas integraciones.",
        ],
      },
      {
        title: "3. Responsabilidades del cliente",
        body: [
          "El cliente es responsable de dar información veraz, aprobaciones a tiempo y los materiales necesarios para completar el trabajo (logos, contenido, accesos, descripciones de servicios). Debe revisar y aprobar los entregables antes de usarlos y asegurar que todas las afirmaciones, precios, testimonios y ofertas de su negocio sean veraces y legalmente permitidas. El cliente es responsable de sus propias licencias, seguros y cumplimiento de su industria. No debe enviar información sensible innecesaria; ver Sección 12.",
        ],
      },
      {
        title: "4. Pagos y facturación",
        body: [
          "Los pagos de suscripción se hacen mensualmente por adelantado en la fecha acordada. Algunos planes llevan una cuota de inicio única (hoy, el Website Esencial y las Apps para Teléfonos); se muestra en www.judomarketing.net antes de pagar y se cobra una sola vez con el primer mes. Donde www.judomarketing.net lo ofrezca (hoy, el Website Esencial y las Apps para Teléfonos), el cliente puede pagar en cambio los doce meses del plazo de una sola vez, por el precio de pago único que se muestra antes de pagar y sin cuota de inicio; todo lo demás de estos términos aplica igual. Si el cliente pagó el plazo completo de una vez y luego cancela, el servicio sigue activo hasta el final de ese plazo; lo pagado no se devuelve salvo la Garantía de Entrega de 30 Días de la Sección 6. Judo Marketing no cobra recargos por mora ni penalidades por falta de pago: si un pago no se recibe, las únicas consecuencias son la suspensión del servicio descrita en la Sección 8 y la pausa del reloj de transferencia de propiedad de la Sección 7. El cliente es responsable de los costos de terceros (presupuestos publicitarios, software premium, recursos de stock) salvo que estén incluidos por escrito.",
        ],
      },
      {
        title: "5. Suscripciones, renovación y cancelación",
        body: [
          "Las suscripciones se renuevan mensualmente hasta cancelarse. El cliente puede cancelar en cualquier momento, sin costo, por solicitud escrita a admin@judomarketing.net o desde su portal. La cancelación detiene la facturación futura; el servicio y el website se desactivan de inmediato al cancelar. Donde la ley exija un método de cancelación online, Judo Marketing lo ofrece.",
        ],
      },
      {
        title: "6. Reembolsos y la Garantía de Entrega de 30 Días",
        body: [
          "Como los servicios son trabajo digital personalizado, los pagos no son reembolsables una vez iniciado el trabajo o el período de suscripción, con una excepción: la Garantía de Entrega de 30 Días. Si Judo Marketing no entrega el website inicial o proyecto acordado dentro de treinta (30) días después de recibir todos los materiales, información, accesos y aprobaciones del cliente, el cliente puede solicitar el reembolso completo de su primer pago de suscripción, incluida la cuota de inicio si la pagó. Esta garantía no aplica a demoras causadas por el cliente, materiales incompletos, plataformas de terceros o cambios de alcance pedidos después de iniciado el proyecto. No se dan reembolsos porque una campaña o website no produjo un resultado de negocio específico (ver Sección 9). Las tarifas de terceros no son reembolsables.",
        ],
      },
      {
        title: "7. Regla de Propiedad de Doce Meses",
        body: [
          "Judo Marketing es propietaria y mantiene el control administrativo del código del website, el diseño, los portales, la configuración de hosting y el dominio durante los primeros doce (12) meses de servicio. La transferencia de propiedad está disponible cuando se cumple todo lo siguiente:",
          "• El cliente cumplió el plazo de doce (12) meses y lo pagó completo, sea en doce (12) pagos mensuales o en un pago único por el plazo.",
          "• La cuenta no tiene facturas pendientes, contracargos, disputas ni saldos.",
          "• El cliente cumplió esta Política y el acuerdo de servicio aplicable.",
          "• Se pagaron las tarifas de terceros necesarias para la transferencia (registrar, hosting, plataformas).",
          "El cliente que decida dejar el servicio después del año puede solicitar la entrega del dominio y del código mediante solicitud formal escrita a admin@judomarketing.net o por la página de contacto de www.judomarketing.net. Las transferencias están sujetas a reglas del registrar y tarifas de terceros. Las plantillas internas, sistemas reutilizables, frameworks y herramientas propias de Judo Marketing no se transfieren. Los materiales aportados por el cliente siempre son propiedad del cliente. Antes del año puede ofrecerse un buyout discrecional por escrito.",
        ],
      },
      {
        title: "8. Suspensión por falta de pago",
        body: [
          "Si una cuenta entra en mora, Judo Marketing puede deshabilitar temporalmente el website del cliente y mostrar una página neutral de suspensión que indica que el sitio está temporalmente deshabilitado, identificada con la marca de Judo Marketing y un enlace a www.judomarketing.net, sin publicidad. El cliente autoriza expresamente esta página. El servicio se restablece de inmediato al ponerse al día, sin recargos, penalidades ni cargos de reactivación en una primera ocurrencia. Judo Marketing también puede suspender o terminar servicios por solicitudes ilegales, conducta abusiva, riesgos de seguridad o violaciones de la Sección 10.",
        ],
      },
      {
        title: "9. Sin garantía de resultados",
        body: [
          "Judo Marketing aplica esfuerzos profesionales para mejorar presentación, visibilidad, captación de clientes y experiencia, pero no garantiza ventas, leads, ingresos, citas, posiciones en buscadores, aprobaciones de plataformas, crecimiento de audiencia ni ningún resultado de negocio específico. Los resultados dependen del mercado, la competencia, el presupuesto, la calidad de la oferta, los algoritmos de las plataformas y otros factores fuera del control de Judo Marketing. Cualquier garantía promocional (por ejemplo, una garantía de crecimiento de tráfico) se define exclusivamente por su remedio escrito, como trabajo continuo sin costo adicional hasta lograr la meta, y nunca como promesa de un resultado específico.",
        ],
      },
      {
        title: "10. Uso aceptable",
        body: [
          "Los clientes no pueden usar los servicios o entregables de Judo Marketing para: actividad ilegal, fraudulenta, engañosa o abusiva; phishing, suplantación, estafas o malware; publicidad falsa, afirmaciones sin sustento, testimonios falsos o reseñas fabricadas; acoso, discurso de odio o explotación; contenido sexual comercial explícito o servicios ilegales; recolección o divulgación ilegal de datos personales, de salud, financieros o de menores; ni ningún uso que dañe los sistemas, la reputación o las cuentas de plataforma de Judo Marketing. Los clientes de industrias reguladas (salud, terapia ABA, finanzas, legal, seguros, educación) son responsables de su propio cumplimiento regulatorio. Judo Marketing puede rechazar, pausar o retirar trabajo que cree riesgo legal, ético, de plataforma o reputacional.",
        ],
      },
      {
        title: "11. Publicidad y plataformas de terceros",
        body: [
          "La publicidad y las integraciones dependen de plataformas de terceros (Meta, Google, TikTok, proveedores de email/SMS, procesadores de pago, hosting, registrars). Judo Marketing no controla aprobaciones, suspensiones, precios, alcance ni entrega algorítmica de las plataformas, y no es responsable de sus caídas o cambios de política. El cliente es responsable de la veracidad de sus afirmaciones, de honrar sus ofertas publicadas y de su gasto publicitario. Los testimonios y patrocinios deben ser veraces y divulgar cualquier conexión material.",
        ],
      },
      {
        title: "12. Privacidad y protección de datos",
        body: [
          "Judo Marketing recolecta información básica de negocio y contacto (nombre, nombre del negocio, email, teléfono, información de facturación y servicio) de visitantes, prospectos y clientes, mediante formularios, comunicaciones y la prestación del servicio. La información se usa para prestar y gestionar servicios, responder consultas, enviar comunicaciones de servicio y promocionales (con derecho a opt-out) y mantener registros de negocio. La información no se vende. Solo se comparte con proveedores necesarios para el trabajo (hosting, procesamiento de pagos, plataformas de software), para cumplir la ley o para proteger los derechos de Judo Marketing. Los números de teléfono móvil y el consentimiento para recibir SMS nunca se venden, alquilan ni comparten con terceros o afiliados para sus fines de marketing o promoción. Los datos de opt-in de mensajería de texto se comparten únicamente con los proveedores que entregan nuestros mensajes (la plataforma de mensajería y los operadores), y solo para enviar los mensajes que aceptaste recibir.",
          "Las salvaguardas incluyen sistemas cifrados, controles de acceso y personal limitado. La información sensible procesada para un proyecto se elimina a los 90 días salvo que deba retenerse por razones legales, de facturación, seguridad o servicio activo. Si un incidente de seguridad crea obligación legal de notificación, Judo Marketing dará los avisos que exija la ley, incluidas las reglas de notificación de brechas de Florida. Para clientes de salud o regulados se usan plataformas cifradas y compatibles con HIPAA cuando aplique; debe firmarse un Business Associate Agreement antes de procesar información de salud protegida, y los clientes no deben enviarla por canales inseguros ni sin BAA firmado. Judo Marketing presta servicios entre negocios y no recolecta a sabiendas información de menores de 13 años. Solicitudes de acceso, corrección, eliminación u opt-out: admin@judomarketing.net.",
        ],
      },
      {
        title: "13. Comunicaciones, programa de SMS y opt-out",
        body: [
          'Al contactar a Judo Marketing o dar tu información de contacto, aceptas que Judo Marketing pueda contactarte por email, teléfono o redes sociales sobre consultas, servicios y asuntos de negocio relacionados, incluidos mensajes promocionales ocasionales. Los mensajes de texto (SMS) se envían solo a quienes dieron su consentimiento, como se explica abajo. Puedes salir de las comunicaciones promocionales en cualquier momento respondiendo "unsubscribe" o "STOP", o escribiendo a admin@judomarketing.net. Las comunicaciones de servicio y transaccionales (facturación, seguridad, avisos legales, recordatorios de citas) continúan después del opt-out promocional.',
          'Programa de mensajes de texto (SMS). Judo Marketing envía mensajes de texto bajo el nombre de programa "Judo Marketing" a quienes dieron su consentimiento. Los mensajes pueden ser confirmaciones y recordatorios de citas, respuestas a tus consultas, avisos de pedidos, citas o contactos nuevos del sitio de un cliente, avisos del estado del servicio, recordatorios de facturación y, solo si lo aceptaste, ofertas ocasionales.',
          "Consentimiento. Los mensajes de cuenta para clientes (avisos de pedidos, citas o contactos nuevos del sitio del cliente, avisos del estado del servicio y recordatorios de facturación) se envían solo a los clientes que marcaron la casilla de SMS, aparte y opcional («Envíenme mensajes de texto sobre mi cuenta»), en nuestra página de aceptación de contrato, en el formulario de arranque o en la página de consentimiento de SMS (www.judomarketing.net/es/sms); nada más cuenta como consentimiento para estos mensajes. Para confirmaciones y recordatorios de citas y respuestas a tu consulta, das tu consentimiento marcando la casilla de SMS de nuestro formulario de citas o de contacto; si nos escribes primero por texto, te respondemos solo en esa conversación. Aceptar mensajes de texto no es condición para contratar ni usar ningún servicio.",
          "Frecuencia y tarifas. La frecuencia de los mensajes varía según tus consultas y servicios. Pueden aplicar tarifas de mensajes y datos de tu operador. Los operadores no son responsables por mensajes demorados o no entregados.",
          "Opt-out y ayuda. Responde STOP a cualquier mensaje para dejar de recibir textos; recibirás un último mensaje de confirmación. Responde HELP para ayuda, o escribe a admin@judomarketing.net o llama al +1 305 934 9981.",
          "Tus datos. Los números móviles y el consentimiento no se comparten con terceros para marketing (ver sección 12). Esta Política es nuestra política de privacidad para el programa.",
        ],
      },
      {
        title: "14. Canal de comunicación",
        body: [
          "El punto de contacto principal del cliente es su representante asignado de Judo Marketing. Los clientes que deseen comunicarse directamente con administración pueden hacerlo por la página de contacto de www.judomarketing.net. Las solicitudes formales (cancelación, transferencia de propiedad, disputas de facturación) deben enviarse por escrito a admin@judomarketing.net.",
        ],
      },
      {
        title: "15. Confidencialidad y uso de portafolio",
        body: [
          "Cada parte cuidará razonablemente la información no pública de la otra y la usará solo para prestar o recibir servicios. Salvo que el cliente pida confidencialidad por escrito, Judo Marketing puede mostrar trabajo público terminado en su portafolio y materiales de marketing sin revelar información confidencial.",
        ],
      },
      {
        title: "16. Limitación de responsabilidad e indemnización",
        body: [
          "En la máxima medida permitida por la ley, Judo Marketing no es responsable de daños indirectos, incidentales, consecuentes, punitivos ni de lucro cesante, y su responsabilidad total por cualquier reclamo se limita a los montos pagados por el cliente por el servicio específico durante los tres (3) meses anteriores al evento que origina el reclamo. El cliente acepta defender, indemnizar y mantener indemne a Judo Marketing frente a reclamos derivados de materiales aportados por el cliente, sus productos y operaciones, violaciones regulatorias o mal uso de los entregables.",
        ],
      },
      {
        title: "17. Acuerdos electrónicos, ley aplicable y actualizaciones",
        body: [
          "Las firmas electrónicas, casillas de aceptación, aprobaciones online y registros digitales tienen el mismo efecto legal que los documentos en papel donde la ley lo permita. Esta Política se rige por las leyes del Estado de Florida; la jurisdicción para disputas son los tribunales estatales o federales de Miami-Dade County, Florida. Judo Marketing puede actualizar esta Política; las actualizaciones se publican en www.judomarketing.net con nueva fecha efectiva y el uso continuo de los servicios constituye aceptación.",
        ],
      },
      {
        title: "18. JuditoADS, Meta y los datos de la plataforma",
        body: [
          "JuditoADS es una herramienta por suscripción, de autoservicio, que le permite al cliente crear y publicar publicidad en las plataformas de Meta (Facebook e Instagram) desde su propia cuenta de Meta. Judo Marketing actúa como proveedor de tecnología, operando la herramienta por cuenta y bajo la dirección del cliente.",
          "Conectar la cuenta. El cliente conecta su cuenta de Meta por el flujo de autorización de la propia Meta y otorga los permisos que la herramienta necesita. El cliente conserva la titularidad y el control de su cuenta publicitaria, sus páginas y su portafolio de negocio, y puede desconectarse cuando quiera, desde la herramienta o desde su configuración de Meta.",
          "Inversión publicitaria. La suscripción de JuditoADS es aparte de la inversión publicitaria. El presupuesto de anuncios lo cobra Meta directamente al método de pago de la cuenta publicitaria del cliente. Judo Marketing no cobra, no retiene ni reembolsa la inversión publicitaria.",
          "Datos de la plataforma. Los datos obtenidos de Meta —tokens de acceso, identificadores de cuenta y de página, estructura de las campañas y métricas de resultados como alcance, gasto y conversiones— se usan únicamente para operar el servicio del cliente que los autorizó: crear y gestionar sus campañas y mostrarle sus propias métricas e informes. Judo Marketing no vende, licencia ni transfiere estos datos; no los usa para su propia publicidad; no los combina con los de otros clientes; y no los usa para construir perfiles de personas. Los tokens se guardan cifrados, nunca se exponen en el navegador y solo se usan para las llamadas que exigen las acciones del propio cliente.",
          "Conservación y borrado. Los datos de la plataforma se conservan solo mientras la cuenta del cliente está activa. Cuando el cliente desconecta su cuenta de Meta, cancela el servicio o pide el borrado, los tokens se revocan y los datos se eliminan en un plazo de 30 días, salvo los registros que Judo Marketing deba conservar por obligación legal, fiscal o de facturación. Al cerrar una cuenta, las campañas activas se pausan antes de eliminar el registro; si no se pueden pausar, el cierre se niega y se le indica al cliente qué campaña detener a mano, para que no quede publicidad corriendo sin dueño.",
          "Cómo pedir el borrado de tus datos. Escribe a admin@judomarketing.net desde el correo de la cuenta, con el asunto \"Borrado de datos\". Judo Marketing confirma la recepción y completa el borrado en un plazo de 30 días. El cliente también puede desconectar a Judo Marketing cuando quiera desde Meta: Configuración → Integraciones de negocios → eliminar la aplicación; eso revoca nuestro acceso de inmediato.",
          "Reglas de la plataforma. El uso de JuditoADS está sujeto además a los Términos, las Normas de Publicidad y los Términos de Plataforma de Meta. El cliente es responsable del contenido, las afirmaciones y la segmentación de sus anuncios. Meta puede rechazar, restringir o retirar anuncios, cuentas o permisos; Judo Marketing no controla esas decisiones. Algunas funciones de Meta requieren revisión de la aplicación, modo Live o verificación del negocio, y no están disponibles hasta que Meta las conceda.",
        ],
      },
      {
        title: "19. Asistentes con IA",
        body: [
          "Los Asistentes con IA son asistentes virtuales por suscripción que atienden a los clientes del cliente en Instagram, Facebook y su website, configurados con la información que el propio cliente entrega (qué vende, precios, horarios, políticas).",
          "No es una persona y no lo esconde. El asistente se identifica como asistente automatizado cuando se le pregunta. No se hace pasar por un ser humano.",
          "No compromete al negocio. Los precios, la disponibilidad y los pedidos se confirman contra los registros del propio cliente, no los inventa el asistente. Judo Marketing no responde por un compromiso comercial que el cliente decida honrar más allá de lo que sostienen sus propios registros.",
          "Las conversaciones. Los mensajes se procesan con proveedores de inteligencia artificial externos para generar la respuesta, y se conservan solo lo necesario para operar el servicio y mejorar el asistente del propio cliente. No se venden, no se usan para entrenar modelos públicos de terceros más allá de lo que permitan los términos del proveedor, y no se comparten con otros clientes. El cliente no debe configurar el asistente para pedir datos de pago, contraseñas ni información personal o de salud sensible; las conversaciones que los requieran deben pasar a un canal seguro.",
          "Exactitud y supervisión. Un asistente con IA puede equivocarse. El cliente es responsable de revisar su configuración, mantener su información al día y supervisar las conversaciones que importan. El borrado de los datos de conversación sigue la sección 18, \"Cómo pedir el borrado de tus datos\".",
        ],
      },
      {
        title: "20. Solicitudes de autoridades públicas",
        body: [
          "Judo Marketing guarda a veces información personal de sus clientes y de los clientes de sus clientes. Cuando una autoridad pública —policía, un juzgado, un regulador o cualquier organismo de gobierno, de Estados Unidos o de otro país— pide esa información, se aplica este procedimiento a toda solicitud, sin excepción.",
          "1. Revisión de legalidad. No se entrega ningún dato por el solo hecho de que lo pidan. Antes de entregar nada, Judo Marketing verifica que la solicitud sea auténtica, que venga de una autoridad con jurisdicción y que traiga el instrumento legal que la entrega exige (citación, orden judicial u orden de registro, según corresponda). Una solicitud que llega por correo o por teléfono sin un instrumento legal verificable no se atiende; la verificación se busca por los canales oficiales de la autoridad. Donde la ley exige una orden judicial, no se acepta una citación en su lugar.",
          "2. Impugnación de solicitudes ilegales. Si una solicitud parece carecer de base legal, excede la jurisdicción de la autoridad, es excesivamente amplia o entra en conflicto con la ley del país donde reside la persona afectada, Judo Marketing se opone y, cuando corresponde, contrata abogado para pedir que se anule, se acote o se rechace. Judo Marketing no cumple una solicitud solo porque cumplirla salga más fácil o más barato que oponerse.",
          "3. Minimización de datos. Se entrega únicamente la información mínima que la solicitud de verdad obliga a entregar, nunca una cuenta entera, una base de datos entera ni un cliente entero por ser más sencillo de extraer. Lo entregado se limita a las personas identificadas, al periodo identificado y a las categorías de datos identificadas. Si la solicitud es más amplia de lo que su base legal sostiene, Judo Marketing pide que se acote antes de responder.",
          "4. Documentación. Toda solicitud queda en un registro interno: fecha de recepción, autoridad solicitante, instrumento legal, datos pedidos, la valoración de legalidad y su razonamiento, quiénes participaron en la decisión, qué se entregó o se negó y la fecha de respuesta. El registro se conserva incluso cuando no se entrega nada.",
          "Aviso a la persona afectada. Salvo que la ley o una orden judicial lo prohíban, Judo Marketing avisa al cliente afectado antes de entregar, para que pueda buscar su propia protección. Cuando el aviso está prohibido, se avisa en cuanto la prohibición decae.",
          "Emergencias. Ante una solicitud que implique riesgo inminente de muerte o daño físico grave, puede entregarse información antes de completar la revisión. La revisión y el registro se completan después, y la entrega se documenta igual.",
          "Contacto para solicitudes legales: admin@judomarketing.net, asunto \"Solicitud legal\".",
        ],
      },
      {
        title: "21. Contacto",
        body: [
          "Judo Marketing · 66 W Flagler St Suite 900 PMB 11674, Miami, FL 33130 · www.judomarketing.net · admin@judomarketing.net · 305-934-9981",
        ],
      },
    ],
  },
};
