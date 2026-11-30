import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { guardarServicio, eliminarServicio } from "../actions";
import { ServicioForm } from "../servicio-form";
import { TrashIcon } from "@/components/admin-icons";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

export const dynamic = "force-dynamic";

export default async function EditarServicioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const servicio = await prisma.servicio.findUnique({
    where: { id },
    include: { items: { orderBy: { orden: "asc" } } },
  });
  if (!servicio) notFound();

  return (
    <div>
      <div className="admin-page-head">
        <h1>{servicio.nombre}</h1>
        <form action={eliminarServicio.bind(null, servicio.id)}>
          <ConfirmSubmitButton className="btn btn-ghost btn-sm" message="¿Eliminar este servicio? Esta acción no se puede deshacer.">
            <TrashIcon /> Eliminar
          </ConfirmSubmitButton>
        </form>
      </div>
      <ServicioForm
        action={guardarServicio.bind(null, servicio.id)}
        inicial={{
          nombre: servicio.nombre,
          categoria: servicio.categoria,
          descripcion: servicio.descripcion,
          destacado: servicio.destacado,
          activo: servicio.activo,
          orden: servicio.orden,
          items: servicio.items.map((i) => i.texto),
          imagenUrl: servicio.imagenUrl,
        }}
      />
    </div>
  );
}
