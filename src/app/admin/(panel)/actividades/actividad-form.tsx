"use client";

import { useActionState } from "react";
import { CATEGORIA_OPCIONES } from "@/lib/taxonomia";
import type { ActividadFormState } from "./actions";

const initialState: ActividadFormState = { error: "" };

type ActividadInicial = {
  categoria: string | null;
  seccion: string;
  nombre: string;
  duracionDiasDefecto: number;
  tipo: string;
  orden: number;
  activo: boolean;
};

export function ActividadForm({
  action,
  inicial,
}: {
  action: (prevState: ActividadFormState, formData: FormData) => Promise<ActividadFormState>;
  inicial?: ActividadInicial;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="admin-card">
      <div className="row2">
        <div className="field">
          <label htmlFor="nombre">Actividad</label>
          <input id="nombre" name="nombre" type="text" defaultValue={inicial?.nombre} placeholder="Ej: Instalación y fijación de cámaras" required />
        </div>
        <div className="field">
          <label htmlFor="seccion">Sección (agrupa en el PDF: PREPARACIÓN, OBRA, ENTREGA...)</label>
          <input id="seccion" name="seccion" type="text" defaultValue={inicial?.seccion} placeholder="Ej: OBRA" required />
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="categoria">Solución (opcional, filtra la sugerencia)</label>
          <select id="categoria" name="categoria" defaultValue={inicial?.categoria ?? ""}>
            <option value="">General (cualquier solución)</option>
            {CATEGORIA_OPCIONES.map((c) => (
              <option key={c.codigo} value={c.codigo}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tipo">Tipo</label>
          <select id="tipo" name="tipo" defaultValue={inicial?.tipo ?? "sitio"}>
            <option value="sitio">Trabajo en sitio</option>
            <option value="taller">Fabricación en taller</option>
            <option value="hito">Hito de entrega</option>
          </select>
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="duracionDiasDefecto">Duración típica (días)</label>
          <input
            id="duracionDiasDefecto"
            name="duracionDiasDefecto"
            type="number"
            min={1}
            defaultValue={inicial?.duracionDiasDefecto ?? 1}
          />
        </div>
        <div className="field">
          <label htmlFor="orden">Orden (en la lista de sugerencias)</label>
          <input id="orden" name="orden" type="number" defaultValue={inicial?.orden ?? 0} />
        </div>
      </div>

      <div className="field">
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" name="activo" defaultChecked={inicial?.activo ?? true} />
          Activa (aparece como sugerencia al armar un cronograma)
        </label>
      </div>

      {state.error && <p className="form-note error" role="status">{state.error}</p>}
      {state.ok && <p className="form-note ok" role="status">Guardado.</p>}

      <button className="btn btn-primary" type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar actividad"}
      </button>
    </form>
  );
}
