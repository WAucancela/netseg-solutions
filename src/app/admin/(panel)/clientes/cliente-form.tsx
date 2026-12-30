"use client";

import { useActionState, useState } from "react";
import type { ClienteFormState } from "./actions";
import { useConsultaRuc } from "./use-consulta-ruc";

const initialState: ClienteFormState = { error: "" };

type ClienteInicial = {
  ruc: string;
  razonSocial: string;
  nombreComercial: string | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  notas: string | null;
};

export function ClienteForm({
  action,
  inicial,
}: {
  action: (prevState: ClienteFormState, formData: FormData) => Promise<ClienteFormState>;
  inicial?: ClienteInicial;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const { estado: estadoRuc, mensaje: mensajeRuc, buscar } = useConsultaRuc();

  const [ruc, setRuc] = useState(inicial?.ruc ?? "");
  const [razonSocial, setRazonSocial] = useState(inicial?.razonSocial ?? "");
  const [nombreComercial, setNombreComercial] = useState(inicial?.nombreComercial ?? "");
  const [direccion, setDireccion] = useState(inicial?.direccion ?? "");

  // Al quedarse en la página tras guardar (ya no redirige), el navegador resetea el
  // <form> igual que tras un submit nativo exitoso — eso vacía estos campos controlados
  // (no tienen defaultValue) aunque el dato guardado sea correcto. Reasignar el estado no
  // basta: si el nuevo valor es igual al anterior, React no reescribe el DOM y el reset del
  // navegador gana la carrera. Por eso también se fuerza un remount real con `key`.
  const [formKey, setFormKey] = useState(0);
  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    if (state.ok) {
      setRuc(inicial?.ruc ?? "");
      setRazonSocial(inicial?.razonSocial ?? "");
      setNombreComercial(inicial?.nombreComercial ?? "");
      setDireccion(inicial?.direccion ?? "");
      setFormKey((k) => k + 1);
    }
  }

  async function onRucBlur() {
    const resultado = await buscar(ruc);
    if (resultado?.ok) {
      if (!razonSocial.trim()) setRazonSocial(resultado.razonSocial);
      if (!nombreComercial.trim() && resultado.nombreComercial) setNombreComercial(resultado.nombreComercial);
      if (!direccion.trim() && resultado.direccion) setDireccion(resultado.direccion);
    }
  }

  return (
    <form key={formKey} action={formAction} className="admin-card">
      <div className="row2">
        <div className="field">
          <label htmlFor="ruc">RUC o cédula</label>
          <input
            id="ruc"
            name="ruc"
            type="text"
            value={ruc}
            onChange={(e) => setRuc(e.target.value)}
            onBlur={onRucBlur}
            required
          />
          {mensajeRuc && (
            <p
              className={`form-note ${estadoRuc === "error" ? "error" : estadoRuc === "encontrado" ? "ok" : ""}`}
              role="status"
              style={{ margin: "4px 0 0" }}
            >
              {mensajeRuc}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="razonSocial">Razón social</label>
          <input
            id="razonSocial"
            name="razonSocial"
            type="text"
            value={razonSocial}
            onChange={(e) => setRazonSocial(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="nombreComercial">Nombre comercial</label>
        <input
          id="nombreComercial"
          name="nombreComercial"
          type="text"
          value={nombreComercial}
          onChange={(e) => setNombreComercial(e.target.value)}
        />
      </div>
      <div className="row2">
        <div className="field">
          <label htmlFor="email">Correo</label>
          <input id="email" name="email" type="email" defaultValue={inicial?.email ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="telefono">Teléfono</label>
          <input id="telefono" name="telefono" type="tel" defaultValue={inicial?.telefono ?? ""} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="direccion">Dirección</label>
        <input id="direccion" name="direccion" type="text" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="notas">Notas</label>
        <textarea id="notas" name="notas" defaultValue={inicial?.notas ?? ""} rows={3} />
      </div>

      {state.error && <p className="form-note error" role="status">{state.error}</p>}
      {state.ok && <p className="form-note ok" role="status">Guardado.</p>}

      <button className="btn btn-primary" type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar cliente"}
      </button>
    </form>
  );
}
