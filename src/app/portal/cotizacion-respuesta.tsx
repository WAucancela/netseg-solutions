"use client";

import { useTransition } from "react";
import { aceptarCotizacionCliente, rechazarCotizacionCliente } from "./actions";

export function CotizacionRespuesta({ id, numero }: { id: string; numero: string }) {
  const [isPending, startTransition] = useTransition();

  function aceptar() {
    if (!confirm(`¿Confirmas que aceptas la cotización ${numero}?`)) return;
    startTransition(() => aceptarCotizacionCliente(id));
  }

  function rechazar() {
    if (!confirm(`¿Confirmas que rechazas la cotización ${numero}?`)) return;
    startTransition(() => rechazarCotizacionCliente(id, ""));
  }

  return (
    <div style={{ display: "flex", gap: 6 }}>
      <button type="button" className="btn btn-primary btn-xs" onClick={aceptar} disabled={isPending}>
        Aceptar
      </button>
      <button type="button" className="btn btn-ghost btn-xs" onClick={rechazar} disabled={isPending}>
        Rechazar
      </button>
    </div>
  );
}
