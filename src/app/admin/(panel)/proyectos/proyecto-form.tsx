"use client";

import { useActionState } from "react";
import type { ProyectoFormState } from "./actions";

const initialState: ProyectoFormState = { error: "" };

type ProyectoInicial = {
  clienteId: string;
  nombre: string;
  descripcion: string | null;
  estado: string;
  presupuestoAprobado: number | null;
  margenMetaPct: number | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  solicitudId: string | null;
  cotizacionId: string | null;
};

export function ProyectoForm({
  action,
  clientes,
  clientePreseleccionado,
  nombrePreseleccionado,
  descripcionPreseleccionada,
  solicitudIdPreseleccionado,
  cotizacionIdPreseleccionado,
  inicial,
}: {
  action: (prevState: ProyectoFormState, formData: FormData) => Promise<ProyectoFormState>;
  clientes: { id: string; razonSocial: string }[];
  clientePreseleccionado?: string;
  nombrePreseleccionado?: string;
  descripcionPreseleccionada?: string;
  solicitudIdPreseleccionado?: string;
  cotizacionIdPreseleccionado?: string;
  inicial?: ProyectoInicial;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const solicitudId = inicial?.solicitudId ?? solicitudIdPreseleccionado ?? "";
  const cotizacionId = inicial?.cotizacionId ?? cotizacionIdPreseleccionado ?? "";

  return (
    <form action={formAction} className="admin-card">
      {solicitudId && <input type="hidden" name="solicitudId" value={solicitudId} />}
      {cotizacionId && <input type="hidden" name="cotizacionId" value={cotizacionId} />}
      {!inicial && cotizacionIdPreseleccionado && (
        <p className="form-note" role="status" style={{ marginBottom: 14, color: "var(--accent)" }}>
          Este proyecto se está creando a partir de una cotización aceptada. Revisa y completa los datos antes de
          guardar.
        </p>
      )}
      <div className="row2">
        <div className="field">
          <label htmlFor="clienteId">Cliente</label>
          <select id="clienteId" name="clienteId" defaultValue={inicial?.clienteId ?? clientePreseleccionado ?? ""} required>
            <option value="" disabled>
              Selecciona un cliente
            </option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.razonSocial}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nombre">Nombre del proyecto</label>
          <input id="nombre" name="nombre" type="text" defaultValue={inicial?.nombre ?? nombrePreseleccionado ?? ""} required />
        </div>
      </div>

      <div className="field">
        <label htmlFor="descripcion">Descripción</label>
        <textarea
          id="descripcion"
          name="descripcion"
          defaultValue={inicial?.descripcion ?? descripcionPreseleccionada ?? ""}
          rows={2}
        />
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="estado">Estado</label>
          <select id="estado" name="estado" defaultValue={inicial?.estado ?? "PLANIFICADO"}>
            <option value="PLANIFICADO">Planificado</option>
            <option value="EN_PROGRESO">En progreso</option>
            <option value="COMPLETADO">Completado</option>
            <option value="CANCELADO">Cancelado</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="presupuestoAprobado">Presupuesto aprobado</label>
          <input
            id="presupuestoAprobado"
            name="presupuestoAprobado"
            type="number"
            step="0.01"
            defaultValue={inicial?.presupuestoAprobado ?? ""}
          />
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="margenMetaPct">Margen meta (%)</label>
          <input id="margenMetaPct" name="margenMetaPct" type="number" step="0.1" defaultValue={inicial?.margenMetaPct ?? ""} />
        </div>
        <div />
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="fechaInicio">Fecha de inicio</label>
          <input
            id="fechaInicio"
            name="fechaInicio"
            type="date"
            defaultValue={inicial?.fechaInicio ? inicial.fechaInicio.slice(0, 10) : ""}
          />
        </div>
        <div className="field">
          <label htmlFor="fechaFin">Fecha de fin</label>
          <input id="fechaFin" name="fechaFin" type="date" defaultValue={inicial?.fechaFin ? inicial.fechaFin.slice(0, 10) : ""} />
        </div>
      </div>

      {state.error && <p className="form-note error" role="status">{state.error}</p>}
      {state.ok && <p className="form-note ok" role="status">Guardado.</p>}

      <button className="btn btn-primary" type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar proyecto"}
      </button>
    </form>
  );
}
