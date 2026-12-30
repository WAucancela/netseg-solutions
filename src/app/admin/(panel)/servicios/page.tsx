import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { CATEGORIAS } from "@/lib/taxonomia";
import { ListIcon, PencilIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

export default async function ServiciosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; activo?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const activo = sp.activo ?? "";

  const where: Prisma.ServicioWhereInput = {};
  if (activo === "si") where.activo = true;
  if (activo === "no") where.activo = false;
  if (q) where.nombre = { contains: q, mode: "insensitive" };

  const servicios = await prisma.servicio.findMany({
    where,
    orderBy: [{ destacado: "desc" }, { orden: "asc" }],
  });
  const hayFiltro = Boolean(q || activo);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Servicios</h1>
        <Link href="/admin/servicios/nuevo" className="btn btn-primary btn-sm">
          Nuevo servicio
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
          <Link href="/admin/servicios" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {servicios.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <ListIcon size={22} />
            </span>
            <p>
              {hayFiltro
                ? "Ningún servicio coincide con ese filtro."
                : "No hay servicios cargados. Se muestran en la sección de Servicios del sitio público."}
            </p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Sección</th>
                <th>Activo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {servicios.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link href={`/admin/servicios/${s.id}`}>{s.nombre}</Link>
                  </td>
                  <td>{CATEGORIAS[s.categoria as keyof typeof CATEGORIAS] ?? s.categoria}</td>
                  <td>{s.destacado ? "Principal" : "También trabajamos con"}</td>
                  <td>
                    <span className={`badge-estado ${s.activo ? "ACTIVO" : "CANCELADO"}`}>
                      {s.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <Link href={`/admin/servicios/${s.id}`} className="btn btn-ghost btn-sm">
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
