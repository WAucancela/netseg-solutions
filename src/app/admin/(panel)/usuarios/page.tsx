import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { UsersIcon, PencilIcon } from "@/components/admin-icons";

export const dynamic = "force-dynamic";

const ROL_LABEL: Record<string, string> = {
  ADMIN: "Administrador",
  VENDEDOR: "Vendedor",
  TECNICO: "Técnico",
  CLIENTE: "Cliente",
};

const ROLES = ["ADMIN", "VENDEDOR", "TECNICO", "CLIENTE"] as const;

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; rol?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const rol = sp.rol ?? "";

  const where: Prisma.UsuarioWhereInput = {};
  if (rol && (ROLES as readonly string[]).includes(rol)) {
    where.rol = rol as (typeof ROLES)[number];
  }
  if (q) {
    where.OR = [
      { nombre: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }

  const usuarios = await prisma.usuario.findMany({
    where,
    orderBy: { createdAt: "asc" },
    include: { cliente: true },
  });
  const hayFiltro = Boolean(q || rol);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Usuarios</h1>
        <Link href="/admin/usuarios/nuevo" className="btn btn-primary btn-sm">
          Nuevo usuario
        </Link>
      </div>

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Nombre o correo..." />
        </div>
        <div className="field" style={{ flex: "0 1 200px", marginBottom: 0 }}>
          <label htmlFor="rol">Rol</label>
          <select id="rol" name="rol" defaultValue={rol}>
            <option value="">Todos los roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROL_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary btn-sm" type="submit">
          Buscar
        </button>
        {hayFiltro && (
          <Link href="/admin/usuarios" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {usuarios.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <UsersIcon size={22} />
            </span>
            <p>{hayFiltro ? "Ningún usuario coincide con ese filtro." : "No hay usuarios registrados."}</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link href={`/admin/usuarios/${u.id}`}>{u.nombre}</Link>
                  </td>
                  <td>{u.email}</td>
                  <td>{ROL_LABEL[u.rol] ?? u.rol}</td>
                  <td>{u.cliente?.razonSocial ?? "—"}</td>
                  <td>
                    <span className={`badge-estado ${u.activo ? "ACTIVO" : "CANCELADO"}`}>
                      {u.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <Link href={`/admin/usuarios/${u.id}`} className="btn btn-ghost btn-sm">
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
