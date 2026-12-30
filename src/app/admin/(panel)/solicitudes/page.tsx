import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { ClipboardCheckIcon } from "@/components/admin-icons";
import { formatFechaHora } from "@/lib/dates";

export const dynamic = "force-dynamic";

const TIPO_LABEL: Record<string, string> = {
  INSPECCION: "Inspección",
  COTIZACION: "Cotización",
  SOPORTE: "Soporte técnico",
};

const ESTADOS = ["NUEVA", "EN_PROCESO", "RESUELTA", "CANCELADA"] as const;
const POR_PAGINA = 50;

export default async function SolicitudesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const estado = sp.estado ?? "";
  const pagina = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.SolicitudWhereInput = {};
  if (estado && (ESTADOS as readonly string[]).includes(estado)) {
    where.estado = estado as (typeof ESTADOS)[number];
  }
  if (q) {
    where.OR = [
      { cliente: { razonSocial: { contains: q, mode: "insensitive" } } },
      { descripcion: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, solicitudes] = await Promise.all([
    prisma.solicitud.count({ where }),
    prisma.solicitud.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { cliente: true },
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
    return `/admin/solicitudes${qs ? `?${qs}` : ""}`;
  }

  return (
    <div>
      <div className="admin-page-head">
        <h1>Solicitudes</h1>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Cliente o descripción..." />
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
          <Link href="/admin/solicitudes" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {solicitudes.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <ClipboardCheckIcon size={22} />
            </span>
            <p>
              {hayFiltro
                ? "Ninguna solicitud coincide con ese filtro."
                : "No hay solicitudes todavía. Aparecerán aquí cuando un cliente pida una inspección, cotización o soporte desde su portal."}
            </p>
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Descripción</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {solicitudes.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/admin/solicitudes/${s.id}`}>{s.cliente.razonSocial}</Link>
                    </td>
                    <td>{TIPO_LABEL[s.tipo] ?? s.tipo}</td>
                    <td style={{ fontSize: ".84rem", color: "var(--muted)", maxWidth: 360 }}>{s.descripcion}</td>
                    <td>
                      <span className={`badge-estado ${s.estado}`}>{s.estado}</span>
                    </td>
                    <td>{formatFechaHora(s.createdAt)}</td>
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
                  {total} solicitud{total === 1 ? "" : "es"} — página {pagina} de {totalPaginas}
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
