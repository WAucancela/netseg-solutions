import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { BuildingIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

export default async function ProveedoresPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();

  const where: Prisma.ProveedorWhereInput = q
    ? {
        OR: [
          { nombre: { contains: q, mode: "insensitive" } },
          { contacto: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const proveedores = await prisma.proveedor.findMany({
    where,
    orderBy: { nombre: "asc" },
    include: { _count: { select: { productos: true, ordenes: true } } },
  });

  return (
    <div>
      <div className="admin-page-head">
        <h1>Proveedores</h1>
        <Link href="/admin/proveedores/nuevo" className="btn btn-primary btn-sm">
          Nuevo proveedor
        </Link>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Nombre o contacto..." />
        </div>
        <button className="btn btn-primary btn-sm" type="submit">
          Buscar
        </button>
        {q && (
          <Link href="/admin/proveedores" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {proveedores.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <BuildingIcon size={22} />
            </span>
            <p>{q ? "Ningún proveedor coincide con ese filtro." : "No hay proveedores registrados todavía."}</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Contacto</th>
                <th>Teléfono</th>
                <th>Productos</th>
                <th>Órdenes</th>
              </tr>
            </thead>
            <tbody>
              {proveedores.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/proveedores/${p.id}`}>{p.nombre}</Link>
                  </td>
                  <td>{p.contacto ?? "—"}</td>
                  <td>{p.telefono ?? "—"}</td>
                  <td>{p._count.productos}</td>
                  <td>{p._count.ordenes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
