"use client";

import { marcarCotizacionEnviada } from "../actions";

export function EnviarCotizacionButton({
  cotizacionId,
  clienteEmail,
  clienteNombre,
  numero,
  pdfUrl,
}: {
  cotizacionId: string;
  clienteEmail: string | null;
  clienteNombre: string;
  numero: string;
  pdfUrl: string;
}) {
  if (!clienteEmail) {
    return (
      <span style={{ display: "inline-flex", flexDirection: "column", gap: 2 }}>
        <button type="button" className="btn btn-ghost btn-sm" disabled aria-describedby="enviar-cotizacion-motivo">
          Enviar cotización
        </button>
        <span id="enviar-cotizacion-motivo" className="form-note" style={{ margin: 0 }}>
          El cliente no tiene un correo registrado
        </span>
      </span>
    );
  }

  const asunto = encodeURIComponent(`Cotización ${numero} — NetSeg Solutions`);
  const cuerpo = encodeURIComponent(
    `Hola ${clienteNombre},\n\nTe compartimos la cotización ${numero}. Puedes revisarla y descargarla desde este link:\n${pdfUrl}\n\nQuedamos atentos a cualquier consulta.\n\nSaludos,\nNetSeg Solutions`
  );

  return (
    <a
      href={`mailto:${clienteEmail}?subject=${asunto}&body=${cuerpo}`}
      className="btn btn-ghost btn-sm"
      onClick={() => {
        // No bloquea la apertura del cliente de correo: se dispara en paralelo.
        marcarCotizacionEnviada(cotizacionId);
      }}
    >
      Enviar cotización
    </a>
  );
}
