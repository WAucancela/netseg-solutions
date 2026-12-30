import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { guardarProveedor, eliminarProveedor } from "../actions";
import { ProveedorForm } from "../proveedor-form";
import { TrashIcon } from "@/components/admin-icons";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";

export const dynamic = "force-dynamic";

export default async function ProveedorDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const proveedor = await prisma.proveedor.findUnique({ where: { id } });
  if (!proveedor) notFound();

  return (
    <div>
      <div className="admin-page-head">
        <h1>{proveedor.nombre}</h1>
        <form action={eliminarProveedor.bind(null, proveedor.id)}>
          <ConfirmSubmitButton className="btn btn-ghost btn-sm" message="¿Eliminar este proveedor? Esta acción no se puede deshacer.">
            <TrashIcon /> Eliminar
          </ConfirmSubmitButton>
        </form>
      </div>

      {error && (
        <p className="form-note error" role="status" style={{ marginBottom: 14 }}>
          {error}
        </p>
      )}

      <ProveedorForm
        action={guardarProveedor.bind(null, proveedor.id)}
        inicial={{
          nombre: proveedor.nombre,
          ruc: proveedor.ruc,
          contacto: proveedor.contacto,
          telefono: proveedor.telefono,
          email: proveedor.email,
          notas: proveedor.notas,
        }}
      />
    </div>
  );
}
