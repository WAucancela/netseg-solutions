import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { TruckIcon } from "@/components/admin-icons";
import { formatFecha } from "@/lib/dates";

export const dynamic = "force-dynamic";

const ESTADOS = ["BORRADOR", "ENVIADA", "RECIBIDA", "CANCELADA"] as const;
const POR_PAGINA = 50;

export default async function ComprasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const estado = sp.estado ?? "";
  const pagina = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.OrdenCompraWhereInput = {};
  if (estado && (ESTADOS as readonly string[]).includes(estado)) {
    where.estado = estado as (typeof ESTADOS)[number];
  }
  if (q) {
    where.OR = [
      { numero: { contains: q, mode: "insensitive" } },
      { proveedor: { nombre: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [totalRegistros, ordenes] = await Promise.all([
    prisma.ordenCompra.count({ where }),
    prisma.ordenCompra.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { proveedor: true, lineas: true },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
  ]);

  const totalPaginas = Math.max(1, Math.ceil(totalRegistros / POR_PAGINA));
  const hayFiltro = Boolean(q || estado);

  function hrefPagina(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (estado) params.set("estado", estado);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return `/admin/compras${qs ? `?${qs}` : ""}`;
  }

  return (
    <div>
      <div className="admin-page-head">
        <h1>Órdenes de compra</h1>
        <Link href="/admin/compras/nuevo" className="btn btn-primary btn-sm">
          Nueva orden
        </Link>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Número o proveedor..." />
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
          <Link href="/admin/compras" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {ordenes.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <TruckIcon size={22} />
            </span>
            <p>{hayFiltro ? "Ninguna orden coincide con ese filtro." : "No hay órdenes de compra todavía."}</p>
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Proveedor</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {ordenes.map((o) => {
                  const total = o.lineas.reduce((acc, l) => acc + Number(l.cantidad) * Number(l.costoUnitario), 0);
                  return (
                    <tr key={o.id}>
                      <td className="mono">
                        <Link href={`/admin/compras/${o.id}`}>{o.numero}</Link>
                      </td>
                      <td>{o.proveedor.nombre}</td>
                      <td className="mono">${total.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                      <td>
                        <span className={`badge-estado ${o.estado}`}>{o.estado}</span>
                      </td>
                      <td>{formatFecha(o.fecha)}</td>
                    </tr>
                  );
                })}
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
                  {totalRegistros} orden{totalRegistros === 1 ? "" : "es"} — página {pagina} de {totalPaginas}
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
