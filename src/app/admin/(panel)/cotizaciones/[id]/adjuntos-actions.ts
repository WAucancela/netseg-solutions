"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, puedeVender } from "@/lib/auth";

export async function registrarAdjuntoCotizacion(cotizacionId: string, nombre: string, url: string) {
  const session = await getSession();
  if (!puedeVender(session)) return;

  await prisma.adjuntoCotizacion.create({ data: { cotizacionId, nombre, url } });
  revalidatePath(`/admin/cotizaciones/${cotizacionId}`);
}

export async function eliminarAdjuntoCotizacion(adjuntoId: string) {
  const session = await getSession();
  if (!puedeVender(session)) return;

  const adjunto = await prisma.adjuntoCotizacion.delete({ where: { id: adjuntoId } });
  await del(adjunto.url).catch(() => {});
  revalidatePath(`/admin/cotizaciones/${adjunto.cotizacionId}`);
}
