"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export type ProveedorFormState = { error: string; ok?: boolean };

export async function guardarProveedor(
  id: string | null,
  _prevState: ProveedorFormState,
  formData: FormData
): Promise<ProveedorFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const nombre = String(formData.get("nombre") ?? "").trim();
  const ruc = String(formData.get("ruc") ?? "").trim();
  const contacto = String(formData.get("contacto") ?? "").trim();
  const telefono = String(formData.get("telefono") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const notas = String(formData.get("notas") ?? "").trim();

  if (!nombre) return { error: "El nombre es obligatorio" };

  const data = {
    nombre,
    ruc: ruc || null,
    contacto: contacto || null,
    telefono: telefono || null,
    email: email || null,
    notas: notas || null,
  };

  if (id) {
    await prisma.proveedor.update({ where: { id }, data });
    revalidatePath("/admin/proveedores");
    revalidatePath(`/admin/proveedores/${id}`);
    return { error: "", ok: true };
  }

  const creado = await prisma.proveedor.create({ data });
  revalidatePath("/admin/proveedores");
  redirect(`/admin/proveedores/${creado.id}`);
}

export async function eliminarProveedor(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  await prisma.proveedor.delete({ where: { id } });
  revalidatePath("/admin/proveedores");
  redirect("/admin/proveedores");
}
