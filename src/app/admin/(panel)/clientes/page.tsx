import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { BuildingIcon } from "@/components/admin-icons";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

const POR_PAGINA = 50;

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const pagina = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.ClienteWhereInput = q
    ? {
        OR: [
          { razonSocial: { contains: q, mode: "insensitive" } },
          { ruc: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [total, clientes] = await Promise.all([
    prisma.cliente.count({ where }),
    prisma.cliente.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { proyectos: true, activos: true, cotizaciones: true } } },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  function hrefPagina(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return `/admin/clientes${qs ? `?${qs}` : ""}`;
  }

  return (
    <div>
      <div className="admin-page-head">
        <h1>Clientes</h1>
        <Link href="/admin/clientes/nuevo" className="btn btn-primary btn-sm">
          Nuevo cliente
        </Link>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Razón social o RUC..." />
        </div>
        <button className="btn btn-primary btn-sm" type="submit">
          Buscar
        </button>
        {q && (
          <Link href="/admin/clientes" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {clientes.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <BuildingIcon size={22} />
            </span>
            <p>
              {q
                ? "Ningún cliente coincide con ese filtro."
                : "Todavía no hay clientes. Se crean a mano o convirtiendo un prospecto desde su detalle."}
            </p>
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Razón social</th>
                  <th>RUC</th>
                  <th>Proyectos</th>
                  <th>Activos</th>
                  <th>Cotizaciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/clientes/${c.id}`}>{c.razonSocial}</Link>
                    </td>
                    <td className="mono">{c.ruc}</td>
                    <td>{c._count.proyectos}</td>
                    <td>{c._count.activos}</td>
                    <td>{c._count.cotizaciones}</td>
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
                  {total} cliente{total === 1 ? "" : "s"} — página {pagina} de {totalPaginas}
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
