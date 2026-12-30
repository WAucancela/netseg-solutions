"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { getEmisorConfig, generarClaveAcceso, generarNumeroComprobante, generarXmlFactura, type EmisorConfig } from "@/lib/sri";
import { getSession } from "@/lib/auth";

export type FacturaFormState = { error: string };

type LineaInput = { descripcion: string; cantidad: number; precioUnitario: number };

function parseLineas(raw: string): LineaInput[] | null {
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return null;
    return data
      .map((l) => ({
        descripcion: String(l.descripcion ?? "").trim(),
        cantidad: Number(l.cantidad),
        precioUnitario: Number(l.precioUnitario),
      }))
      .filter((l) => l.descripcion && !Number.isNaN(l.cantidad) && !Number.isNaN(l.precioUnitario));
  } catch {
    return null;
  }
}

async function reservarSecuencial(tx: Prisma.TransactionClient, emisor: EmisorConfig | null): Promise<string> {
  const prefix = emisor ? `${emisor.establecimiento}-${emisor.puntoEmision}-` : "000-000-";
  // Lock de transacción (liberado al terminar el commit) para que dos creaciones simultáneas
  // no lean el mismo secuencial y generen el mismo numero.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${prefix})::bigint)`;
  const existentes = await tx.factura.findMany({
    where: { numero: { startsWith: prefix } },
    select: { numero: true },
  });
  const maxSecuencial = existentes.reduce((max, f) => {
    const n = Number(f.numero.slice(prefix.length));
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  return String(maxSecuencial + 1);
}

export async function crearFactura(
  _prevState: FacturaFormState,
  formData: FormData
): Promise<FacturaFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const clienteId = String(formData.get("clienteId") ?? "").trim();
  const ivaPct = Number(formData.get("ivaPct") ?? 15);
  const notas = String(formData.get("notas") ?? "").trim();
  const lineas = parseLineas(String(formData.get("lineasJson") ?? "[]"));

  if (!clienteId) return { error: "Selecciona un cliente" };
  if (!lineas || lineas.length === 0) return { error: "Agrega al menos una línea" };

  const emisor = await getEmisorConfig();

  let factura;
  try {
    factura = await prisma.$transaction(async (tx) => {
      const secuencial = await reservarSecuencial(tx, emisor);
      const numero = emisor
        ? generarNumeroComprobante(emisor, secuencial)
        : `000-000-${secuencial.padStart(9, "0")}`;
      return tx.factura.create({
        data: {
          numero,
          clienteId,
          ivaPct,
          notas: notas || null,
          lineas: { create: lineas.map((l, orden) => ({ ...l, orden })) },
        },
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "No se pudo generar el número de factura (colisión de secuencial), intenta de nuevo" };
    }
    throw e;
  }

  revalidatePath("/admin/facturas");
  redirect(`/admin/facturas/${factura.id}`);
}

export async function crearFacturaDesdeCotizacion(cotizacionId: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  const cotizacion = await prisma.cotizacion.findUnique({
    where: { id: cotizacionId },
    include: { lineas: true },
  });
  if (!cotizacion || cotizacion.estado !== "ACEPTADA") return;

  const existente = await prisma.factura.findUnique({ where: { cotizacionId } });
  if (existente) redirect(`/admin/facturas/${existente.id}`);

  const emisor = await getEmisorConfig();

  let factura;
  try {
    factura = await prisma.$transaction(async (tx) => {
      const secuencial = await reservarSecuencial(tx, emisor);
      const numero = emisor
        ? generarNumeroComprobante(emisor, secuencial)
        : `000-000-${secuencial.padStart(9, "0")}`;
      return tx.factura.create({
        data: {
          numero,
          clienteId: cotizacion.clienteId,
          cotizacionId: cotizacion.id,
          ivaPct: cotizacion.ivaPct,
          descuentoPct: cotizacion.descuentoPct,
          lineas: {
            create: cotizacion.lineas.map((l, orden) => ({
              descripcion: l.descripcion,
              cantidad: l.cantidad,
              precioUnitario: l.precioUnitario,
              orden,
            })),
          },
        },
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      redirect(
        `/admin/cotizaciones/${cotizacionId}?error=${encodeURIComponent(
          "No se pudo generar el número de factura (colisión de secuencial), intenta de nuevo."
        )}`
      );
    }
    throw e;
  }

  revalidatePath("/admin/facturas");
  redirect(`/admin/facturas/${factura.id}`);
}

export async function generarXmlYClave(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const emisor = await getEmisorConfig();
  if (!emisor) {
    return { error: "Configura el RUC y los demás datos del emisor en Cotizaciones → Marca y plantilla antes de generar el XML." };
  }

  const factura = await prisma.factura.findUnique({
    where: { id },
    include: { cliente: true, lineas: true },
  });
  if (!factura || factura.estado !== "BORRADOR") return { error: "" };

  const [, , secuencial] = factura.numero.split("-");
  const claveAcceso = generarClaveAcceso({ fecha: factura.fecha, emisor, secuencial: secuencial ?? "1" });
  const xml = generarXmlFactura({
    claveAcceso,
    numero: factura.numero,
    fecha: factura.fecha,
    emisor,
    cliente: { razonSocial: factura.cliente.razonSocial, ruc: factura.cliente.ruc, direccion: factura.cliente.direccion },
    lineas: factura.lineas.map((l) => ({
      descripcion: l.descripcion,
      cantidad: Number(l.cantidad),
      precioUnitario: Number(l.precioUnitario),
    })),
    ivaPct: Number(factura.ivaPct),
    descuentoPct: Number(factura.descuentoPct),
  });

  await prisma.factura.update({
    where: { id },
    data: { claveAcceso, xml, estado: "GENERADA" },
  });

  revalidatePath(`/admin/facturas/${id}`);
  return { error: "" };
}

export async function anularFactura(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  await prisma.factura.update({ where: { id }, data: { estado: "ANULADA" } });
  revalidatePath(`/admin/facturas/${id}`);
}

export async function eliminarFactura(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  await prisma.factura.delete({ where: { id } });
  revalidatePath("/admin/facturas");
  redirect("/admin/facturas");
}
