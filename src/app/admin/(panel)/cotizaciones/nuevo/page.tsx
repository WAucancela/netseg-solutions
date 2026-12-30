import { prisma } from "@/lib/prisma";
import { guardarCotizacion } from "../actions";
import { CotizacionForm } from "../cotizacion-form";
import { getMargenDefaultPct } from "@/lib/precios.server";

export const dynamic = "force-dynamic";

export default async function NuevaCotizacionPage({
  searchParams,
}: {
  searchParams: Promise<{ clienteId?: string; solicitudId?: string }>;
}) {
  const { clienteId, solicitudId } = await searchParams;
  const [clientes, margenDefaultPct] = await Promise.all([
    prisma.cliente.findMany({ orderBy: { razonSocial: "asc" } }),
    getMargenDefaultPct(),
  ]);

  return (
    <div>
      <div className="admin-page-head">
        <h1>Nueva cotización</h1>
      </div>
      <CotizacionForm
        action={guardarCotizacion.bind(null, null)}
        clientes={clientes}
        clientePreseleccionado={clienteId}
        solicitudIdPreseleccionado={solicitudId}
        margenDefaultPct={margenDefaultPct}
      />
    </div>
  );
}
