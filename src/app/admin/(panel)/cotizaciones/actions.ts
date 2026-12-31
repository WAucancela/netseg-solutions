"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { EstadoCotizacion, Prisma } from "@/generated/prisma/client";
import { parseCronograma } from "@/lib/cronograma";
import { getSession, puedeVender } from "@/lib/auth";

export type CotizacionFormState = { error: string };

type LineaInput = {
  categoria: string | null;
  descripcion: string;
  cantidad: number;
  unidad: string;
  precioUnitario: number;
  imagenUrl: string | null;
};

export type ProductoBuscado = {
  id: string;
  nombre: string;
  categoria: string;
  sku: string | null;
  unidad: string;
  costoUnitario: number | null;
  margenPct: number | null;
  imagenUrl: string | null;
};

export type BusquedaProductos = { resultados: ProductoBuscado[]; total: number };

const BUSQUEDA_LIMITE = 20;

export async function buscarProductos(query: string): Promise<BusquedaProductos> {
  const session = await getSession();
  if (!puedeVender(session)) return { resultados: [], total: 0 };

  const q = query.trim();
  if (q.length < 2) return { resultados: [], total: 0 };

  // Cada palabra debe aparecer en algún lado (nombre o sku), en cualquier orden — así
  // "camara hikvision 4mp" encuentra "CAMARA IP TUBO 4MP HIKVISION" aunque no sea sustring literal.
  const palabras = q.split(/\s+/).filter(Boolean);
  const where: Prisma.ProductoInventarioWhereInput = {
    AND: palabras.map((palabra) => ({
      OR: [{ nombre: { contains: palabra, mode: "insensitive" } }, { sku: { contains: palabra, mode: "insensitive" } }],
    })),
  };

  // Un término genérico (p. ej. "tubo") puede calzar con muchos más productos de los que se
  // muestran: se devuelve el total real además del recorte, para que la UI avise de recortar
  // la búsqueda en vez de dejar productos invisibles sin ningún indicio de que existen.
  const [productos, total] = await Promise.all([
    prisma.productoInventario.findMany({
      where,
      orderBy: { nombre: "asc" },
      take: BUSQUEDA_LIMITE,
      select: { id: true, nombre: true, categoria: true, sku: true, unidad: true, costoUnitario: true, margenPct: true, imagenUrl: true },
    }),
    prisma.productoInventario.count({ where }),
  ]);

  return {
    total,
    resultados: productos.map((p) => ({
      ...p,
      costoUnitario: p.costoUnitario === null ? null : Number(p.costoUnitario),
      margenPct: p.margenPct === null ? null : Number(p.margenPct),
    })),
  };
}

async function siguienteNumero(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `COT-${year}-`;
  // Lock de transacción (liberado al terminar el commit) para que dos creaciones simultáneas
  // no lean el mismo conteo y generen el mismo numero.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${prefix})::bigint)`;
  // Varias filas pueden compartir numero (distintas versiones), así que se cuenta numero
  // distinto, no filas — de lo contrario el correlativo se adelanta de más.
  const distintos = await tx.cotizacion.findMany({
    where: { numero: { startsWith: prefix } },
    distinct: ["numero"],
    select: { numero: true },
  });
  return `${prefix}${String(distintos.length + 1).padStart(4, "0")}`;
}

function parseLineas(raw: string): LineaInput[] | null {
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return null;
    return data
      .map((l) => {
        const precioRaw = typeof l.precioUnitario === "string" ? l.precioUnitario.trim() : l.precioUnitario;
        return {
          categoria: String(l.categoria ?? "").trim() || null,
          descripcion: String(l.descripcion ?? "").trim(),
          cantidad: Number(l.cantidad),
          unidad: String(l.unidad ?? "u").trim() || "u",
          precioUnitario: precioRaw === "" || precioRaw === null || precioRaw === undefined ? NaN : Number(precioRaw),
          imagenUrl: typeof l.imagenUrl === "string" && l.imagenUrl.trim() ? l.imagenUrl.trim() : null,
        };
      })
      .filter((l) => l.descripcion && Number.isFinite(l.cantidad) && l.cantidad > 0 && Number.isFinite(l.precioUnitario) && l.precioUnitario >= 0);
  } catch {
    return null;
  }
}

export async function guardarCotizacion(
  id: string | null,
  _prevState: CotizacionFormState,
  formData: FormData
): Promise<CotizacionFormState> {
  const session = await getSession();
  if (!puedeVender(session)) return { error: "No tienes permiso para esta acción" };

  const clienteId = String(formData.get("clienteId") ?? "").trim();
  const solicitudId = String(formData.get("solicitudId") ?? "").trim() || null;
  const fechaRaw = String(formData.get("fecha") ?? "").trim();
  const validaHastaRaw = String(formData.get("validaHasta") ?? "").trim();
  const ivaPct = Number(formData.get("ivaPct") ?? 15);
  const descuentoPctRaw = String(formData.get("descuentoPct") ?? "").trim();
  const descuentoPct = descuentoPctRaw === "" ? 0 : Number(descuentoPctRaw);
  const margenRaw = String(formData.get("margenAplicadoPct") ?? "").trim();
  const estado = String(formData.get("estado") ?? "BORRADOR") as EstadoCotizacion;
  const proyecto = String(formData.get("proyecto") ?? "").trim();
  const ubicacion = String(formData.get("ubicacion") ?? "").trim();
  const resumenEjecutivo = String(formData.get("resumenEjecutivo") ?? "").trim();
  const tiempoEjecucion = String(formData.get("tiempoEjecucion") ?? "").trim();
  const validezOferta = String(formData.get("validezOferta") ?? "").trim();
  const criterioCalculo = String(formData.get("criterioCalculo") ?? "").trim();
  const notasTerminos = String(formData.get("notasTerminos") ?? "").trim();
  const formaPagoTexto = String(formData.get("formaPagoTexto") ?? "").trim();
  const notas = String(formData.get("notas") ?? "").trim();
  const lineas = parseLineas(String(formData.get("lineasJson") ?? "[]"));
  let cronogramaCrudo: unknown = [];
  try {
    cronogramaCrudo = JSON.parse(String(formData.get("cronogramaJson") ?? "[]"));
  } catch {
    cronogramaCrudo = [];
  }
  const cronograma = parseCronograma(cronogramaCrudo);

  if (!clienteId) return { error: "Selecciona un cliente" };
  if (!lineas || lineas.length === 0) return { error: "Agrega al menos una línea con descripción, cantidad y precio" };
  if (!Number.isFinite(descuentoPct) || descuentoPct < 0 || descuentoPct > 100) {
    return { error: "El descuento debe ser un porcentaje entre 0 y 100" };
  }

  const data = {
    clienteId,
    solicitudId,
    fecha: fechaRaw === "" ? new Date() : new Date(fechaRaw),
    validaHasta: validaHastaRaw === "" ? null : new Date(validaHastaRaw),
    ivaPct,
    descuentoPct,
    margenAplicadoPct: margenRaw === "" ? null : Number(margenRaw),
    estado,
    proyecto: proyecto || null,
    ubicacion: ubicacion || null,
    resumenEjecutivo: resumenEjecutivo || null,
    tiempoEjecucion: tiempoEjecucion || null,
    validezOferta: validezOferta || null,
    criterioCalculo: criterioCalculo || null,
    notasTerminos: notasTerminos || null,
    formaPagoTexto: formaPagoTexto || null,
    cronogramaJson: cronograma.length > 0 ? cronograma : Prisma.JsonNull,
    notas: notas || null,
  };

  if (!id) {
    const creada = await prisma.$transaction(async (tx) => {
      const numero = await siguienteNumero(tx);
      return tx.cotizacion.create({
        data: { ...data, numero, version: 1, lineas: { create: lineas.map((l, orden) => ({ ...l, orden })) } },
      });
    });
    revalidatePath("/admin/cotizaciones");
    redirect(`/admin/cotizaciones/${creada.id}?guardado=1`);
  }

  const actual = await prisma.cotizacion.findUnique({ where: { id } });
  if (!actual) return { error: "Cotización no encontrada" };

  if (actual.estado === "BORRADOR") {
    // Todavía no se envió a nadie: se edita en el mismo registro, sin versionar.
    await prisma.$transaction([
      prisma.lineaCotizacion.deleteMany({ where: { cotizacionId: id } }),
      prisma.cotizacion.update({
        where: { id },
        data: { ...data, lineas: { create: lineas.map((l, orden) => ({ ...l, orden })) } },
      }),
    ]);
    revalidatePath("/admin/cotizaciones");
    revalidatePath(`/admin/cotizaciones/${id}`);
    redirect(`/admin/cotizaciones/${id}?guardado=1`);
  }

  // Ya se envió/aceptó/etc.: la fila actual queda congelada tal cual, y se crea una versión nueva.
  const origenId = actual.cotizacionOrigenId ?? actual.id;
  const maxVersion = await prisma.cotizacion.aggregate({
    where: { OR: [{ id: origenId }, { cotizacionOrigenId: origenId }] },
    _max: { version: true },
  });
  const nuevaVersion = (maxVersion._max.version ?? actual.version) + 1;

  // Si la versión anterior ya tiene factura o proyecto generado, es un compromiso real: se deja
  // tal cual para no desdecir ese registro. Si no, queda obsoleta en cuanto existe una versión
  // más nueva — se marca VENCIDA para que el cliente ya no pueda aceptarla en el portal ni el
  // admin facturarla por error desde una pestaña vieja (ver botones en /admin/cotizaciones/[id]
  // y /portal, ambos ocultos fuera de ENVIADA/ACEPTADA).
  const [facturaActual, proyectoActual] = await Promise.all([
    prisma.factura.findUnique({ where: { cotizacionId: actual.id }, select: { id: true } }),
    prisma.proyecto.findUnique({ where: { cotizacionId: actual.id }, select: { id: true } }),
  ]);
  const debeVencerAnterior =
    !facturaActual && !proyectoActual && (actual.estado === "ENVIADA" || actual.estado === "ACEPTADA");

  const nueva = await prisma.$transaction(async (tx) => {
    if (debeVencerAnterior) {
      await tx.cotizacion.update({ where: { id: actual.id }, data: { estado: "VENCIDA" } });
    }
    return tx.cotizacion.create({
      data: {
        ...data,
        numero: actual.numero,
        version: nuevaVersion,
        cotizacionOrigenId: origenId,
        lineas: { create: lineas.map((l, orden) => ({ ...l, orden })) },
      },
    });
  });

  revalidatePath("/admin/cotizaciones");
  revalidatePath(`/admin/cotizaciones/${actual.id}`);
  redirect(`/admin/cotizaciones/${nueva.id}?guardado=1`);
}

export async function duplicarCotizacion(id: string) {
  const session = await getSession();
  if (!puedeVender(session)) return;

  const origen = await prisma.cotizacion.findUnique({ where: { id }, include: { lineas: { orderBy: { orden: "asc" } } } });
  if (!origen) return;

  const creada = await prisma.$transaction(async (tx) => {
    const numero = await siguienteNumero(tx);
    return tx.cotizacion.create({
      data: {
        numero,
        version: 1,
        clienteId: origen.clienteId,
        fecha: new Date(),
        ivaPct: origen.ivaPct,
        descuentoPct: origen.descuentoPct,
        margenAplicadoPct: origen.margenAplicadoPct,
        estado: "BORRADOR",
        proyecto: origen.proyecto,
        ubicacion: origen.ubicacion,
        resumenEjecutivo: origen.resumenEjecutivo,
        tiempoEjecucion: origen.tiempoEjecucion,
        validezOferta: origen.validezOferta,
        criterioCalculo: origen.criterioCalculo,
        notasTerminos: origen.notasTerminos,
        formaPagoTexto: origen.formaPagoTexto,
        cronogramaJson: origen.cronogramaJson === null ? Prisma.JsonNull : origen.cronogramaJson,
        notas: origen.notas,
        lineas: {
          create: origen.lineas.map((l, orden) => ({
            categoria: l.categoria,
            descripcion: l.descripcion,
            cantidad: l.cantidad,
            unidad: l.unidad,
            precioUnitario: l.precioUnitario,
            imagenUrl: l.imagenUrl,
            orden,
          })),
        },
      },
    });
  });

  revalidatePath("/admin/cotizaciones");
  redirect(`/admin/cotizaciones/${creada.id}`);
}

export async function eliminarCotizacion(id: string) {
  const session = await getSession();
  if (!puedeVender(session)) redirect(`/admin/cotizaciones/${id}`);

  const [factura, proyecto] = await Promise.all([
    prisma.factura.findUnique({ where: { cotizacionId: id }, select: { id: true } }),
    prisma.proyecto.findUnique({ where: { cotizacionId: id }, select: { id: true } }),
  ]);
  if (factura || proyecto) {
    // Ya se generó una factura o un proyecto (p. ej. en otra pestaña) después de que se cargó esta
    // página: volvemos a la misma cotización para que el estado real (sin botón de eliminar) se refresque.
    redirect(`/admin/cotizaciones/${id}`);
  }

  await prisma.cotizacion.delete({ where: { id } });
  revalidatePath("/admin/cotizaciones");
  redirect("/admin/cotizaciones");
}

// Se llama cuando el admin hace clic en "Enviar cotización" (abre el cliente de correo del
// propio admin con el link al PDF ya armado) — registra que se mandó, aunque no podamos saber
// con certeza si el correo salió realmente, ya que un mailto: no da esa confirmación.
export async function marcarCotizacionEnviada(id: string) {
  const session = await getSession();
  if (!puedeVender(session)) return;

  const cotizacion = await prisma.cotizacion.findUnique({ where: { id }, select: { estado: true } });
  if (!cotizacion || cotizacion.estado !== "BORRADOR") return;

  await prisma.cotizacion.update({ where: { id }, data: { estado: "ENVIADA", enviadaEn: new Date() } });
  revalidatePath(`/admin/cotizaciones/${id}`);
  revalidatePath("/admin/cotizaciones");
}

export type PlantillaFormState = { error: string; ok?: boolean };

export async function guardarPlantillaTerminos(_prevState: PlantillaFormState, formData: FormData): Promise<PlantillaFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const empresaNombre = String(formData.get("empresaNombre") ?? "").trim();
  const empresaRuc = String(formData.get("empresaRuc") ?? "").trim();
  const empresaDireccion = String(formData.get("empresaDireccion") ?? "").trim();
  const empresaTagline = String(formData.get("empresaTagline") ?? "").trim();
  const empresaContacto = String(formData.get("empresaContacto") ?? "").trim();
  const empresaCiudad = String(formData.get("empresaCiudad") ?? "").trim();
  const garantiaTexto = String(formData.get("garantiaTexto") ?? "").trim();
  const formaPagoTexto = String(formData.get("formaPagoTexto") ?? "").trim();
  const requisitosTexto = String(formData.get("requisitosTexto") ?? "").trim();
  const alcanceTexto = String(formData.get("alcanceTexto") ?? "").trim();
  const sriEstablecimiento = String(formData.get("sriEstablecimiento") ?? "001").trim() || "001";
  const sriPuntoEmision = String(formData.get("sriPuntoEmision") ?? "001").trim() || "001";
  const sriAmbiente = formData.get("sriAmbiente") === "2" ? "2" : "1";
  const sriCertificadoPasswordRaw = String(formData.get("sriCertificadoPassword") ?? "");

  if (!empresaNombre) return { error: "El nombre de la empresa es obligatorio" };

  const certificadoFile = formData.get("sriCertificado");
  let sriCertificadoUrl: string | undefined;
  let certificadoAnteriorUrl: string | null = null;
  if (certificadoFile instanceof File && certificadoFile.size > 0) {
    if (certificadoFile.size > 2 * 1024 * 1024) {
      return { error: "El certificado no puede superar los 2 MB" };
    }
    const { put } = await import("@vercel/blob");
    const { randomUUID } = await import("crypto");
    const anterior = await prisma.configuracion.findUnique({ where: { id: "global" }, select: { sriCertificadoUrl: true } });
    certificadoAnteriorUrl = anterior?.sriCertificadoUrl ?? null;
    const blob = await put(`sri-certificados/${randomUUID()}.p12`, certificadoFile, { access: "private" });
    sriCertificadoUrl = blob.url;
    // El blob viejo solo se borra después de que el upsert confirme el nuevo — si se
    // borrara antes y el upsert fallara, la configuración quedaría apuntando a un
    // certificado ya eliminado mientras el nuevo queda huérfano sin referencia.
  }

  const data = {
    empresaNombre,
    empresaRuc,
    empresaDireccion,
    empresaTagline,
    empresaContacto,
    empresaCiudad,
    garantiaTexto,
    formaPagoTexto,
    requisitosTexto,
    alcanceTexto,
    sriEstablecimiento,
    sriPuntoEmision,
    sriAmbiente,
    ...(sriCertificadoUrl ? { sriCertificadoUrl } : {}),
    ...(sriCertificadoPasswordRaw ? { sriCertificadoPassword: sriCertificadoPasswordRaw } : {}),
  };

  await prisma.configuracion.upsert({
    where: { id: "global" },
    create: { id: "global", ...data },
    update: data,
  });

  if (certificadoAnteriorUrl) {
    const { del } = await import("@vercel/blob");
    await del(certificadoAnteriorUrl).catch(() => {});
  }

  revalidatePath("/admin/cotizaciones");
  return { error: "", ok: true };
}
