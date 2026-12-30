"use client";

import { useActionState, useState } from "react";
import { CATEGORIA_OPCIONES } from "@/lib/taxonomia";
import type { ServicioFormState } from "./actions";

const initialState: ServicioFormState = { error: "" };

type ServicioInicial = {
  nombre: string;
  categoria: string;
  descripcion: string;
  destacado: boolean;
  activo: boolean;
  orden: number;
  items: string[];
  imagenUrl: string | null;
};

export function ServicioForm({
  action,
  inicial,
}: {
  action: (prevState: ServicioFormState, formData: FormData) => Promise<ServicioFormState>;
  inicial?: ServicioInicial;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [preview, setPreview] = useState<string | null>(inicial?.imagenUrl ?? null);
  const [quitarImagen, setQuitarImagen] = useState(false);

  // Al quedarse en la página tras guardar (ya no redirige), el navegador resetea el
  // <form> igual que tras un submit nativo exitoso — eso descuadra el checkbox controlado
  // "quitarImagen". Reasignar el estado no basta: si el valor nuevo es igual al anterior,
  // React no reescribe el DOM y el reset del navegador gana la carrera. Por eso también se
  // fuerza un remount real con `key`.
  const [formKey, setFormKey] = useState(0);
  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    if (state.ok) {
      setQuitarImagen(false);
      setPreview(inicial?.imagenUrl ?? null);
      setFormKey((k) => k + 1);
    }
  }

  function onImagenChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      setQuitarImagen(false);
    }
  }

  return (
    <form key={formKey} action={formAction} className="admin-card">
      <div className="field">
        <label>Foto del servicio</label>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 120,
              height: 80,
              borderRadius: 10,
              border: "1px solid var(--border)",
              background: "var(--surface-2)",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {preview && !quitarImagen ? (
              // eslint-disable-next-line @next/next/no-img-element -- previsualización de archivo local (blob: URL) o imagen remota en Vercel Blob
              <img src={preview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <span style={{ color: "var(--muted)", fontSize: ".72rem", textAlign: "center", padding: 6 }}>Sin foto</span>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <input id="imagen" name="imagen" type="file" accept="image/*" onChange={onImagenChange} />
            {inicial?.imagenUrl && (
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: ".8rem", color: "var(--muted)" }}>
                <input
                  type="checkbox"
                  name="quitarImagen"
                  checked={quitarImagen}
                  onChange={(e) => {
                    setQuitarImagen(e.target.checked);
                    if (e.target.checked) setPreview(null);
                    else setPreview(inicial.imagenUrl);
                  }}
                />
                Quitar foto actual
              </label>
            )}
          </div>
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="nombre">Nombre</label>
          <input id="nombre" name="nombre" type="text" defaultValue={inicial?.nombre} required />
        </div>
        <div className="field">
          <label htmlFor="categoria">Categoría</label>
          <select id="categoria" name="categoria" defaultValue={inicial?.categoria ?? CATEGORIA_OPCIONES[0].codigo}>
            {CATEGORIA_OPCIONES.map((c) => (
              <option key={c.codigo} value={c.codigo}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="descripcion">Descripción</label>
        <textarea id="descripcion" name="descripcion" defaultValue={inicial?.descripcion} rows={3} required />
      </div>

      <div className="field">
        <label htmlFor="items">Puntos de alcance (uno por línea, opcional)</label>
        <textarea id="items" name="items" defaultValue={inicial?.items.join("\n")} rows={4} />
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="orden">Orden</label>
          <input id="orden" name="orden" type="number" defaultValue={inicial?.orden ?? 0} />
        </div>
        <div className="field">
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 24 }}>
            <input type="checkbox" name="destacado" defaultChecked={inicial?.destacado ?? true} />
            Mostrar en servicios principales
          </label>
        </div>
      </div>

      <div className="field">
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" name="activo" defaultChecked={inicial?.activo ?? true} />
          Activo (visible en la página pública)
        </label>
      </div>

      {state.error && <p className="form-note error" role="status">{state.error}</p>}
      {state.ok && <p className="form-note ok" role="status">Guardado.</p>}

      <button className="btn btn-primary" type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar servicio"}
      </button>
    </form>
  );
}
