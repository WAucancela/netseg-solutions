import Link from "next/link";
import { CheckIcon, InfoIcon } from "./icons";
import { Reveal } from "./reveal";

type PaqueteConItems = {
  id: string;
  nombre: string;
  descripcionAlcance: string;
  precioDesde: number | null;
  notaPrecio: string | null;
  destacado: boolean;
  premium: boolean;
  items: { id: string; texto: string }[];
};

function formatPrecio(precio: number | null) {
  if (precio === null) return null;
  return `$${precio.toLocaleString("en-US")}`;
}

export function PackagesSection({ paquetes }: { paquetes: PaqueteConItems[] }) {
  return (
    <section id="productos" className="alt-surface">
      <div className="wrap">
        <Reveal className="section-head">
          <span className="eyebrow">Productos</span>
          <h2>Paquetes de solución según el tamaño de tu sitio.</h2>
          <p className="lede">
            Cada paquete combina equipos, cableado y horas de instalación. El alcance final se ajusta tras el
            diagnóstico técnico; la cotización siempre es a medida.
          </p>
        </Reveal>

        <div className="tier-grid">
          {paquetes.map((p, i) => {
            const precio = formatPrecio(p.precioDesde);
            const cardClass = ["tier-card", p.destacado && "featured", p.premium && "premium"]
              .filter(Boolean)
              .join(" ");
            return (
              <Reveal delay={i * 80} key={p.id}>
                <article className={cardClass}>
                  {p.destacado && <span className="tier-badge">Más solicitado</span>}
                  {p.premium && <span className="tier-badge dark">A la medida</span>}
                  <span className="tier-name">{p.nombre}</span>
                  {precio ? (
                    <span className="tier-price">
                      {precio}
                      <span className="per">instalación desde</span>
                    </span>
                  ) : (
                    <span className="tier-price custom">Cotización personalizada</span>
                  )}
                  {p.notaPrecio && <span className="tier-price-note">{p.notaPrecio}</span>}
                  <p className="tier-scope">{p.descripcionAlcance}</p>
                  <ul className="tier-list">
                    {p.items.map((item) => (
                      <li key={item.id}>
                        <CheckIcon size={16} />
                        {item.texto}
                      </li>
                    ))}
                  </ul>
                  <Link href="#contacto" className={`btn ${p.destacado ? "btn-primary" : "btn-ghost"}`}>
                    Cotizar {p.nombre}
                  </Link>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="secaas-banner">
          <span className="icon">
            <InfoIcon />
          </span>
          <p>
            <strong>¿Prefieres rentar en vez de comprar?</strong> Cualquier paquete está disponible como Seguridad
            como Servicio (SECaaS): pagas una mensualidad que incluye equipo, instalación y soporte, sin inversión
            inicial.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
