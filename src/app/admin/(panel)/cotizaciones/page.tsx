import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { ReceiptIcon } from "@/components/admin-icons";
import { PlantillaTerminosForm } from "./plantilla-terminos-form";
import { formatFecha } from "@/lib/dates";
import { totalConDescuento } from "@/lib/totales";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ESTADOS = ["BORRADOR", "ENVIADA", "ACEPTADA", "RECHAZADA", "VENCIDA"] as const;

export default async function CotizacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const { q, estado } = await searchParams;
  const qTrim = q?.trim() ?? "";

  const where: Prisma.CotizacionWhereInput = {};
  if (estado && (ESTADOS as readonly string[]).includes(estado)) {
    where.estado = estado as (typeof ESTADOS)[number];
  }
  if (qTrim) {
    where.OR = [
      { numero: { contains: qTrim, mode: "insensitive" } },
      { cliente: { razonSocial: { contains: qTrim, mode: "insensitive" } } },
    ];
  }

  const [session, cotizaciones, configuracion] = await Promise.all([
    getSession(),
    prisma.cotizacion.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { cliente: true, lineas: true },
    }),
    prisma.configuracion.findUnique({ where: { id: "global" } }),
  ]);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Cotizaciones</h1>
        <Link href="/admin/cotizaciones/nuevo" className="btn btn-primary btn-sm">
          Nueva cotización
        </Link>
      </div>

      {session?.rol === "ADMIN" && (
      <PlantillaTerminosForm
        inicial={{
          empresaNombre: configuracion?.empresaNombre ?? "NETSEG SOLUTIONS",
          empresaRuc: configuracion?.empresaRuc ?? "",
          empresaDireccion: configuracion?.empresaDireccion ?? "",
          empresaTagline: configuracion?.empresaTagline ?? "Seguridad electrónica · Infraestructura de redes · Domótica",
          empresaContacto: configuracion?.empresaContacto ?? "info@netsegsolutions.ec",
          empresaCiudad: configuracion?.empresaCiudad ?? "Guayaquil, Ecuador",
          garantiaTexto: configuracion?.garantiaTexto ?? "",
          formaPagoTexto: configuracion?.formaPagoTexto ?? "",
          requisitosTexto: configuracion?.requisitosTexto ?? "",
          alcanceTexto: configuracion?.alcanceTexto ?? "",
          sriEstablecimiento: configuracion?.sriEstablecimiento ?? "001",
          sriPuntoEmision: configuracion?.sriPuntoEmision ?? "001",
          sriAmbiente: configuracion?.sriAmbiente ?? "1",
          sriCertificadoCargado: !!configuracion?.sriCertificadoUrl,
        }}
      />
      )}

      <form
        method="GET"
        className="admin-card"
        style={{ marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}
      >
        <div className="field" style={{ flex: "1 1 240px", marginBottom: 0 }}>
          <label htmlFor="q">Buscar</label>
          <input id="q" name="q" type="text" defaultValue={q ?? ""} placeholder="Número o cliente..." />
        </div>
        <div className="field" style={{ flex: "0 1 200px", marginBottom: 0 }}>
          <label htmlFor="estado">Estado</label>
          <select id="estado" name="estado" defaultValue={estado ?? ""}>
            <option value="">Todos los estados</option>
            {ESTADOS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary btn-sm">
          Buscar
        </button>
        {(qTrim || estado) && (
          <Link href="/admin/cotizaciones" className="btn btn-ghost btn-sm">
            Limpiar
          </Link>
        )}
      </form>

      <div className="admin-card">
        {cotizaciones.length === 0 ? (
          <div className="admin-empty">
            <span className="icon">
              <ReceiptIcon size={22} />
            </span>
            <p>
              {qTrim || estado
                ? "Ninguna cotización coincide con ese filtro."
                : "No hay cotizaciones todavía. Se crean desde la ficha de un cliente o aquí mismo."}
            </p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Número</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {cotizaciones.map((c) => {
                const subtotal = c.lineas.reduce((acc, l) => acc + Number(l.cantidad) * Number(l.precioUnitario), 0);
                const total = totalConDescuento(subtotal, Number(c.ivaPct), Number(c.descuentoPct));
                return (
                  <tr key={c.id}>
                    <td className="mono">
                      <Link href={`/admin/cotizaciones/${c.id}`}>
                        {c.numero}
                        {c.version > 1 && <span style={{ color: "var(--muted)" }}> · v{c.version}</span>}
                      </Link>
                    </td>
                    <td>{c.cliente.razonSocial}</td>
                    <td className="mono">${total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>
                      <span className={`badge-estado ${c.estado}`}>{c.estado}</span>
                    </td>
                    <td>{formatFecha(c.fecha)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
