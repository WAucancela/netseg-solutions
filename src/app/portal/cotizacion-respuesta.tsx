"use client";

import { useState, useTransition } from "react";
import { aceptarCotizacionCliente, rechazarCotizacionCliente } from "./actions";

export function CotizacionRespuesta({ id, numero }: { id: string; numero: string }) {
  const [isPending, startTransition] = useTransition();
  const [mostrarRechazo, setMostrarRechazo] = useState(false);
  const [motivo, setMotivo] = useState("");

  function aceptar() {
    if (!confirm(`¿Confirmas que aceptas la cotización ${numero}?`)) return;
    startTransition(() => aceptarCotizacionCliente(id));
  }

  function confirmarRechazo() {
    startTransition(() => rechazarCotizacionCliente(id, motivo));
  }

  if (mostrarRechazo) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6, width: 220 }}>
        <textarea
          aria-label={`Motivo del rechazo de la cotización ${numero}`}
          placeholder="Motivo del rechazo (opcional)"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          rows={2}
          style={{
            width: "100%",
            fontSize: ".8rem",
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: 9,
            padding: "8px 10px",
            resize: "vertical",
          }}
          disabled={isPending}
        />
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" className="btn btn-ghost btn-xs" onClick={() => setMostrarRechazo(false)} disabled={isPending}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary btn-xs" onClick={confirmarRechazo} disabled={isPending}>
            Confirmar rechazo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", gap: 6 }}>
      <button type="button" className="btn btn-primary btn-xs" onClick={aceptar} disabled={isPending}>
        Aceptar
      </button>
      <button type="button" className="btn btn-ghost btn-xs" onClick={() => setMostrarRechazo(true)} disabled={isPending}>
        Rechazar
      </button>
    </div>
  );
}
