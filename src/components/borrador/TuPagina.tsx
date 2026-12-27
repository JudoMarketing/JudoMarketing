import { useId, useState } from "react";
import { dictBorrador, type Necesidad, type Pais, type Paleta, type Rubro } from "@/content/borrador";
import Escena from "./Escenas";

/**
 * La muestra: una página dibujada en HTML que se arma con lo que la persona va
 * respondiendo (su nombre, su rubro, sus funciones, sus colores). Dice
 * «Muestra» arriba y abajo: no es el borrador. En el teléfono va compacta
 * (solo la portada) y se abre con un botón; en la computadora va completa.
 */

export type DatosMuestra = {
  rubro: Rubro | "";
  otroTipo: string;
  negocio: string;
  pais: Pais | "";
  otroPais: string;
  ciudad: string;
  necesidades: Necesidad[];
  historia: string;
  redes: string;
  paleta: Paleta | "";
};

const recorta = (t: string, n: number) => (t.length > n ? `${t.slice(0, n).trimEnd()}…` : t);

function Seccion({ id, t }: { id: Necesidad; t: ReturnType<typeof dictBorrador>["vista"] }) {
  return (
    <div className="bf-web-seccion bf-aparece">
      <b>{t.seccion[id]}</b>
      {id === "citas" && (
        <>
          <div className="bf-web-dias">
            {t.dias.map((d, i) => (
              <span key={d} className={i === 2 ? "va" : undefined}>
                {d}
                <i>{12 + i}</i>
              </span>
            ))}
          </div>
          <div className="bf-web-horas">
            {["10:00", "11:30", "2:00", "4:30"].map((h, i) => (
              <span key={h} className={i === 1 ? "va" : undefined}>
                {h}
              </span>
            ))}
          </div>
        </>
      )}
      {id === "tienda" && (
        <div className="bf-web-productos">
          {[0, 1, 2].map((i) => (
            <span key={i}>
              <svg viewBox="0 0 60 44" aria-hidden="true">
                <rect width="60" height="44" fill="var(--il-w)" />
                {i === 0 && <path d="M20 19h20l3 18H17zM24 19c0-10 12-10 12 0" fill="var(--il-a)" stroke="var(--il-d)" strokeWidth="1.5" />}
                {i === 1 && <path d="M22 12l5-3q3 3 6 0l5 3 5 8-4 2.5-2-3V36H23V19.5l-2 3-4-2.5z" fill="var(--il-l)" />}
                {i === 2 && <path d="M14 32v-9c6 0 8-5 10-6 4 5 12 8 22 9v6z" fill="var(--il-d)" />}
              </svg>
              <em />
              <em className="precio" />
            </span>
          ))}
        </div>
      )}
      {id === "catalogo" && (
        <div className="bf-web-lista">
          {[78, 60, 70].map((w) => (
            <span key={w}>
              <i />
              <em style={{ width: `${w}%` }} />
              <em className="precio" />
            </span>
          ))}
        </div>
      )}
      {id === "delivery" && (
        <div className="bf-web-pedido">
          {t.pedido.map((p, i) => (
            <span key={p} className={i < 2 ? "va" : undefined}>
              <i />
              {p}
            </span>
          ))}
        </div>
      )}
      {id === "cotizador" && (
        <div className="bf-web-cotiza">
          <em />
          <em />
          <span>{t.accion.cotizador}</span>
        </div>
      )}
    </div>
  );
}

export default function TuPagina({ locale, d, siempreAbierta }: { locale: string; d: DatosMuestra; siempreAbierta?: boolean }) {
  const { form, vista: t } = dictBorrador(locale);
  const [abierta, setAbierta] = useState(false);
  const id = useId();

  const rubro: Rubro = d.rubro || "otro";
  const negocio = d.negocio.trim();
  const linea = d.rubro === "otro" && d.otroTipo.trim() ? d.otroTipo.trim() : d.rubro ? form.rubros[d.rubro].linea : "";
  const pais = d.pais === "otro" ? d.otroPais.trim() : d.pais ? form.paises[d.pais] : "";
  const lugar = [d.ciudad.trim(), pais].filter(Boolean).join(", ");
  const paleta = d.paleta && d.paleta !== "logo" && d.paleta !== "libre" ? d.paleta : "morado";
  const historia = d.historia.trim();
  const redes = d.redes.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "");
  // La acción de la portada: la función que más le sirve a su rubro, si la marcó
  const principal =
    d.rubro && d.necesidades.includes(form.rubros[d.rubro].sugerida) ? form.rubros[d.rubro].sugerida : d.necesidades[0];

  return (
    <div className={`bf-muestra${abierta || siempreAbierta ? " es-abierta" : ""}`}>
      <div id={id} role="img" aria-label={`${t.de(negocio || t.negocio)}. ${t.nota}`} className={`bf-web bf-paleta-${paleta}`}>
        <div className="bf-web-barra" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{t.etiqueta}</span>
        </div>
        <div className="bf-web-pagina" aria-hidden="true">
          <div className="bf-web-nav">
            <strong>{recorta(negocio || t.negocio, 22)}</strong>
            <span>
              {d.necesidades.slice(0, 2).map((n) => (
                <i key={n} className="bf-aparece">
                  {t.menu[n]}
                </i>
              ))}
            </span>
          </div>
          <div className="bf-web-hero">
            <div className="bf-web-texto">
              {lugar && <small className="bf-aparece">{recorta(lugar, 34)}</small>}
              <strong className={!negocio ? "vacio" : negocio.length > 20 ? "largo" : undefined}>{recorta(negocio || t.negocio, 44)}</strong>
              {linea ? <p key={linea} className="bf-aparece">{recorta(linea, 40)}</p> : <p className="bf-web-raya" />}
              <span key={principal ?? "nada"} className="bf-web-btn bf-aparece">
                {t.accion[principal ?? "nada"]}
              </span>
            </div>
            <div key={rubro} className={`bf-web-escena bf-aparece${d.rubro ? "" : " vacia"}`}>
              <Escena rubro={rubro} />
            </div>
          </div>
          <div className="bf-web-mas">
            {d.necesidades.length === 0 && !historia && <div className="bf-web-vacio">{t.vacio}</div>}
            {d.necesidades.map((n) => (
              <Seccion key={n} id={n} t={t} />
            ))}
            {historia && (
              <div className="bf-web-seccion bf-aparece">
                <b>{t.sobre}</b>
                <p>{recorta(historia, 170)}</p>
              </div>
            )}
            <div className="bf-web-pie">
              <span>{recorta(negocio || t.negocio, 28)}</span>
              {redes && <span>{recorta(redes, 30)}</span>}
            </div>
          </div>
        </div>
      </div>
      <div className="bf-muestra-pie">
        <p>{t.nota}</p>
        {!siempreAbierta && (
          <button type="button" onClick={() => setAbierta((v) => !v)} aria-expanded={abierta} aria-controls={id}>
            {abierta ? t.menos : t.completa}
          </button>
        )}
      </div>
    </div>
  );
}
