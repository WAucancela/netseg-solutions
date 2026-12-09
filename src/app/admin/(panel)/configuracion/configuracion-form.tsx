"use client";

import { useActionState, useState } from "react";
import { guardarHeroImagen, type ConfiguracionFormState } from "./actions";

const initialState: ConfiguracionFormState = { error: "" };

export function ConfiguracionForm({ heroImagenUrl }: { heroImagenUrl: string | null }) {
  const [state, formAction, isPending] = useActionState(guardarHeroImagen, initialState);
  const [preview, setPreview] = useState<string | null>(heroImagenUrl);
  const [quitarImagen, setQuitarImagen] = useState(false);

  function onImagenChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      setQuitarImagen(false);
    }
  }

  return (
    <form action={formAction} className="admin-card">
      <div className="field">
        <label>Foto de fondo del Hero</label>
        <p style={{ fontSize: ".82rem", color: "var(--muted)", marginTop: -2, marginBottom: 10 }}>
          Se muestra de fondo en la portada pública, con un velo oscuro para que el titular siga siendo legible. Sin
          foto, el Hero usa la ilustración de respaldo.
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 160,
              height: 90,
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
              <span style={{ color: "var(--muted)", fontSize: ".72rem", textAlign: "center", padding: 6 }}>
                Sin foto · usa la ilustración
              </span>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <input id="imagen" name="imagen" type="file" accept="image/*" onChange={onImagenChange} />
            {heroImagenUrl && (
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: ".8rem", color: "var(--muted)" }}>
                <input
                  type="checkbox"
                  name="quitarImagen"
                  checked={quitarImagen}
                  onChange={(e) => {
                    setQuitarImagen(e.target.checked);
                    if (e.target.checked) setPreview(null);
                    else setPreview(heroImagenUrl);
                  }}
                />
                Quitar foto y volver a la ilustración
              </label>
            )}
          </div>
        </div>
      </div>

      {state.error && <p className="form-note error" role="status">{state.error}</p>}
      {state.ok && <p className="form-note ok" role="status">Guardado.</p>}

      <button className="btn btn-primary" type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
}
