import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { guardarFrase, eliminarFrase } from "../actions";
import { FraseForm } from "../frase-form";
import { TrashIcon } from "@/components/admin-icons";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

export const dynamic = "force-dynamic";

export default async function EditarFrasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const frase = await prisma.fraseCotizacion.findUnique({ where: { id } });
  if (!frase) notFound();

  return (
    <div>
      <div className="admin-page-head">
        <h1>Editar frase</h1>
        <form action={eliminarFrase.bind(null, frase.id)}>
          <ConfirmSubmitButton className="btn btn-ghost btn-sm" message="¿Eliminar esta frase del catálogo? Esta acción no se puede deshacer.">
            <TrashIcon /> Eliminar
          </ConfirmSubmitButton>
        </form>
      </div>
      <FraseForm
        action={guardarFrase.bind(null, frase.id)}
        inicial={{ tipo: frase.tipo, texto: frase.texto, orden: frase.orden, activo: frase.activo }}
      />
    </div>
  );
}
