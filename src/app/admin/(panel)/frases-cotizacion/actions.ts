"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, puedeVender } from "@/lib/auth";

export type FraseFormState = { error: string; ok?: boolean };

const TIPOS_VALIDOS = ["nota", "forma_pago"];

export async function guardarFrase(
  id: string | null,
  _prevState: FraseFormState,
  formData: FormData
): Promise<FraseFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const tipo = String(formData.get("tipo") ?? "");
  const texto = String(formData.get("texto") ?? "").trim();
  const orden = Number(formData.get("orden") ?? 0);
  const activo = formData.get("activo") === "on";

  if (!TIPOS_VALIDOS.includes(tipo)) return { error: "Tipo de frase inválido" };
  if (!texto) return { error: "El texto de la frase es obligatorio" };

  const data = { tipo, texto, orden, activo };

  if (id) {
    await prisma.fraseCotizacion.update({ where: { id }, data });
    revalidatePath("/admin/frases-cotizacion");
    revalidatePath(`/admin/frases-cotizacion/${id}`);
    return { error: "", ok: true };
  }

  await prisma.fraseCotizacion.create({ data });
  revalidatePath("/admin/frases-cotizacion");
  redirect("/admin/frases-cotizacion");
}

export async function eliminarFrase(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  await prisma.fraseCotizacion.delete({ where: { id } });
  revalidatePath("/admin/frases-cotizacion");
  redirect("/admin/frases-cotizacion");
}

export type FraseBuscada = { id: string; texto: string };

export async function listarFrases(tipo: "nota" | "forma_pago"): Promise<FraseBuscada[]> {
  const session = await getSession();
  if (!puedeVender(session)) return [];

  return prisma.fraseCotizacion.findMany({
    where: { tipo, activo: true },
    orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
    select: { id: true, texto: true },
  });
}
