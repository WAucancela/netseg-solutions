import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { guardarActividad, eliminarActividad } from "../actions";
import { ActividadForm } from "../actividad-form";
import { TrashIcon } from "@/components/admin-icons";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

export const dynamic = "force-dynamic";

export default async function EditarActividadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actividad = await prisma.actividadCatalogo.findUnique({ where: { id } });
  if (!actividad) notFound();

  return (
    <div>
      <div className="admin-page-head">
        <h1>{actividad.nombre}</h1>
        <form action={eliminarActividad.bind(null, actividad.id)}>
          <ConfirmSubmitButton className="btn btn-ghost btn-sm" message="¿Eliminar esta actividad del catálogo? Esta acción no se puede deshacer.">
            <TrashIcon /> Eliminar
          </ConfirmSubmitButton>
        </form>
      </div>
      <ActividadForm
        action={guardarActividad.bind(null, actividad.id)}
        inicial={{
          categoria: actividad.categoria,
          seccion: actividad.seccion,
          nombre: actividad.nombre,
          duracionDiasDefecto: actividad.duracionDiasDefecto,
          tipo: actividad.tipo,
          orden: actividad.orden,
          activo: actividad.activo,
        }}
      />
    </div>
  );
}
