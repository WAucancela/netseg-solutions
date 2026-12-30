import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { guardarCompra, eliminarCompra, marcarRecibida } from "../actions";
import { CompraForm } from "../compra-form";
import { TrashIcon } from "@/components/admin-icons";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

export const dynamic = "force-dynamic";

export default async function CompraDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const [orden, proveedores, productos] = await Promise.all([
    prisma.ordenCompra.findUnique({ where: { id }, include: { lineas: { orderBy: { orden: "asc" } } } }),
    prisma.proveedor.findMany({ orderBy: { nombre: "asc" } }),
    prisma.productoInventario.findMany({ orderBy: { nombre: "asc" } }),
  ]);
  if (!orden) notFound();

  const recibida = orden.estado === "RECIBIDA";

  return (
    <div>
      <div className="admin-page-head">
        <h1 className="mono">{orden.numero}</h1>
        <div style={{ display: "flex", gap: 10 }}>
          {!recibida && orden.estado !== "CANCELADA" && (
            <form action={marcarRecibida.bind(null, orden.id)}>
              <button type="submit" className="btn btn-primary btn-sm">
                Marcar como recibida
              </button>
            </form>
          )}
          {!recibida && (
            <form action={eliminarCompra.bind(null, orden.id)}>
              <ConfirmSubmitButton className="btn btn-ghost btn-sm" message="¿Eliminar esta orden de compra? Esta acción no se puede deshacer.">
                <TrashIcon /> Eliminar
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </div>

      {error && (
        <p className="form-note error" role="status" style={{ marginBottom: 14 }}>
          {error}
        </p>
      )}

      {recibida && (
        <div className="secaas-banner" style={{ marginBottom: 16, marginTop: 0 }}>
          <p>
            <strong>Esta orden ya fue recibida.</strong> El stock de cada producto ya se actualizó y la orden quedó
            de solo lectura.
          </p>
        </div>
      )}

      <CompraForm
        action={guardarCompra.bind(null, orden.id)}
        proveedores={proveedores}
        productos={productos}
        soloLectura={recibida}
        inicial={{
          proveedorId: orden.proveedorId,
          fecha: orden.fecha.toISOString(),
          estado: orden.estado,
          notas: orden.notas,
          lineas: orden.lineas.map((l) => ({
            productoId: l.productoId,
            cantidad: String(Number(l.cantidad)),
            costoUnitario: String(Number(l.costoUnitario)),
          })),
        }}
      />
    </div>
  );
}
