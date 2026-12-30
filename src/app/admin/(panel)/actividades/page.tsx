import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { CATEGORIAS } from "@/lib/taxonomia";
import { ClipboardCheckIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

const TIPO_LABEL: Record<string, string> = { sitio: "Trabajo en sitio", taller: "Fabricación en taller", hito: "Hito de entrega" };

export default async function ActividadesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoria?: string; activo?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const categoria = sp.categoria ?? "";
  const activo = sp.activo ?? "";

  const where: Prisma.ActividadCatalogoWhereInput = {};
  if (categoria) where.categoria = categoria;
  if (activo === "si") where.activo = true;
  if (activo === "no") where.activo = false;
  if (q) where.OR = [{ nombre: { contains: q, mode: "insensitive" } }, { seccion: { contains: q, mode: "insensitive" } }];

  const actividades = await prisma.actividadCatalogo.findMany({
    where,
    orderBy: [{ categoria: "asc" }, { orden: "asc" }, { nombre: "asc" }],
  });
  const hayFiltro = Boolean(q || categoria || activo);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Actividades de cronograma</h1>
        <Link href="/admin/actividades/nueva" className="btn btn-primary btn-sm">
          Nueva actividad
        </Link>
      </div>
      <p style={{ color: "var(--muted)", fontSize: ".86rem", marginTop: -10, marginBottom: 16 }}>
        Catálogo de actividades frecuentes para el cronograma de las cotizaciones. Al seleccionar una desde &quot;Nueva
        cotización&quot; se copian sus valores (sección, duración, tipo) como punto de partida editable — editar o
        borrar una entrada de aquí no afecta cronogramas ya guardados.
      </p>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Nombre o sección..." />
        </div>
        <div className="field" style={{ flex: "0 1 220px", marginBottom: 0 }}>
          <label htmlFor="categoria">Solución</label>
          <select id="categoria" name="categoria" defaultValue={categoria}>
            <option value="">Todas</option>
            {Object.entries(CATEGORIAS).map(([codigo, etiqueta]) => (
              <option key={codigo} value={codigo}>
                {etiqueta}
              </option>
            ))}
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
          <Link href="/admin/actividades" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {actividades.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <ClipboardCheckIcon size={22} />
            </span>
            <p>
              {hayFiltro
                ? "Ninguna actividad coincide con ese filtro."
                : "No hay actividades en el catálogo todavía."}
            </p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Actividad</th>
                <th>Sección</th>
                <th>Solución</th>
                <th>Duración</th>
                <th>Tipo</th>
                <th>Activa</th>
              </tr>
            </thead>
            <tbody>
              {actividades.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link href={`/admin/actividades/${a.id}`}>{a.nombre}</Link>
                  </td>
                  <td>{a.seccion}</td>
                  <td>{a.categoria ? CATEGORIAS[a.categoria as keyof typeof CATEGORIAS] ?? a.categoria : "General"}</td>
                  <td className="mono">{a.duracionDiasDefecto} d</td>
                  <td>{TIPO_LABEL[a.tipo] ?? a.tipo}</td>
                  <td>
                    <span className={`badge-estado ${a.activo ? "ACTIVO" : "CANCELADO"}`}>
                      {a.activo ? "Activa" : "Inactiva"}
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
