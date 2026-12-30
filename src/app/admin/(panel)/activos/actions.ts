"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { EstadoActivo } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";

export type ActivoFormState = { error: string; ok?: boolean };

export async function guardarActivo(
  id: string | null,
  _prevState: ActivoFormState,
  formData: FormData
): Promise<ActivoFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const clienteId = String(formData.get("clienteId") ?? "").trim();
  const proyectoId = String(formData.get("proyectoId") ?? "").trim();
  const categoria = String(formData.get("categoria") ?? "").trim();
  const nombre = String(formData.get("nombre") ?? "").trim();
  const marca = String(formData.get("marca") ?? "").trim();
  const modelo = String(formData.get("modelo") ?? "").trim();
  const serial = String(formData.get("serial") ?? "").trim();
  const ip = String(formData.get("ip") ?? "").trim();
  const mac = String(formData.get("mac") ?? "").trim();
  const vlan = String(formData.get("vlan") ?? "").trim();
  const puertoSwitch = String(formData.get("puertoSwitch") ?? "").trim();
  const ubicacion = String(formData.get("ubicacion") ?? "").trim();
  const estado = String(formData.get("estado") ?? "ACTIVO") as EstadoActivo;
  const fechaInstalacionRaw = String(formData.get("fechaInstalacion") ?? "").trim();
  const notas = String(formData.get("notas") ?? "").trim();

  if (!clienteId || !categoria || !nombre) {
    return { error: "Cliente, categoría y nombre son obligatorios" };
  }

  if (proyectoId) {
    const proyecto = await prisma.proyecto.findUnique({ where: { id: proyectoId }, select: { clienteId: true } });
    if (!proyecto || proyecto.clienteId !== clienteId) {
      return { error: "El proyecto seleccionado no pertenece a este cliente" };
    }
  }

  const data = {
    clienteId,
    proyectoId: proyectoId || null,
    categoria,
    nombre,
    marca: marca || null,
    modelo: modelo || null,
    serial: serial || null,
    ip: ip || null,
    mac: mac || null,
    vlan: vlan || null,
    puertoSwitch: puertoSwitch || null,
    ubicacion: ubicacion || null,
    estado,
    fechaInstalacion: fechaInstalacionRaw === "" ? null : new Date(fechaInstalacionRaw),
    notas: notas || null,
  };

  if (id) {
    await prisma.activoCliente.update({ where: { id }, data });
    revalidatePath("/admin/activos");
    revalidatePath(`/admin/activos/${id}`);
    return { error: "", ok: true };
  }

  const creado = await prisma.activoCliente.create({ data });
  revalidatePath("/admin/activos");
  redirect(`/admin/activos/${creado.id}`);
}

export async function eliminarActivo(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  await prisma.activoCliente.delete({ where: { id } });
  revalidatePath("/admin/activos");
  redirect("/admin/activos");
}
