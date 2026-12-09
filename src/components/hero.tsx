import Image from "next/image";
import { CheckIcon } from "./icons";

const SPECS: [string, string][] = [
  ["Cámaras IP", "24 puntos · PoE"],
  ["Enlace troncal", "Fibra óptica"],
  ["Control de acceso", "3 zonas sincronizadas"],
  ["Certificación", "Baja tensión"],
];

export function Hero({ imagenUrl }: { imagenUrl?: string | null }) {
  return (
    <header className="hero">
      {imagenUrl ? (
        <>
          <Image src={imagenUrl} alt="" fill priority sizes="100vw" className="hero-photo" />
          <div className="hero-veil" aria-hidden="true" />
        </>
      ) : (
        <svg className="hero-grid" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="1200" height="600" fill="url(#grid)" />
          <g stroke="var(--accent)" strokeWidth="1.4" fill="none" opacity=".4">
            <path className="hero-line" style={{ animationDelay: "0ms" }} d="M0 420 L260 420 L300 380 L520 380" />
            <path className="hero-line" style={{ animationDelay: "180ms" }} d="M120 600 L120 460 L220 380 L220 260" />
            <path className="hero-line" style={{ animationDelay: "360ms" }} d="M900 0 L900 140 L1020 220 L1200 220" />
          </g>
          <g fill="var(--accent)" opacity=".6">
            <circle className="hero-node" style={{ animationDelay: "650ms" }} cx="260" cy="420" r="4" />
            <circle className="hero-node" style={{ animationDelay: "780ms" }} cx="520" cy="380" r="4" />
            <circle className="hero-node" style={{ animationDelay: "830ms" }} cx="220" cy="260" r="4" />
            <circle className="hero-node" style={{ animationDelay: "960ms" }} cx="1020" cy="220" r="4" />
          </g>
        </svg>
      )}

      <div className="wrap hero-inner">
        <div>
          <span className="eyebrow">Seguridad electrónica · Infraestructura de redes</span>
          <h1>
            Sistemas de seguridad y redes que tu operación <span className="accent">no nota</span> hasta que los
            necesita.
          </h1>
          <p className="lede">
            Diseñamos e instalamos videovigilancia, control de acceso, cableado estructurado y redes para empresas,
            condominios e industria — con planos as-built, equipos certificados y soporte real después de la
            entrega.
          </p>
          <div className="hero-actions">
            <a href="#contacto" className="btn btn-primary">
              Solicitar cotización
            </a>
            <a href="#servicios" className="btn btn-ghost">
              Ver servicios
            </a>
          </div>
          <div className="trust-badges">
            <span className="trust-badge">
              <CheckIcon />
              Técnicos certificados en baja tensión
            </span>
            <span className="trust-badge">
              <CheckIcon />
              Cobertura a nivel nacional
            </span>
            <span className="trust-badge">
              <CheckIcon />
              Facturación electrónica SRI
            </span>
          </div>
        </div>

        <div className="spec-sheet" role="img" aria-label="Ficha técnica ilustrativa de infraestructura">
          <div className="spec-sheet-head">Ficha Técnica · Infraestructura</div>
          {SPECS.map(([label, value]) => (
            <div key={label} className="spec-row">
              <span className="spec-label">{label}</span>
              <span className="spec-value mono">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
