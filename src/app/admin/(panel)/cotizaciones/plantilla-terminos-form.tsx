"use client";

import { useActionState, useState } from "react";
import { guardarPlantillaTerminos, type PlantillaFormState } from "./actions";

const initialState: PlantillaFormState = { error: "" };

export type PlantillaInicial = {
  empresaNombre: string;
  empresaRuc: string;
  empresaDireccion: string;
  empresaTagline: string;
  empresaContacto: string;
  empresaCiudad: string;
  garantiaTexto: string;
  formaPagoTexto: string;
  requisitosTexto: string;
  alcanceTexto: string;
  sriEstablecimiento: string;
  sriPuntoEmision: string;
  sriAmbiente: string;
  sriCertificadoCargado: boolean;
};

export function PlantillaTerminosForm({ inicial }: { inicial: PlantillaInicial }) {
  const [state, formAction, isPending] = useActionState(guardarPlantillaTerminos, initialState);
  const [abierto, setAbierto] = useState(false);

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
          <h2 style={{ fontSize: "1rem", marginBottom: 4 }}>Marca y plantilla de términos (PDF)</h2>
          <p style={{ color: "var(--muted)", fontSize: ".82rem" }}>
            Datos de la empresa y texto fijo de garantía / forma de pago / requisitos / alcance que aparece en todas
            las cotizaciones generadas en PDF.
          </p>
        </div>
        <span style={{ color: "var(--accent)", fontSize: ".82rem", whiteSpace: "nowrap", marginLeft: 12 }}>
          {abierto ? "Ocultar" : "Editar"}
        </span>
      </button>

      {abierto && (
        <form action={formAction} style={{ marginTop: 16 }}>
          <div className="row2">
            <div className="field">
              <label htmlFor="empresaNombre">Nombre de la empresa</label>
              <input id="empresaNombre" name="empresaNombre" type="text" defaultValue={inicial.empresaNombre} required />
            </div>
            <div className="field">
              <label htmlFor="empresaCiudad">Ciudad</label>
              <input id="empresaCiudad" name="empresaCiudad" type="text" defaultValue={inicial.empresaCiudad} />
            </div>
          </div>
          <div className="row2">
            <div className="field">
              <label htmlFor="empresaRuc">RUC</label>
              <input id="empresaRuc" name="empresaRuc" type="text" defaultValue={inicial.empresaRuc} />
            </div>
            <div className="field">
              <label htmlFor="empresaDireccion">Dirección</label>
              <input id="empresaDireccion" name="empresaDireccion" type="text" defaultValue={inicial.empresaDireccion} />
            </div>
          </div>
          <div className="row2">
            <div className="field">
              <label htmlFor="empresaTagline">Línea de servicios (bajo el nombre)</label>
              <input id="empresaTagline" name="empresaTagline" type="text" defaultValue={inicial.empresaTagline} />
            </div>
            <div className="field">
              <label htmlFor="empresaContacto">Contacto (correo/teléfono)</label>
              <input id="empresaContacto" name="empresaContacto" type="text" defaultValue={inicial.empresaContacto} />
            </div>
          </div>
          <h3 style={{ fontSize: ".92rem", marginTop: 20, marginBottom: 6 }}>Facturación electrónica (SRI)</h3>
          <p style={{ color: "var(--muted)", fontSize: ".8rem", marginTop: -4, marginBottom: 10 }}>
            El RUC de arriba también se usa como RUC del emisor ante el SRI. La firma del XML y el envío real a los
            web services del SRI todavía no están probados contra un certificado real — subí el tuyo y avisanos para
            validarlo antes de usarlo en producción.
          </p>
          <div className="row2">
            <div className="field">
              <label htmlFor="sriEstablecimiento">Establecimiento</label>
              <input id="sriEstablecimiento" name="sriEstablecimiento" type="text" maxLength={3} defaultValue={inicial.sriEstablecimiento} />
            </div>
            <div className="field">
              <label htmlFor="sriPuntoEmision">Punto de emisión</label>
              <input id="sriPuntoEmision" name="sriPuntoEmision" type="text" maxLength={3} defaultValue={inicial.sriPuntoEmision} />
            </div>
          </div>
          <div className="row2">
            <div className="field">
              <label htmlFor="sriAmbiente">Ambiente</label>
              <select id="sriAmbiente" name="sriAmbiente" defaultValue={inicial.sriAmbiente}>
                <option value="1">Pruebas</option>
                <option value="2">Producción</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="sriCertificadoPassword">Contraseña del certificado (.p12)</label>
              <input
                id="sriCertificadoPassword"
                name="sriCertificadoPassword"
                type="password"
                placeholder={inicial.sriCertificadoCargado ? "•••••••• (sin cambios)" : "Contraseña del .p12"}
                autoComplete="new-password"
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="sriCertificado">
              Certificado de firma electrónica (.p12){inicial.sriCertificadoCargado && " — ya hay uno cargado"}
            </label>
            <input id="sriCertificado" name="sriCertificado" type="file" accept=".p12,.pfx" />
          </div>

          <div className="field">
            <label htmlFor="garantiaTexto">Garantía</label>
            <textarea id="garantiaTexto" name="garantiaTexto" defaultValue={inicial.garantiaTexto} rows={2} />
          </div>
          <div className="field">
            <label htmlFor="formaPagoTexto">Forma de pago</label>
            <textarea id="formaPagoTexto" name="formaPagoTexto" defaultValue={inicial.formaPagoTexto} rows={2} />
          </div>
          <div className="field">
            <label htmlFor="requisitosTexto">Requerimientos previos del cliente (una línea por punto)</label>
            <textarea id="requisitosTexto" name="requisitosTexto" defaultValue={inicial.requisitosTexto} rows={3} />
          </div>
          <div className="field">
            <label htmlFor="alcanceTexto">Alcance</label>
            <textarea id="alcanceTexto" name="alcanceTexto" defaultValue={inicial.alcanceTexto} rows={2} />
          </div>

          {state.error && <p className="form-note error" role="status">{state.error}</p>}
          {state.ok && <p className="form-note ok" role="status">Guardado.</p>}

          <button className="btn btn-primary btn-sm" type="submit" disabled={isPending}>
            {isPending ? "Guardando..." : "Guardar plantilla"}
          </button>
        </form>
      )}
    </div>
  );
}
