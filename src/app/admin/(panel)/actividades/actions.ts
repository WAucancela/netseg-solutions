"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { getSession, puedeVender } from "@/lib/auth";

export type ActividadFormState = { error: string; ok?: boolean };

const TIPOS_VALIDOS = ["sitio", "taller", "hito"];

export async function guardarActividad(
  id: string | null,
  _prevState: ActividadFormState,
  formData: FormData
): Promise<ActividadFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const categoria = String(formData.get("categoria") ?? "").trim() || null;
  const seccion = String(formData.get("seccion") ?? "").trim();
  const nombre = String(formData.get("nombre") ?? "").trim();
  const duracionDiasDefecto = Number(formData.get("duracionDiasDefecto") ?? 1);
  const tipo = String(formData.get("tipo") ?? "sitio");
  const orden = Number(formData.get("orden") ?? 0);
  const activo = formData.get("activo") === "on";

  if (!nombre) return { error: "El nombre de la actividad es obligatorio" };
  if (!seccion) return { error: "La sección es obligatoria" };
  if (!Number.isFinite(duracionDiasDefecto) || duracionDiasDefecto < 1) {
    return { error: "La duración por defecto debe ser de al menos 1 día" };
  }
  if (!TIPOS_VALIDOS.includes(tipo)) return { error: "Tipo de actividad inválido" };

  const data = { categoria, seccion, nombre, duracionDiasDefecto: Math.round(duracionDiasDefecto), tipo, orden, activo };

  if (id) {
    await prisma.actividadCatalogo.update({ where: { id }, data });
    revalidatePath("/admin/actividades");
    revalidatePath(`/admin/actividades/${id}`);
    return { error: "", ok: true };
  }

  await prisma.actividadCatalogo.create({ data });
  revalidatePath("/admin/actividades");
  redirect("/admin/actividades");
}

export async function eliminarActividad(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  await prisma.actividadCatalogo.delete({ where: { id } });
  revalidatePath("/admin/actividades");
  redirect("/admin/actividades");
}

export type ActividadCatalogoBuscada = {
  id: string;
  categoria: string | null;
  seccion: string;
  nombre: string;
  duracionDiasDefecto: number;
  tipo: string;
};

export type BusquedaActividades = { resultados: ActividadCatalogoBuscada[]; total: number };

const BUSQUEDA_LIMITE = 20;

export async function buscarActividades(query: string): Promise<BusquedaActividades> {
  const session = await getSession();
  if (!puedeVender(session)) return { resultados: [], total: 0 };

  const q = query.trim();
  const where: Prisma.ActividadCatalogoWhereInput = {
    activo: true,
    ...(q.length >= 2
      ? {
          OR: [
            { nombre: { contains: q, mode: "insensitive" } },
            { seccion: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [actividades, total] = await Promise.all([
    prisma.actividadCatalogo.findMany({
      where,
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      take: BUSQUEDA_LIMITE,
      select: { id: true, categoria: true, seccion: true, nombre: true, duracionDiasDefecto: true, tipo: true },
    }),
    prisma.actividadCatalogo.count({ where }),
  ]);

  return { total, resultados: actividades };
}
