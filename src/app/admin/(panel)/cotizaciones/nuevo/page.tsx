import { prisma } from "@/lib/prisma";
import { guardarCotizacion } from "../actions";
import { CotizacionForm } from "../cotizacion-form";
import { getMargenDefaultPct } from "@/lib/precios.server";
import { listarFrases } from "../../frases-cotizacion/actions";

export const dynamic = "force-dynamic";

export default async function NuevaCotizacionPage({
  searchParams,
}: {
  searchParams: Promise<{ clienteId?: string; solicitudId?: string }>;
}) {
  const { clienteId, solicitudId } = await searchParams;
  const [clientes, margenDefaultPct, frasesNota, frasesFormaPago] = await Promise.all([
    prisma.cliente.findMany({ orderBy: { razonSocial: "asc" } }),
    getMargenDefaultPct(),
    listarFrases("nota"),
    listarFrases("forma_pago"),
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
        frasesNota={frasesNota}
        frasesFormaPago={frasesFormaPago}
      />
    </div>
  );
}
