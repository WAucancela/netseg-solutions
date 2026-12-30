import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { guardarProyecto, eliminarProyecto } from "../actions";
import { ProyectoForm } from "../proyecto-form";
import { TareaForm } from "./tarea-form";
import { TareaList } from "./tarea-list";
import { TrashIcon } from "@/components/admin-icons";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

export const dynamic = "force-dynamic";

export default async function ProyectoDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const [proyecto, clientes, tecnicos] = await Promise.all([
    prisma.proyecto.findUnique({
      where: { id },
      include: {
        tareas: { orderBy: { createdAt: "asc" }, include: { _count: { select: { checklist: true } } } },
        solicitud: { select: { id: true, tipo: true } },
        cotizacion: { select: { id: true, numero: true } },
      },
    }),
    prisma.cliente.findMany({ orderBy: { razonSocial: "asc" } }),
    prisma.usuario.findMany({ where: { rol: "TECNICO", activo: true }, orderBy: { nombre: "asc" } }),
  ]);
  if (!proyecto) notFound();

  return (
    <div>
      <div className="admin-page-head">
        <h1>{proyecto.nombre}</h1>
        <form action={eliminarProyecto.bind(null, proyecto.id)}>
          <ConfirmSubmitButton className="btn btn-ghost btn-sm" message="¿Eliminar este proyecto? Esta acción no se puede deshacer.">
            <TrashIcon /> Eliminar
          </ConfirmSubmitButton>
        </form>
      </div>

      {error && (
        <p className="form-note error" role="status" style={{ marginBottom: 14 }}>
          {error}
        </p>
      )}

      {(proyecto.solicitud || proyecto.cotizacion) && (
        <p className="form-note" role="status" style={{ marginBottom: 14, color: "var(--muted)" }}>
          Origen:{" "}
          {proyecto.cotizacion && (
            <Link href={`/admin/cotizaciones/${proyecto.cotizacion.id}`}>cotización {proyecto.cotizacion.numero}</Link>
          )}
          {proyecto.cotizacion && proyecto.solicitud && " · "}
          {proyecto.solicitud && <Link href={`/admin/solicitudes/${proyecto.solicitud.id}`}>solicitud del portal</Link>}
        </p>
      )}

      <ProyectoForm
        action={guardarProyecto.bind(null, proyecto.id)}
        clientes={clientes}
        inicial={{
          clienteId: proyecto.clienteId,
          nombre: proyecto.nombre,
          descripcion: proyecto.descripcion,
          estado: proyecto.estado,
          presupuestoAprobado: proyecto.presupuestoAprobado === null ? null : Number(proyecto.presupuestoAprobado),
          margenMetaPct: proyecto.margenMetaPct === null ? null : Number(proyecto.margenMetaPct),
          fechaInicio: proyecto.fechaInicio ? proyecto.fechaInicio.toISOString() : null,
          fechaFin: proyecto.fechaFin ? proyecto.fechaFin.toISOString() : null,
          solicitudId: proyecto.solicitudId,
          cotizacionId: proyecto.cotizacionId,
        }}
      />

      <div className="admin-card" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: "1rem", marginBottom: 12 }}>Tareas</h2>
        <TareaList proyectoId={proyecto.id} tareas={proyecto.tareas} />
      </div>

      <TareaForm proyectoId={proyecto.id} tecnicos={tecnicos} />
    </div>
  );
}
