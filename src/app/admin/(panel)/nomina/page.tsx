import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { WalletIcon } from "@/components/admin-icons";
import { SbuForm } from "./sbu-form";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ESTADOS = ["ACTIVO", "INACTIVO"] as const;

export default async function NominaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const estado = sp.estado ?? "";

  const where: Prisma.EmpleadoWhereInput = {};
  if (estado && (ESTADOS as readonly string[]).includes(estado)) {
    where.estado = estado as (typeof ESTADOS)[number];
  }
  if (q) {
    where.OR = [
      { nombres: { contains: q, mode: "insensitive" } },
      { apellidos: { contains: q, mode: "insensitive" } },
      { cargo: { contains: q, mode: "insensitive" } },
    ];
  }

  const [session, empleados, configuracion] = await Promise.all([
    getSession(),
    prisma.empleado.findMany({
      where,
      orderBy: { nombres: "asc" },
      include: { _count: { select: { rolesPago: true } } },
    }),
    prisma.configuracion.findUnique({ where: { id: "global" } }),
  ]);
  const hayFiltro = Boolean(q || estado);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Nómina</h1>
        <Link href="/admin/nomina/nuevo" className="btn btn-primary btn-sm">
          Nuevo empleado
        </Link>
      </div>

      <div className="secaas-banner" style={{ marginTop: 0, marginBottom: 16 }}>
        <p>
          <strong>Herramienta de cálculo, no reemplaza a tu contador.</strong> Los aportes IESS (9.45% personal /
          11.15% patronal) y los décimos se calculan automáticamente; el impuesto a la renta queda como un valor
          editable porque su tabla cambia cada año y debe confirmarla un profesional.
        </p>
      </div>

      {session?.rol === "ADMIN" && (
        <SbuForm sbuActual={configuracion?.nominaSbu ? Number(configuracion.nominaSbu) : null} />
      )}

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="Nombre o cargo..." />
        </div>
        <div className="field" style={{ flex: "0 1 180px", marginBottom: 0 }}>
          <label htmlFor="estado">Estado</label>
          <select id="estado" name="estado" defaultValue={estado}>
            <option value="">Todos</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </div>
        <button className="btn btn-primary btn-sm" type="submit">
          Buscar
        </button>
        {hayFiltro && (
          <Link href="/admin/nomina" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {empleados.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <WalletIcon size={22} />
            </span>
            <p>{hayFiltro ? "Ningún empleado coincide con ese filtro." : "No hay empleados registrados todavía."}</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Cargo</th>
                <th>Salario mensual</th>
                <th>Roles de pago</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {empleados.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link href={`/admin/nomina/${e.id}`}>
                      {e.nombres} {e.apellidos}
                    </Link>
                  </td>
                  <td>{e.cargo}</td>
                  <td className="mono">${Number(e.salarioMensual).toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                  <td>{e._count.rolesPago}</td>
                  <td>
                    <span className={`badge-estado ${e.estado}`}>{e.estado === "ACTIVO" ? "Activo" : "Inactivo"}</span>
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
