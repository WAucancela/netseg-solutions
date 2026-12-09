"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { put, del } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { extensionParaImagen } from "@/lib/imagenes";

const IMAGEN_MAX_BYTES = 5 * 1024 * 1024;

export type ConfiguracionFormState = { error: string; ok?: boolean };

export async function guardarHeroImagen(
  _prevState: ConfiguracionFormState,
  formData: FormData
): Promise<ConfiguracionFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const imagenFile = formData.get("imagen");
  const quitarImagen = formData.get("quitarImagen") === "on";

  let nuevaImagenUrl: string | null | undefined;

  if (imagenFile instanceof File && imagenFile.size > 0) {
    const ext = extensionParaImagen(imagenFile.type);
    if (!ext) {
      return { error: "El archivo de imagen debe ser JPG, PNG, WEBP o GIF" };
    }
    if (imagenFile.size > IMAGEN_MAX_BYTES) {
      return { error: "La imagen no puede superar los 5 MB" };
    }
    const blob = await put(`hero/${randomUUID()}.${ext}`, imagenFile, {
      access: "public",
      addRandomSuffix: false,
      contentType: imagenFile.type,
    });
    nuevaImagenUrl = blob.url;
  } else if (quitarImagen) {
    nuevaImagenUrl = null;
  } else {
    return { error: "Elige una imagen para subir" };
  }

  const actual = await prisma.configuracion.findUnique({ where: { id: "global" }, select: { heroImagenUrl: true } });
  const imagenAnterior = actual?.heroImagenUrl ?? null;

  await prisma.configuracion.upsert({
    where: { id: "global" },
    create: { id: "global", heroImagenUrl: nuevaImagenUrl ?? null },
    update: { heroImagenUrl: nuevaImagenUrl },
  });

  if (imagenAnterior && imagenAnterior !== nuevaImagenUrl) {
    await del(imagenAnterior).catch(() => {});
  }

  revalidatePath("/admin/configuracion");
  revalidatePath("/");
  return { error: "", ok: true };
}
