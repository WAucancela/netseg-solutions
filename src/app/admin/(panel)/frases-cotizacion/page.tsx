import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { ListIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

const TIPO_LABEL: Record<string, string> = { nota: "Notas adicionales", forma_pago: "Forma de pago" };

export default async function FrasesCotizacionPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string; activo?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const tipo = sp.tipo ?? "";
  const activo = sp.activo ?? "";

  const where: Prisma.FraseCotizacionWhereInput = {};
  if (tipo) where.tipo = tipo;
  if (activo === "si") where.activo = true;
  if (activo === "no") where.activo = false;
  if (q) where.texto = { contains: q, mode: "insensitive" };

  const frases = await prisma.fraseCotizacion.findMany({
    where,
    orderBy: [{ tipo: "asc" }, { orden: "asc" }, { createdAt: "asc" }],
  });
  const hayFiltro = Boolean(q || tipo || activo);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Frases de cotización</h1>
        <Link href="/admin/frases-cotizacion/nueva" className="btn btn-primary btn-sm">
          Nueva frase
        </Link>
      </div>
      <p style={{ color: "var(--muted)", fontSize: ".86rem", marginTop: -10, marginBottom: 16 }}>
        Catálogo de frases frecuentes para los campos &quot;Notas adicionales&quot; y &quot;Forma de pago&quot; de las
        cotizaciones. Al insertar una se copia su texto tal cual — editable libremente después, sin vínculo en vivo a
        esta entrada.
      </p>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Texto de la frase..." />
        </div>
        <div className="field" style={{ flex: "0 1 220px", marginBottom: 0 }}>
          <label htmlFor="tipo">Campo</label>
          <select id="tipo" name="tipo" defaultValue={tipo}>
            <option value="">Todos</option>
            <option value="nota">Notas adicionales</option>
            <option value="forma_pago">Forma de pago</option>
          </select>
        </div>
        <div className="field" style={{ flex: "0 1 160px", marginBottom: 0 }}>
          <label htmlFor="activo">Estado</label>
          <select id="activo" name="activo" defaultValue={activo}>
            <option value="">Todos</option>
            <option value="si">Activas</option>
            <option value="no">Inactivas</option>
          </select>
        </div>
        <button className="btn btn-primary btn-sm" type="submit">
          Buscar
        </button>
        {hayFiltro && (
          <Link href="/admin/frases-cotizacion" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {frases.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <ListIcon size={22} />
            </span>
            <p>{hayFiltro ? "Ninguna frase coincide con ese filtro." : "No hay frases en el catálogo todavía."}</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Texto</th>
                <th>Campo</th>
                <th>Activa</th>
              </tr>
            </thead>
            <tbody>
              {frases.map((f) => (
                <tr key={f.id}>
                  <td>
                    <Link href={`/admin/frases-cotizacion/${f.id}`}>{f.texto}</Link>
                  </td>
                  <td>{TIPO_LABEL[f.tipo] ?? f.tipo}</td>
                  <td>
                    <span className={`badge-estado ${f.activo ? "ACTIVO" : "CANCELADO"}`}>
                      {f.activo ? "Activa" : "Inactiva"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
