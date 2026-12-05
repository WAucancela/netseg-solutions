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
      <span className="btn btn-ghost btn-sm" style={{ opacity: 0.5, cursor: "not-allowed" }} title="El cliente no tiene un correo registrado">
        Enviar cotización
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
