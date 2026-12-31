"use client";

import { useActionState } from "react";
import type { FraseFormState } from "./actions";

const initialState: FraseFormState = { error: "" };

type FraseInicial = { tipo: string; texto: string; orden: number; activo: boolean };

export function FraseForm({
  action,
  inicial,
}: {
  action: (prevState: FraseFormState, formData: FormData) => Promise<FraseFormState>;
  inicial?: FraseInicial;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="admin-card">
      <div className="row2">
        <div className="field">
          <label htmlFor="tipo">Campo donde aparece</label>
          <select id="tipo" name="tipo" defaultValue={inicial?.tipo ?? "nota"}>
            <option value="nota">Notas adicionales a los términos</option>
            <option value="forma_pago">Forma de pago</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="orden">Orden (en la lista de sugerencias)</label>
          <input id="orden" name="orden" type="number" defaultValue={inicial?.orden ?? 0} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="texto">Texto</label>
        <textarea id="texto" name="texto" defaultValue={inicial?.texto} rows={2} required />
      </div>

      <div className="field">
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" name="activo" defaultChecked={inicial?.activo ?? true} />
          Activa (aparece como sugerencia al armar una cotización)
        </label>
      </div>

      {state.error && <p className="form-note error" role="status">{state.error}</p>}
      {state.ok && <p className="form-note ok" role="status">Guardado.</p>}

      <button className="btn btn-primary" type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar frase"}
      </button>
    </form>
  );
}
