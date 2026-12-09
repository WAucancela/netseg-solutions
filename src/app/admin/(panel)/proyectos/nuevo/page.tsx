import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { guardarProyecto } from "../actions";
import { ProyectoForm } from "../proyecto-form";

export const dynamic = "force-dynamic";

export default async function NuevoProyectoPage({
  searchParams,
}: {
  searchParams: Promise<{ clienteId?: string; solicitudId?: string; cotizacionId?: string }>;
}) {
  const { clienteId, solicitudId, cotizacionId } = await searchParams;
  const [clientes, cotizacion] = await Promise.all([
    prisma.cliente.findMany({ orderBy: { razonSocial: "asc" } }),
    cotizacionId
      ? prisma.cotizacion.findUnique({
          where: { id: cotizacionId },
          select: { clienteId: true, numero: true, proyecto: true, ubicacion: true, resumenEjecutivo: true, estado: true },
        })
      : null,
  ]);
  if (cotizacionId && !cotizacion) notFound();
  if (cotizacion && cotizacion.estado !== "ACEPTADA") notFound();

  return (
    <div>
      <div className="admin-page-head">
        <h1>Nuevo proyecto</h1>
      </div>
      <ProyectoForm
        action={guardarProyecto.bind(null, null)}
        clientes={clientes}
        clientePreseleccionado={cotizacion?.clienteId ?? clienteId}
        nombrePreseleccionado={cotizacion?.proyecto ?? undefined}
        descripcionPreseleccionada={
          cotizacion ? [cotizacion.resumenEjecutivo, cotizacion.ubicacion].filter(Boolean).join(" — ") || undefined : undefined
        }
        solicitudIdPreseleccionado={solicitudId}
        cotizacionIdPreseleccionado={cotizacionId}
      />
    </div>
  );
}
