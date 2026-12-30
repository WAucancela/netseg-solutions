"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { put, del } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { extensionParaImagen } from "@/lib/imagenes";

const IMAGEN_MAX_BYTES = 5 * 1024 * 1024;

function slugify(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseItems(raw: string) {
  return raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export type ServicioFormState = { error: string; ok?: boolean };

export async function guardarServicio(
  id: string | null,
  _prevState: ServicioFormState,
  formData: FormData
): Promise<ServicioFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const nombre = String(formData.get("nombre") ?? "").trim();
  const categoria = String(formData.get("categoria") ?? "").trim();
  const descripcion = String(formData.get("descripcion") ?? "").trim();
  const destacado = formData.get("destacado") === "on";
  const activo = formData.get("activo") === "on";
  const orden = Number(formData.get("orden") ?? 0);
  const itemsRaw = String(formData.get("items") ?? "");
  const items = parseItems(itemsRaw);
  const imagenFile = formData.get("imagen");
  const quitarImagen = formData.get("quitarImagen") === "on";

  if (!nombre || !categoria || !descripcion) {
    return { error: "Nombre, categoría y descripción son obligatorios" };
  }

  let nuevaImagenUrl: string | null | undefined;

  if (imagenFile instanceof File && imagenFile.size > 0) {
    const ext = extensionParaImagen(imagenFile.type);
    if (!ext) {
      return { error: "El archivo de imagen debe ser JPG, PNG, WEBP o GIF" };
    }
    if (imagenFile.size > IMAGEN_MAX_BYTES) {
      return { error: "La imagen no puede superar los 5 MB" };
    }
    const blob = await put(`servicios/${randomUUID()}.${ext}`, imagenFile, {
      access: "public",
      addRandomSuffix: false,
      contentType: imagenFile.type,
    });
    nuevaImagenUrl = blob.url;
  } else if (quitarImagen) {
    nuevaImagenUrl = null;
  }

  let imagenAnterior: string | null = null;

  if (id) {
    if (nuevaImagenUrl !== undefined) {
      const actual = await prisma.servicio.findUnique({ where: { id }, select: { imagenUrl: true } });
      imagenAnterior = actual?.imagenUrl ?? null;
    }
    await prisma.$transaction([
      prisma.servicioItem.deleteMany({ where: { servicioId: id } }),
      prisma.servicio.update({
        where: { id },
        data: {
          nombre,
          categoria,
          descripcion,
          destacado,
          activo,
          orden,
          ...(nuevaImagenUrl !== undefined ? { imagenUrl: nuevaImagenUrl } : {}),
          items: { create: items.map((texto, orden) => ({ texto, orden })) },
        },
      }),
    ]);
    if (imagenAnterior && imagenAnterior !== nuevaImagenUrl) {
      await del(imagenAnterior).catch(() => {});
    }
    revalidatePath("/admin/servicios");
    revalidatePath(`/admin/servicios/${id}`);
    revalidatePath("/");
    return { error: "", ok: true };
  }

  const slug = slugify(nombre);
  await prisma.servicio.create({
    data: {
      slug,
      nombre,
      categoria,
      descripcion,
      destacado,
      activo,
      orden,
      imagenUrl: nuevaImagenUrl ?? null,
      items: { create: items.map((texto, orden) => ({ texto, orden })) },
    },
  });

  revalidatePath("/admin/servicios");
  revalidatePath("/");
  redirect("/admin/servicios");
}

export async function eliminarServicio(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  const servicio = await prisma.servicio.delete({ where: { id } });
  if (servicio.imagenUrl) {
    await del(servicio.imagenUrl).catch(() => {});
  }
  revalidatePath("/admin/servicios");
  revalidatePath("/");
  redirect("/admin/servicios");
}
