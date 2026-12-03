"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { EstadoSolicitud } from "@/generated/prisma/client";
import { getSession, puedeVender } from "@/lib/auth";

export async function actualizarEstadoSolicitud(id: string, estado: EstadoSolicitud) {
  const session = await getSession();
  if (!puedeVender(session)) return;

  await prisma.solicitud.update({ where: { id }, data: { estado } });
  revalidatePath("/admin/solicitudes");
  revalidatePath(`/admin/solicitudes/${id}`);
  revalidatePath("/admin");
}

export async function guardarNotasSolicitud(id: string, notasInternas: string) {
  const session = await getSession();
  if (!puedeVender(session)) return;

  await prisma.solicitud.update({ where: { id }, data: { notasInternas } });
  revalidatePath(`/admin/solicitudes/${id}`);
}
