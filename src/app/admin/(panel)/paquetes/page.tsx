import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { PackageIcon, PencilIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

export default async function PaquetesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; activo?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const activo = sp.activo ?? "";

  const where: Prisma.PaqueteWhereInput = {};
  if (activo === "si") where.activo = true;
  if (activo === "no") where.activo = false;
  if (q) where.nombre = { contains: q, mode: "insensitive" };

  const paquetes = await prisma.paquete.findMany({ where, orderBy: { orden: "asc" } });
  const hayFiltro = Boolean(q || activo);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Paquetes</h1>
        <Link href="/admin/paquetes/nuevo" className="btn btn-primary btn-sm">
          Nuevo paquete
        </Link>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Nombre..." />
        </div>
        <div className="field" style={{ flex: "0 1 180px", marginBottom: 0 }}>
          <label htmlFor="activo">Estado</label>
          <select id="activo" name="activo" defaultValue={activo}>
            <option value="">Todos</option>
            <option value="si">Activos</option>
            <option value="no">Inactivos</option>
          </select>
        </div>
        <button className="btn btn-primary btn-sm" type="submit">
          Buscar
        </button>
        {hayFiltro && (
          <Link href="/admin/paquetes" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {paquetes.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <PackageIcon size={22} />
            </span>
            <p>
              {hayFiltro
                ? "Ningún paquete coincide con ese filtro."
                : "No hay paquetes cargados. Se muestran en la sección de Productos del sitio público."}
            </p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Precio desde</th>
                <th>Activo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {paquetes.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/paquetes/${p.id}`}>{p.nombre}</Link>
                  </td>
                  <td className="mono">
                    {p.precioDesde === null ? "Cotización personalizada" : `$${Number(p.precioDesde).toLocaleString("en-US")}`}
                  </td>
                  <td>
                    <span className={`badge-estado ${p.activo ? "ACTIVO" : "CANCELADO"}`}>
                      {p.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <Link href={`/admin/paquetes/${p.id}`} className="btn btn-ghost btn-sm">
                      <PencilIcon /> Editar
                    </Link>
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
