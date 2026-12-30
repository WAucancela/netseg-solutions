import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { FolderIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

const ESTADOS = ["PLANIFICADO", "EN_PROGRESO", "COMPLETADO", "CANCELADO"] as const;
const POR_PAGINA = 50;

export default async function ProyectosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const estado = sp.estado ?? "";
  const pagina = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.ProyectoWhereInput = {};
  if (estado && (ESTADOS as readonly string[]).includes(estado)) {
    where.estado = estado as (typeof ESTADOS)[number];
  }
  if (q) {
    where.OR = [
      { nombre: { contains: q, mode: "insensitive" } },
      { cliente: { razonSocial: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [total, proyectos] = await Promise.all([
    prisma.proyecto.count({ where }),
    prisma.proyecto.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { cliente: true, _count: { select: { tareas: true } } },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const hayFiltro = Boolean(q || estado);

  function hrefPagina(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (estado) params.set("estado", estado);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return `/admin/proyectos${qs ? `?${qs}` : ""}`;
  }

  return (
    <div>
      <div className="admin-page-head">
        <h1>Proyectos</h1>
        <Link href="/admin/proyectos/nuevo" className="btn btn-primary btn-sm">
          Nuevo proyecto
        </Link>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Proyecto o cliente..." />
        </div>
        <div className="field" style={{ flex: "0 1 200px", marginBottom: 0 }}>
          <label htmlFor="estado">Estado</label>
          <select id="estado" name="estado" defaultValue={estado}>
            <option value="">Todos los estados</option>
            {ESTADOS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary btn-sm" type="submit">
          Buscar
        </button>
        {hayFiltro && (
          <Link href="/admin/proyectos" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {proyectos.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <FolderIcon size={22} />
            </span>
            <p>
              {hayFiltro
                ? "Ningún proyecto coincide con ese filtro."
                : "No hay proyectos todavía. Se crean desde la ficha de un cliente o aquí mismo."}
            </p>
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Proyecto</th>
                  <th>Cliente</th>
                  <th>Tareas</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {proyectos.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/admin/proyectos/${p.id}`}>{p.nombre}</Link>
                    </td>
                    <td>{p.cliente.razonSocial}</td>
                    <td>{p._count.tareas}</td>
                    <td>
                      <span className={`badge-estado ${p.estado}`}>{p.estado}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPaginas > 1 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  marginTop: 16,
                  paddingTop: 16,
                  borderTop: "1px solid var(--border)",
                }}
              >
                <span style={{ color: "var(--muted)", fontSize: ".82rem" }}>
                  {total} proyecto{total === 1 ? "" : "s"} — página {pagina} de {totalPaginas}
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  {pagina > 1 ? (
                    <Link href={hrefPagina(pagina - 1)} className="btn btn-ghost btn-sm">
                      Anterior
                    </Link>
                  ) : (
                    <button className="btn btn-ghost btn-sm" disabled>
                      Anterior
                    </button>
                  )}
                  {pagina < totalPaginas ? (
                    <Link href={hrefPagina(pagina + 1)} className="btn btn-ghost btn-sm">
                      Siguiente
                    </Link>
                  ) : (
                    <button className="btn btn-ghost btn-sm" disabled>
                      Siguiente
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
