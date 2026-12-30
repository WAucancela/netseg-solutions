"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { EstadoOrdenCompra, Prisma } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";

export type CompraFormState = { error: string };

type LineaInput = { productoId: string; cantidad: number; costoUnitario: number };

async function siguienteNumero(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `OC-${year}-`;
  // Lock de transacción (liberado al terminar el commit) para que dos creaciones simultáneas
  // no lean el mismo conteo y generen el mismo numero.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${prefix})::bigint)`;
  const existentes = await tx.ordenCompra.findMany({
    where: { numero: { startsWith: prefix } },
    select: { numero: true },
  });
  const maxSecuencial = existentes.reduce((max, o) => {
    const n = Number(o.numero.slice(prefix.length));
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  return `${prefix}${String(maxSecuencial + 1).padStart(4, "0")}`;
}

function parseLineas(raw: string): LineaInput[] | null {
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return null;
    return data
      .map((l) => ({
        productoId: String(l.productoId ?? ""),
        cantidad: Number(l.cantidad),
        costoUnitario: Number(l.costoUnitario),
      }))
      .filter((l) => l.productoId && !Number.isNaN(l.cantidad) && l.cantidad > 0 && !Number.isNaN(l.costoUnitario));
  } catch {
    return null;
  }
}

export async function guardarCompra(
  id: string | null,
  _prevState: CompraFormState,
  formData: FormData
): Promise<CompraFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const proveedorId = String(formData.get("proveedorId") ?? "").trim();
  const fechaRaw = String(formData.get("fecha") ?? "").trim();
  const estado = String(formData.get("estado") ?? "BORRADOR") as EstadoOrdenCompra;
  const notas = String(formData.get("notas") ?? "").trim();
  const lineas = parseLineas(String(formData.get("lineasJson") ?? "[]"));

  if (!proveedorId) return { error: "Selecciona un proveedor" };
  if (!lineas || lineas.length === 0) return { error: "Agrega al menos una línea con producto, cantidad y costo" };

  const data = {
    proveedorId,
    fecha: fechaRaw === "" ? new Date() : new Date(fechaRaw),
    estado,
    notas: notas || null,
  };

  let ordenId = id;
  if (id) {
    // Una vez recibida, el stock ya se incrementó según estas líneas: editarlas después
    // dejaría el inventario desincronizado de lo que diga la orden, sin ningún reajuste.
    const actual = await prisma.ordenCompra.findUnique({ where: { id }, select: { estado: true } });
    if (actual?.estado === "RECIBIDA") {
      return { error: "Esta orden ya fue recibida: el stock ya se actualizó y no se puede editar." };
    }
    await prisma.$transaction([
      prisma.ordenCompraLinea.deleteMany({ where: { ordenCompraId: id } }),
      prisma.ordenCompra.update({
        where: { id },
        data: { ...data, lineas: { create: lineas.map((l, orden) => ({ ...l, orden })) } },
      }),
    ]);
  } else {
    try {
      const creada = await prisma.$transaction(async (tx) => {
        const numero = await siguienteNumero(tx);
        return tx.ordenCompra.create({
          data: { ...data, numero, lineas: { create: lineas.map((l, orden) => ({ ...l, orden })) } },
        });
      });
      ordenId = creada.id;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        return { error: "No se pudo generar el número de orden (colisión de secuencial), intenta de nuevo" };
      }
      throw e;
    }
  }

  revalidatePath("/admin/compras");
  redirect(`/admin/compras/${ordenId}`);
}

export async function eliminarCompra(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  const orden = await prisma.ordenCompra.findUnique({ where: { id }, select: { estado: true } });
  if (orden?.estado === "RECIBIDA") {
    // Ya movió stock e insertó movimientos de inventario (ver marcarRecibida) — borrarla
    // dejaría ese stock y esos movimientos sin la orden que los respalda.
    redirect(
      `/admin/compras/${id}?error=${encodeURIComponent(
        "No se puede eliminar: esta orden ya fue marcada como recibida y actualizó el stock."
      )}`
    );
  }

  await prisma.ordenCompra.delete({ where: { id } });
  revalidatePath("/admin/compras");
  redirect("/admin/compras");
}

export async function marcarRecibida(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  const orden = await prisma.ordenCompra.findUnique({ where: { id }, include: { lineas: true } });
  if (!orden || orden.estado === "RECIBIDA") return;

  await prisma.$transaction(async (tx) => {
    // Transición atómica: si dos solicitudes llegan a la vez (doble clic, reintento de red),
    // solo una actualiza una fila (count === 1) y solo esa aplica el stock — la otra ve
    // count === 0 y no vuelve a incrementar nada.
    const { count } = await tx.ordenCompra.updateMany({
      where: { id, estado: { not: "RECIBIDA" } },
      data: { estado: "RECIBIDA" },
    });
    if (count === 0) return;

    for (const l of orden.lineas) {
      await tx.productoInventario.update({
        where: { id: l.productoId },
        data: { stockActual: { increment: l.cantidad } },
      });
      await tx.movimientoInventario.create({
        data: {
          productoId: l.productoId,
          tipo: "ENTRADA",
          cantidad: l.cantidad,
          motivo: "Recepción de orden de compra",
          referencia: orden.numero,
        },
      });
    }
  });

  revalidatePath(`/admin/compras/${id}`);
  revalidatePath("/admin/inventario");
}
