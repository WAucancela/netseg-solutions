import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { FileSignatureIcon, PencilIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

const ESTADOS = ["ACTIVO", "PAUSADO", "CANCELADO"] as const;
const POR_PAGINA = 50;

export default async function ContratosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const estado = sp.estado ?? "";
  const pagina = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.ContratoWhereInput = {};
  if (estado && (ESTADOS as readonly string[]).includes(estado)) {
    where.estado = estado as (typeof ESTADOS)[number];
  }
  if (q) {
    where.clienteNombre = { contains: q, mode: "insensitive" };
  }

  const [total, contratos] = await Promise.all([
    prisma.contrato.count({ where }),
    prisma.contrato.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { paquete: true },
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
    return `/admin/contratos${qs ? `?${qs}` : ""}`;
  }

  return (
    <div>
      <div className="admin-page-head">
        <h1>Contratos</h1>
        <Link href="/admin/contratos/nuevo" className="btn btn-primary btn-sm">
          Nuevo contrato
        </Link>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Cliente..." />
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
          <Link href="/admin/contratos" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {contratos.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <FileSignatureIcon size={22} />
            </span>
            <p>
              {hayFiltro
                ? "Ningún contrato coincide con ese filtro."
                : "No hay contratos registrados. Se crean sueltos o a partir de un cliente y un paquete."}
            </p>
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Paquete</th>
                  <th>Modalidad</th>
                  <th>Monto</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {contratos.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/contratos/${c.id}`}>{c.clienteNombre}</Link>
                    </td>
                    <td>{c.paquete?.nombre ?? "—"}</td>
                    <td>{c.modalidad === "SECAAS" ? "Renta (SECaaS)" : "Compra"}</td>
                    <td>{c.montoMensual ? `$${Number(c.montoMensual).toLocaleString("en-US")}` : "—"}</td>
                    <td>
                      <span className={`badge-estado ${c.estado}`}>{c.estado}</span>
                    </td>
                    <td>
                      <Link href={`/admin/contratos/${c.id}`} className="btn btn-ghost btn-sm">
                        <PencilIcon /> Editar
                      </Link>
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
                  {total} contrato{total === 1 ? "" : "s"} — página {pagina} de {totalPaginas}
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
