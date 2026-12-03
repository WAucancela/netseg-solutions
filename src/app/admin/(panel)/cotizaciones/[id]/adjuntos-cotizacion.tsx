"use client";

import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { registrarAdjuntoCotizacion, eliminarAdjuntoCotizacion } from "./adjuntos-actions";
import { TrashIcon } from "@/components/admin-icons";

type Adjunto = { id: string; nombre: string; url: string };

export function AdjuntosCotizacion({ cotizacionId, adjuntos }: { cotizacionId: string; adjuntos: Adjunto[] }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSubiendo(true);
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/cotizaciones-adjuntos",
      });
      await registrarAdjuntoCotizacion(cotizacionId, file.name, blob.url);
    } catch {
      setError("No se pudo subir el archivo. Probá de nuevo.");
    } finally {
      setSubiendo(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="admin-card" style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <strong style={{ fontSize: ".9rem" }}>Fotos y adjuntos del sitio</strong>
        <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer" }}>
          {subiendo ? "Subiendo..." : "Agregar archivo"}
          <input
            ref={inputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={onFileChange}
            disabled={subiendo}
            style={{ display: "none" }}
          />
        </label>
      </div>
      {error && (
        <p className="form-note" style={{ color: "var(--danger, #c0392b)" }}>
          {error}
        </p>
      )}
      {adjuntos.length === 0 ? (
        <p style={{ color: "var(--muted)", fontSize: ".84rem" }}>Todavía no hay fotos ni adjuntos.</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {adjuntos.map((a) => (
            <div key={a.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 8, width: 140 }}>
              <a href={a.url} target="_blank" rel="noopener noreferrer" style={{ display: "block" }}>
                {/\.(jpe?g|png|webp|heic)$/i.test(a.nombre) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.url} alt={a.nombre} style={{ width: "100%", height: 90, objectFit: "cover", borderRadius: 4 }} />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: 90,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "var(--surface-2)",
                      borderRadius: 4,
                      fontSize: ".72rem",
                      color: "var(--muted)",
                    }}
                  >
                    PDF
                  </div>
                )}
              </a>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 6, gap: 4 }}>
                <span style={{ fontSize: ".72rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={a.nombre}>
                  {a.nombre}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  aria-label={`Eliminar ${a.nombre}`}
                  onClick={() => eliminarAdjuntoCotizacion(a.id)}
                >
                  <TrashIcon size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
