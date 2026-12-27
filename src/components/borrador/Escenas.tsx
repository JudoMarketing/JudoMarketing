import type { Rubro } from "@/content/borrador";
import { BLANCO, Cuarto, M, MD, METAL, METAL2, ML, MT, NIEVE, Persona, Sombra, TINTA, TINTA2 } from "./piezas";

/**
 * Una escena por rubro, de 300 x 200. La regla (Junior, 27 dic 2026: «más
 * profesional y menos childish», «que la gente entienda el contexto»): el
 * lugar se reconoce por sus muebles y por lo que hacen las manos, no por una
 * cara sonriente. Son decoración: el nombre del rubro va siempre escrito al
 * lado, así que van con aria-hidden.
 */

function Barberia() {
  return (
    <>
      <Cuarto />
      {/* El poste de barbero, en la pared */}
      <g transform="translate(20 38)">
        <rect x="1" y="8" width="16" height="50" fill={BLANCO} />
        <path d="M1 20 17 8v9L1 29zM1 38 17 26v9L1 47zM1 56 17 44v9l-7 5H1z" fill={M} />
        <path d="M1 29 17 17v3L1 32zM1 47 17 35v3L1 50z" fill={TINTA} />
        <rect x="12" y="8" width="5" height="50" fill={TINTA} opacity="0.12" />
        <rect x="-2" y="2" width="22" height="8" rx="3" fill={TINTA2} />
        <rect x="-2" y="56" width="22" height="8" rx="3" fill={TINTA2} />
        <circle cx="9" cy="-1" r="4.5" fill={METAL} />
      </g>
      {/* Espejo con luz y mueble */}
      <rect x="198" y="26" width="74" height="82" rx="12" fill={ML} />
      <rect x="203" y="31" width="64" height="72" rx="8" fill={NIEVE} />
      <path d="m210 92 40-56h12l-46 64h-4zM232 99l32-44v12l-23 32z" fill={BLANCO} />
      <rect x="184" y="122" width="102" height="7" rx="2" fill={TINTA} />
      <rect x="190" y="129" width="90" height="43" fill={BLANCO} />
      <path d="M190 129h90v5h-90z" fill={TINTA} opacity="0.1" />
      <path d="M235 134v38M190 152h45" stroke={MT} strokeWidth="2" />
      <path d="M207 143h12M207 162h12M242 146v10" stroke={METAL2} strokeWidth="2.5" strokeLinecap="round" />
      {/* Frascos y peines */}
      <rect x="206" y="104" width="10" height="18" rx="2" fill={M} />
      <rect x="208.5" y="99" width="5" height="5" fill={TINTA2} />
      <rect x="220" y="108" width="9" height="14" rx="2" fill={ML} />
      <rect x="222" y="104" width="5" height="4" fill={TINTA2} />
      <path d="m249 98 2 10m4-12v12" stroke={TINTA2} strokeWidth="2.5" strokeLinecap="round" />
      <rect x="245" y="105" width="14" height="17" rx="2.5" fill={MT} />
      <rect x="245" y="110" width="14" height="12" rx="2.5" fill={ML} opacity="0.7" />
      {/* El sillón */}
      <Sombra x={136} y={180} rx={38} />
      <path d="M112 178c0-5 9-7 24-7s24 2 24 7z" fill={METAL2} />
      <rect x="130" y="146" width="12" height="27" fill={METAL} />
      <rect x="136" y="146" width="6" height="27" fill={METAL2} />
      <path d="m158 143 14 30h14" fill="none" stroke={METAL2} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* El barbero */}
      <Sombra x={78} y={184} rx={32} />
      <Persona x={14} y={22} s={0.38} cabeza="ShortBeard" dePie="SkinnyJeans" torso="PointingForward" piel="media" tonos={{ A: BLANCO, B: MT, Z: TINTA }}>
        <path d="M118 128c14 3 34 3 46 0l6 26c6 44 12 98 14 124-28 8-60 6-78 0 0-40 6-96 12-124z" fill={M} />
        <path d="M118 128c-4-16-1-32 8-44M164 128c-1-16-6-32-14-44" stroke={M} strokeWidth="8" fill="none" />
        <path d="M122 206h44v26c-14 5-30 5-44 0z" fill={MD} />
      </Persona>
      <path d="M104 92c6-3 12 0 13 6l7 44H107z" fill={TINTA} />
            <path d="M108 134h48c5 0 7 3 7 6s-2 7-7 7h-42c-5 0-8-5-6-13z" fill={TINTA} />
      {/* El cliente, con su capa */}
      <Persona x={70} y={46} s={0.36} cabeza="Short2" sentada="SkinnyJeans" piel="clara" tonos={{ H: "#3b2618" }} />
      <path d="M117 82c5-2 12-2 15 0 12 8 33 24 38 40 2 8 0 16-2 22-20 5-42 5-58 0-3-22-2-48 7-62z" fill={BLANCO} />
      <path d="M132 82c12 8 33 24 38 40 2 8 0 16-2 22-5 1-10 2-16 3 2-22-6-46-20-65z" fill={MT} />
      <path d="M124 92c-3 16-4 34-3 53M135 96c4 16 6 32 6 51" stroke={ML} strokeWidth="1.5" fill="none" opacity="0.7" />
      <path d="M116 83c5 3 12 3 17 0l-1-5h-14z" fill={M} />
      <path d="M126 127h34" stroke={TINTA} strokeWidth="5" strokeLinecap="round" opacity="0.92" />
      {/* El peine en la mano de arriba */}
      <g transform="translate(-4 -1)">
        <path d="m108 62 15-6" stroke={TINTA} strokeWidth="3.2" strokeLinecap="round" />
        <path d="m111 63.5 1.2 3M114 62.3l1.2 3M117 61.1l1.2 3M120 59.9l1.2 3" stroke={TINTA} strokeWidth="1.1" />
      </g>
    </>
  );
}

function Belleza() {
  const esmaltes = [M, "#e27a9b", MD, "#f3c1c9", ML, "#b03a62", "#e9d5c5"];
  return (
    <>
      <Cuarto />
      {/* Espejo redondo y repisa de esmaltes */}
      <circle cx="46" cy="50" r="25" fill={ML} />
      <circle cx="46" cy="50" r="21" fill={NIEVE} />
      <path d="m34 62 21-28h7L40 66z" fill={BLANCO} />
      <rect x="99" y="52" width="102" height="4" rx="2" fill={TINTA2} />
      <rect x="99" y="26" width="102" height="4" rx="2" fill={TINTA2} />
      {esmaltes.map((c, i) => (
        <g key={i} transform={`translate(${104 + i * 13.7} 37)`}>
          <rect x="2.5" y="-3" width="5" height="8" rx="1" fill={TINTA} />
          <rect y="5" width="10" height="10" rx="2.5" fill={c} />
          <path d="M2 7.5v5" stroke={BLANCO} strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
        </g>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${108 + i * 24} 11)`}>
          <rect x="3" y="-2" width="4" height="7" rx="1" fill={TINTA} />
          <rect y="5" width="10" height="10" rx="2.5" fill={esmaltes[(i * 2 + 1) % 7]} />
        </g>
      ))}
      {/* Cuadro de una mano */}
      <rect x="232" y="24" width="42" height="52" rx="4" fill={BLANCO} />
      <rect x="236" y="28" width="34" height="44" rx="2" fill={MT} />
      <path
        d="M247 68c0-5-1-9-3-13-2-3-5-7-3-9s5 1 7 4V37c0-3 4-3 4 0v-3c0-3 4-3 4 0v3c0-3 4-3 4 0v4c0-3 4-2 4 0v13c0 6-3 8-3 14z"
        fill="#dba27d"
      />
      <path d="M248 40v-3.5c0-2.3 4-2.3 4 0V40zM252 37v-3.5c0-2.3 4-2.3 4 0V37zM256 40v-3.5c0-2.3 4-2.3 4 0V40zM260 44v-3c0-2.3 4-2.3 4 0v3z" fill={M} />
      {/* Bancos */}
      <Sombra x={84} y={181} rx={34} />
      <Sombra x={216} y={181} rx={34} />
      <rect x="72" y="140" width="32" height="8" rx="4" fill={TINTA} />
      <path d="M88 148v28M74 179h28" stroke={METAL2} strokeWidth="4" strokeLinecap="round" />
      <rect x="196" y="140" width="32" height="8" rx="4" fill={TINTA} />
      <path d="M212 148v28M198 179h28" stroke={METAL2} strokeWidth="4" strokeLinecap="round" />
      {/* Clienta y manicurista, una frente a la otra */}
      <Persona x={38} y={58} s={0.34} cabeza="Wavy" sentada="SkinnyJeans" torso="LongSleeve" piel="clara" tonos={{ A: BLANCO, B: MT, D: "#5b4f8f", E: TINTA2, H: "#4a2a22" }} />
      <Persona x={262} y={58} s={0.34} gira cabeza="Top" sentada="SkinnyJeans" torso="LongSleeve" piel="morena" tonos={{ D: TINTA2, E: TINTA }} />
      {/* La mesa, delante de las piernas */}
      <rect x="100" y="114" width="100" height="6" rx="3" fill={BLANCO} />
      <path d="M100 118.5h100" stroke={TINTA} strokeWidth="3" opacity="0.14" />
      <path d="M108 120h24v58h-24z" fill={BLANCO} />
      <path d="M108 120h24v5h-24z" fill={TINTA} opacity="0.1" />
      <path d="M108 139h24M108 158h24" stroke={MT} strokeWidth="2" />
      <path d="M116 131h8M116 149h8M116 168h8" stroke={METAL2} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M190 120v58" stroke={METAL2} strokeWidth="4" strokeLinecap="round" />
      <rect x="137" y="109" width="26" height="6" rx="3" fill={ML} />
      {/* Lámpara */}
      <path d="M186 114V92l-20-14" fill="none" stroke={TINTA2} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m170 72-24 5 3 8 24-6z" fill={M} />
      <path d="m149 85 21-5 4 28h-34z" fill={BLANCO} opacity="0.4" />
      <rect x="180" y="111" width="12" height="4" rx="2" fill={TINTA2} />
      <rect x="112" y="106" width="6" height="8" rx="1.5" fill="#e27a9b" />
      <rect x="113.5" y="101" width="3" height="5" fill={TINTA} />
      <rect x="121" y="106" width="6" height="8" rx="1.5" fill={M} />
      <rect x="122.5" y="101" width="3" height="5" fill={TINTA} />
    </>
  );
}

function Comida() {
  const pincho = (x: number, y: number, giro = 0) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${giro})`}>
      <path d="M-4 0h38" stroke="#b58a5e" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="2" y="-3.5" width="7" height="7" rx="2" fill="#8a3f2a" />
      <rect x="9.5" y="-3" width="4" height="6" rx="1.5" fill="#6fa05a" />
      <rect x="14" y="-3.5" width="7" height="7" rx="2" fill="#a54e32" />
      <rect x="21.5" y="-3" width="4" height="6" rx="1.5" fill="#e2a33c" />
    </g>
  );
  return (
    <>
      <Cuarto />
      <Sombra x={150} y={186} rx={118} ry={6} />
      <rect x="48" y="30" width="5" height="146" fill={TINTA2} />
      <rect x="247" y="30" width="5" height="146" fill={TINTA2} />
      <rect x="53" y="44" width="194" height="80" fill={BLANCO} opacity="0.55" />
      {/* La pizarra del menú */}
      <rect x="194" y="58" width="46" height="36" rx="3" fill={TINTA} />
      <path d="M200 67h15M200 75h20M200 83h12" stroke={BLANCO} strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      <path d="M228 67h6M228 75h6M228 83h6" stroke={ML} strokeWidth="2.4" strokeLinecap="round" />
      {/* El cocinero */}
      <Persona x={66} y={54} s={0.36} cabeza="Short2" torso="PointingForward" piel="morena" tonos={{ A: BLANCO, B: MT }}>
        <path d="M118 128c14 3 34 3 46 0l12 92h-74z" fill={M} />
        <path d="M118 128c-4-16-1-32 8-44M164 128c-1-16-6-32-14-44" stroke={M} strokeWidth="8" fill="none" />
        <path d="M133 44c-10-12 2-30 18-28 12-10 34-4 34 10 6 6 2 16-4 18z" fill={BLANCO} />
        <path d="M133 44h48l-1 11h-45z" fill={MT} />
      </Persona>
      {/* El plato que entrega */}
      <path d="M150 97h40l-6 7h-28z" fill={BLANCO} />
      <path d="M150 97h40" stroke={METAL} strokeWidth="2" strokeLinecap="round" />
      {pincho(156, 93, -4)}
      {/* La barra */}
      <rect x="40" y="122" width="220" height="9" rx="3" fill={TINTA} />
      <rect x="48" y="131" width="204" height="51" fill={M} />
      <path d="M48 131h204v6H48z" fill={TINTA} opacity="0.22" />
      <path d="M99 137v45M150 137v45M201 137v45" stroke={MD} strokeWidth="2" />
      {/* El asador con pinchos y humo */}
      <path d="M58 106h52l-5 16H63z" fill={TINTA2} />
      <path d="M56 104h56" stroke={METAL2} strokeWidth="3" strokeLinecap="round" />
      <path d="M66 114h36" stroke="#f0863a" strokeWidth="3" strokeLinecap="round" />
      {pincho(66, 100)}
      <path d="M72 92c-5-6 5-9 0-16M86 90c-5-6 5-9 0-16" stroke={BLANCO} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.9" />
      {/* Salsas */}
      <path d="M212 108h9v14h-9zM214.5 101h4v7h-4z" fill="#c9483f" />
      <path d="M225 108h9v14h-9zM227.5 101h4v7h-4z" fill="#e2a33c" />
      {/* El toldo */}
      <g transform="translate(0 -20)">
        <path d="M44 34h212l12 26H32z" fill={BLANCO} />
        {[0, 2, 4, 6].map((i) => {
          const a = 44 + (212 / 7) * i;
          const b = a + 212 / 7;
          const c = 32 + (236 / 7) * i;
          const d = c + 236 / 7;
          return <path key={i} d={`M${a} 34H${b}L${d} 60H${c}z`} fill={M} />;
        })}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const c = 32 + (236 / 7) * i;
          const w = 236 / 7;
          return <path key={i} d={`M${c} 60h${w}v3a${w / 2} 9 0 0 1-${w} 0z`} fill={i % 2 ? MT : MD} />;
        })}
      </g>
    </>
  );
}

function Tienda() {
  return (
    <>
      <Cuarto />
      {/* Repisas con zapatos, bolsos y cajas */}
      <rect x="208" y="28" width="76" height="144" rx="3" fill={BLANCO} />
      <rect x="213" y="33" width="66" height="134" fill={MT} opacity="0.55" />
      <path d="M208 76h76M208 122h76" stroke={BLANCO} strokeWidth="5" />
      <path d="M213 79.5h66M213 125.5h66" stroke={TINTA} strokeWidth="2" opacity="0.12" />
      <path d="M219 73v-7c5 0 6-4 8-4 3 4 8 6 14 7v4zM247 73v-7c5 0 6-4 8-4 3 4 8 6 14 7v4z" fill={TINTA2} />
      <path d="M219 73.5h22M247 73.5h22" stroke={BLANCO} strokeWidth="2" />
      <path d="M223 98h20l3 21h-26z" fill={M} />
      <path d="M227 98c0-10 12-10 12 0" fill="none" stroke={MD} strokeWidth="2.5" />
      <path d="M252 102h20v17h-20z" fill={TINTA2} />
      <path d="M256 102c0-9 12-9 12 0" fill="none" stroke={TINTA} strokeWidth="2.5" />
      <rect x="260" y="107" width="4" height="4" rx="1" fill={METAL} />
      <rect x="219" y="150" width="28" height="17" rx="1.5" fill={ML} />
      <rect x="219" y="150" width="28" height="5" rx="1.5" fill={M} />
      <rect x="252" y="143" width="22" height="8" rx="2" fill={BLANCO} />
      <rect x="252" y="151" width="22" height="8" rx="2" fill={M} />
      <rect x="252" y="159" width="22" height="8" rx="2" fill={BLANCO} />
      {/* El perchero */}
      <Sombra x={62} y={181} rx={52} />
      <path d="M16 178V52M108 178V52M16 54h92M8 179h16M100 179h16" stroke={TINTA2} strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {[30, 54, 80].map((x) => (
        <path key={x} d={`M${x} 54v5l-10 7h20l-10-7`} fill="none" stroke={METAL2} strokeWidth="1.8" strokeLinejoin="round" />
      ))}
      <path d="M22 65h16l-2 18 8 50H16l8-50z" fill={M} />
      <path d="M24 83h12" stroke={MD} strokeWidth="2.5" />
      <path d="M44 66c4-2 6-2 7-2 2 2 4 2 6 0 1 0 3 0 7 2l6 15-6 3-2-6v33H46V78l-2 6-6-3z" fill={BLANCO} />
      <path d="M62 78v33H46v-3h13V72z" fill={MT} />
      <path d="M70 66l8-2 2 5 2-5 8 2 6 18-5 3-3-7v43H72V80l-3 7-5-3z" fill={TINTA2} />
      <path d="M80 69v54M75 104h-3M88 104h-3" stroke={TINTA} strokeWidth="2" />
      {/* La clienta con su bolsa */}
      <Sombra x={150} y={184} rx={32} />
      <Persona x={92} y={22} s={0.38} cabeza="Long" dePie="SweatPants" torso="LongSleeve" piel="clara" tonos={{ A: ML, B: M, D: TINTA2, E: TINTA, H: "#3b2618", Z: BLANCO }} />
      <path d="M191 80c0 6-3 8-3 12M199 80c1 6 4 8 4 12" fill="none" stroke={TINTA2} strokeWidth="2" />
      <path d="M180 92h30l3 36h-36z" fill={M} />
      <path d="M204 92h6l3 36h-9z" fill={MD} />
      <path d="M189 112h12M191.5 108.5 195 106l3.5 2.5" stroke={BLANCO} strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </>
  );
}

function Salud() {
  return (
    <>
      <Cuarto />
      {/* Letrero con la muela */}
      <g transform="translate(-13 -9)">
        <rect x="20" y="24" width="46" height="46" rx="12" fill={BLANCO} />
        <path
          d="M43 36c3-2 6-3 9-2 6 2 6 9 4 14-2 4-2 12-5 13-4 1-3-9-8-9s-4 10-8 9c-3-1-3-9-5-13-2-5-2-12 4-14 3-1 6 0 9 2z"
          fill={M}
        />
        <path d="M35 39c-2 1-2 4-1 6" stroke={BLANCO} strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.8" />
      </g>
      {/* Radiografía en la pantalla */}
      <rect x="212" y="30" width="66" height="44" rx="5" fill={TINTA} />
      <rect x="216" y="34" width="58" height="36" rx="2" fill={TINTA2} />
      <path d="M220 47c18-6 32-6 50 0v5c-18-5-32-5-50 0z" fill={ML} opacity="0.5" />
      {[222, 230, 238, 246, 254, 262].map((x, i) => (
        <path key={x} d={`M${x} ${50 - (i === 2 || i === 3 ? 1.5 : 0)}h6v8c0 4-1.5 6-3 6s-3-2-3-6z`} fill={NIEVE} opacity="0.9" />
      ))}
      <path d="M245 74v12" stroke={TINTA2} strokeWidth="4" />
      {/* Mueble con instrumentos */}
      <rect x="228" y="118" width="58" height="54" rx="3" fill={BLANCO} />
      <rect x="224" y="112" width="66" height="7" rx="2" fill={TINTA} />
      <path d="M228 137h58M228 154h58" stroke={MT} strokeWidth="2" />
      <path d="M251 128h12M251 146h12M251 163h12" stroke={METAL2} strokeWidth="2.5" strokeLinecap="round" />
      <rect x="236" y="98" width="10" height="14" rx="2" fill={ML} />
      <path d="M238 98l-2-9M242 98v-11M245 98l3-8" stroke={METAL2} strokeWidth="2" strokeLinecap="round" />
      <path d="M262 112v-8h16v8z" fill={MT} />
      {/* La lámpara */}
      <path d="M170 0v18l-34 22" fill="none" stroke={METAL2} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m118 36 26-8 6 14-26 9z" fill={TINTA2} />
      <path d="m124 51 26-9 6 40-44 8z" fill={BLANCO} opacity="0.5" />
      {/* El sillón */}
      <Sombra x={154} y={182} rx={56} ry={5} />
      <path d="M126 180c0-5 10-8 26-8s26 3 26 8z" fill={METAL2} />
      <path d="M142 150h20v24h-20z" fill={METAL} />
      <path d="M154 150h8v24h-8z" fill={METAL2} />
      {/* La odontóloga */}
      <Sombra x={74} y={184} rx={32} />
      <Persona x={6} y={22} s={0.38} cabeza="Top" dePie="SkinnyJeans" torso="PointingForward" piel="oscura" tonos={{ A: BLANCO, B: MT, D: ML, E: M, Z: BLANCO }}>
        <path d="M108 200c-6 40-8 60-10 84 30 9 62 8 88 0-2-30-8-60-14-84z" fill={BLANCO} />
        <path d="M140 150c2 40 2 90 0 138" stroke={MT} strokeWidth="4" fill="none" />
        <path d="M156 78c10 2 20 2 28 0l-2 20c-8 8-20 6-26-4z" fill={MT} />
      </Persona>
      <path d="m100 110 5-6c4-3 8-1 11 2l38 38h42c5 0 8 2 11 6l16 18c3 4-2 9-7 6l-22-18h-46c-5 0-9-2-12-5l-36-34c-2-2-2-5 0-7z" fill={M} />
      <path d="m100 117 36 34c3 3 7 5 12 5h46l22 18c5 3 10-2 7-6 1 6-5 10-9 7l-22-14h-46c-6 0-10-2-13-5l-35-34c-1-1-1-3 2-5z" fill={MD} />
      <rect x="92" y="95" width="17" height="9" rx="4.5" fill={MD} transform="rotate(44 100 99)" />
      {/* El paciente, recostado y con la boca abierta */}
      <path d="M150 132c14-3 34-2 47 1 5 1 8 4 11 8l17 23-9 6-20-20h-44z" fill={TINTA2} />
      <path d="m214 168 9-6 5 3 6-8c3 0 4 3 3 6l-6 14c-1 2-3 2-5 1z" fill={BLANCO} />
      <g transform="rotate(-52 152 142)">
        <Persona x={101} y={59} s={0.34} cabeza="Caesar" torso="TurtleNeck" piel="clara" tonos={{ A: ML, B: M, H: "#5a3a24" }} />
        <path d="M151 89h14c4 9 5 18 4 27h-19c-2-9-2-18 1-27z" fill={BLANCO} />
      </g>
      <path d="M110.5 98.5c1.5-1.3 4-.8 4.3 1.3.3 2-1.8 3.2-3.6 2.4z" fill="#7a2333" />
      {/* Espejito en la mano */}
      <path d="m111 74 2.5 22" stroke={METAL2} strokeWidth="2" strokeLinecap="round" />
      <circle cx="113.7" cy="97.5" r="2.2" fill={METAL} />
    </>
  );
}

function Domicilio() {
  return (
    <>
      <rect width="300" height="200" fill="var(--il-w, #ede6ff)" />
      <circle cx="120" cy="40" r="17" fill={BLANCO} opacity="0.9" />
      <path d="M0 172h300v28H0z" fill="var(--il-s, #d5c6fa)" />
      <path d="M0 184h300v16H0z" fill={TINTA} opacity="0.08" />
      {/* La casa */}
      <path d="M172 172V86l54-40 54 40v86z" fill={BLANCO} />
      <path d="M262 73l18 13v86h-18z" fill={MT} opacity="0.6" />
      <path d="M160 92 226 41l66 51 6-8-66-51q-6-4-12 0l-66 51z" fill={MD} />
      <rect x="248" y="38" width="14" height="24" fill={TINTA2} />
      <path d="M184 172v-62q0-4 4-4h26q4 0 4 4v62z" fill={M} />
      <path d="M190 114h22v18h-22zM190 138h22v26h-22z" fill={MD} opacity="0.5" />
      <circle cx="212" cy="142" r="2.5" fill="#ffd98a" />
      <path d="M180 172h42v5h-42z" fill={METAL} />
      <rect x="232" y="108" width="34" height="32" rx="2" fill={MT} />
      <path d="M249 108v32M232 124h34" stroke={BLANCO} strokeWidth="3" />
      <path d="M229 142h40v4h-40z" fill={METAL2} />
      <circle cx="226" cy="76" r="9" fill={MT} stroke={METAL} strokeWidth="2" />
      <path d="M240 172c-3-14 6-20 14-17 5-7 18-5 19 4 8 0 9 9 7 13z" fill="#5f9b7a" />
      <path d="M255 172c-1-8 6-13 12-11 6-1 13 3 13 11z" fill="#4a8265" />
      {/* La camioneta, detrás */}
      <Sombra x={44} y={183} rx={62} ry={5} />
      <path d="M-10 104h70q5 0 8 4l19 27 14 5q5 2 5 7v24q0 4-4 4H-10z" fill={BLANCO} />
      <path d="M-10 148h116v23q0 4-4 4H-10z" fill={MT} />
      <path d="M60 111h3q2 0 4 2l15 22H60z" fill={TINTA2} />
      <path d="M52 104v71" stroke={METAL} strokeWidth="2" />
      <path d="M60 145h8" stroke={METAL2} strokeWidth="3" strokeLinecap="round" />
      <path d="M100 150h6v7h-6z" fill="#ffd98a" />
      <path d="m18 118 11 11m0-11-11 11" stroke={M} strokeWidth="5" strokeLinecap="round" />
      <circle cx="82" cy="176" r="11" fill={TINTA} />
      <circle cx="82" cy="176" r="4.5" fill={METAL} />
      <circle cx="14" cy="176" r="11" fill={TINTA} />
      <circle cx="14" cy="176" r="4.5" fill={METAL} />
      {/* El técnico con su caja de herramientas */}
      <Sombra x={126} y={191} rx={32} />
      <Persona x={68} y={29} s={0.38} cabeza="Caesar" dePie="SkinnyJeans" torso="Jacket2" piel="morena" tonos={{ C: BLANCO, D: TINTA2, E: TINTA, Z: "#6b4a32" }}>
        <path d="M130 50c-4-22 14-34 32-30 12 2 20 12 21 24l22 3c3 6-4 8-10 7l-24-4z" fill={MD} />
        <path d="M130 50c12-5 40-7 53-6l1 8-13-2z" fill={TINTA} opacity="0.35" />
      </Persona>
      <g transform="translate(-6 0)">
        <path d="M82 124v-5q0-3 3-3h12q3 0 3 3v5" fill="none" stroke={TINTA} strokeWidth="3" />
        <path d="M72 124h38v8H72z" fill={MD} />
        <path d="M72 131h38v17q0 3-3 3H75q-3 0-3-3z" fill={M} />
        <rect x="86" y="128" width="10" height="7" rx="1.5" fill={METAL} />
      </g>
    </>
  );
}

function Otro() {
  return (
    <>
      <rect width="300" height="200" fill="var(--il-w, #ede6ff)" />
      <path d="M0 62h34v110H0zM266 46h34v126h-34z" fill="var(--il-s, #d5c6fa)" opacity="0.7" />
      <path d="M8 76h8v10H8zM22 76h6v10h-6zM8 98h8v10H8zM22 98h6v10h-6zM276 62h8v10h-8zM276 84h8v10h-8zM276 106h8v10h-8z" fill={BLANCO} opacity="0.8" />
      <path d="M0 172h300v28H0z" fill="var(--il-s, #d5c6fa)" />
      <path d="M0 184h300v16H0z" fill={TINTA} opacity="0.08" />
      {/* El local */}
      <rect x="40" y="22" width="220" height="150" rx="3" fill={BLANCO} />
      <rect x="40" y="22" width="220" height="32" rx="3" fill={TINTA} />
      <rect x="104" y="33" width="92" height="10" rx="5" fill={BLANCO} />
      <rect x="54" y="84" width="112" height="66" rx="2" fill={MT} />
      <path d="m62 146 44-58h14l-44 58zM96 146l44-58h6l-44 58z" fill={BLANCO} opacity="0.7" />
      <rect x="50" y="150" width="120" height="6" fill={TINTA2} />
      <rect x="54" y="156" width="112" height="16" fill={METAL} opacity="0.6" />
      {/* Lo que se ve en la vitrina: un mostrador y dos lámparas */}
      <path d="M84 84v12M136 84v12" stroke={TINTA2} strokeWidth="2" />
      <path d="M76 104q0-9 8-9t8 9zM128 104q0-9 8-9t8 9z" fill={M} />
      <rect x="70" y="132" width="80" height="18" fill={ML} />
      <rect x="66" y="128" width="88" height="5" rx="1.5" fill={MD} />
      {/* La puerta con el letrero */}
      <rect x="186" y="80" width="54" height="92" fill={TINTA2} />
      <rect x="192" y="86" width="42" height="80" fill={MT} />
      <path d="m196 130 28-42h8l-36 54z" fill={BLANCO} opacity="0.7" />
      <path d="m213 92-9 9h18z" fill="none" stroke={TINTA} strokeWidth="1.5" />
      <rect x="199" y="101" width="28" height="13" rx="2" fill={M} />
      <path d="M204 107.5h18" stroke={BLANCO} strokeWidth="3" strokeLinecap="round" />
      <path d="M229 126v14" stroke={TINTA} strokeWidth="3" strokeLinecap="round" />
      {/* El toldo */}
      <path d="M44 54h212l8 22H36z" fill={M} />
      {[1, 3, 5, 7].map((i) => {
        const a = 44 + (212 / 9) * i;
        const c = 36 + (228 / 9) * i;
        return <path key={i} d={`M${a} 54h${212 / 9}L${c + 228 / 9} 76H${c}z`} fill={BLANCO} />;
      })}
      {Array.from({ length: 9 }, (_, i) => {
        const w = 228 / 9;
        return <path key={i} d={`M${36 + w * i} 76h${w}v2a${w / 2} 7 0 0 1-${w} 0z`} fill={i % 2 ? MT : MD} />;
      })}
      {/* Una mata a cada lado */}
      <Sombra x={246} y={180} rx={18} />
      <path d="M237 160h20l-3 20h-14z" fill={TINTA2} />
      <path d="M247 161c-12-6-13-20-9-26 7 4 9 14 9 26zM247 161c12-6 15-18 12-25-8 4-12 13-12 25zM247 161c-3-12-1-24 3-30 5 8 3 20-3 30z" fill="#5f9b7a" />
      {/* La dueña, en la puerta */}
      <Sombra x={174} y={191} rx={28} />
      <Persona x={222} y={54} s={0.32} gira cabeza="Pony" dePie="SkinnyJeans" torso="Jacket2" piel="clara" tonos={{ A: BLANCO, B: MT, C: M, D: TINTA2, E: TINTA, H: "#3b2618", Z: BLANCO }}>
        <path d="M112 176h58l12 92c-26 7-54 6-76 0z" fill={M} />
        <path d="M120 200h42v24c-14 5-28 5-42 0z" fill={MD} />
      </Persona>
    </>
  );
}

const ESCENAS: Record<Rubro, () => React.ReactElement> = {
  barberia: Barberia,
  belleza: Belleza,
  comida: Comida,
  tienda: Tienda,
  salud: Salud,
  domicilio: Domicilio,
  otro: Otro,
};

export default function Escena({ rubro, className }: { rubro: Rubro; className?: string }) {
  const Dibujo = ESCENAS[rubro];
  return (
    <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
      <Dibujo />
    </svg>
  );
}
