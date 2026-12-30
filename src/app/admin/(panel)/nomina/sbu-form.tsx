"use client";

import { useActionState, useState } from "react";
import { guardarSbu, type SbuFormState } from "./actions";

const initialState: SbuFormState = { error: "" };

export function SbuForm({ sbuActual }: { sbuActual: number | null }) {
  const [state, formAction, isPending] = useActionState(guardarSbu, initialState);
  const [abierto, setAbierto] = useState(sbuActual === null);

  return (
    <div className="admin-card" style={{ marginBottom: 16 }}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          width: "100%",
          textAlign: "left",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h2 style={{ fontSize: "1rem", marginBottom: 4 }}>Configuración de nómina</h2>
          <p style={{ color: "var(--muted)", fontSize: ".82rem" }}>
            {sbuActual !== null
              ? `Salario Básico Unificado vigente: $${sbuActual.toFixed(2)} (usado para el décimo cuarto).`
              : "Sin configurar — no se puede generar un rol de pagos hasta que confirmes el SBU vigente."}
          </p>
        </div>
        <span style={{ color: "var(--accent)", fontSize: ".82rem", whiteSpace: "nowrap", marginLeft: 12 }}>
          {abierto ? "Ocultar" : "Editar"}
        </span>
      </button>

      {abierto && (
        <form action={formAction} style={{ marginTop: 16, maxWidth: 280 }}>
          <div className="field">
            <label htmlFor="sbu">SBU vigente ($, confirma con tu contador cada enero)</label>
            <input id="sbu" name="sbu" type="number" step="0.01" min="0" defaultValue={sbuActual ?? ""} required />
          </div>
          {state.error && (
            <p className="form-note error" role="status">
              {state.error}
            </p>
          )}
          {state.ok && (
            <p className="form-note ok" role="status">
              Guardado.
            </p>
          )}
          <button className="btn btn-primary btn-sm" type="submit" disabled={isPending}>
            {isPending ? "Guardando..." : "Guardar SBU"}
          </button>
        </form>
      )}
    </div>
  );
}
