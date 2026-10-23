import { Reveal } from "./reveal";

const PASOS = [
  {
    num: "01",
    titulo: "Diagnóstico técnico",
    texto: "Levantamiento en sitio: planos, puntos ciegos, cableado existente y requerimientos de conectividad.",
  },
  {
    num: "02",
    titulo: "Diseño de solución",
    texto: "Propuesta con equipos, topología de red y presupuesto detallado por partida.",
  },
  {
    num: "03",
    titulo: "Instalación certificada",
    texto: "Ejecución con técnicos de baja tensión y pruebas de enlace documentadas.",
  },
  {
    num: "04",
    titulo: "Soporte continuo",
    texto: "Monitoreo, mantenimiento programado y mesa de ayuda post-instalación.",
  },
];

export function ProcessSection() {
  return (
    <section id="proceso">
      <div className="wrap">
        <Reveal className="section-head">
          <span className="eyebrow">Proceso</span>
          <h2>De la visita técnica al soporte continuo.</h2>
        </Reveal>
        <div className="process">
          {PASOS.map((p, i) => (
            <Reveal delay={i * 90} key={p.num}>
              <div className="pstep">
                <span className="num mono">{p.num}</span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
