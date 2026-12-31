import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "@/lib/prisma";
import { parseCronograma } from "@/lib/cronograma";
import { getSession } from "@/lib/auth";
import { CotizacionPdf, type CotizacionPdfData } from "../cotizacion-pdf";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const [cotizacion, configuracion] = await Promise.all([
    prisma.cotizacion.findUnique({
      where: { id },
      include: { cliente: true, lineas: { orderBy: { orden: "asc" } } },
    }),
    prisma.configuracion.findUnique({ where: { id: "global" } }),
  ]);

  if (!cotizacion) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  // ADMIN/VENDEDOR/TECNICO ven cualquier cotización; un CLIENTE solo la suya.
  if (session.rol === "CLIENTE" && cotizacion.clienteId !== session.clienteId) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const data: CotizacionPdfData = {
    numero: cotizacion.numero,
    version: cotizacion.version,
    fecha: cotizacion.fecha.toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" }),
    validaHasta: cotizacion.validaHasta
      ? cotizacion.validaHasta.toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" })
      : null,
    ivaPct: Number(cotizacion.ivaPct),
    descuentoPct: Number(cotizacion.descuentoPct),
    proyecto: cotizacion.proyecto,
    ubicacion: cotizacion.ubicacion,
    resumenEjecutivo: cotizacion.resumenEjecutivo,
    tiempoEjecucion: cotizacion.tiempoEjecucion,
    validezOferta: cotizacion.validezOferta,
    criterioCalculo: cotizacion.criterioCalculo,
    notasTerminos: cotizacion.notasTerminos,
    cronograma: parseCronograma(cotizacion.cronogramaJson),
    lineas: cotizacion.lineas.map((l) => ({
      categoria: l.categoria,
      descripcion: l.descripcion,
      cantidad: Number(l.cantidad),
      unidad: l.unidad,
      precioUnitario: Number(l.precioUnitario),
      imagenUrl: l.imagenUrl,
    })),
    cliente: {
      razonSocial: cotizacion.cliente.razonSocial,
      nombreComercial: cotizacion.cliente.nombreComercial,
      ruc: cotizacion.cliente.ruc,
      direccion: cotizacion.cliente.direccion,
      telefono: cotizacion.cliente.telefono,
      email: cotizacion.cliente.email,
    },
    empresa: {
      nombre: configuracion?.empresaNombre ?? "NETSEG SOLUTIONS",
      ruc: configuracion?.empresaRuc ?? "",
      direccion: configuracion?.empresaDireccion ?? "",
      tagline: configuracion?.empresaTagline ?? "Seguridad electrónica · Infraestructura de redes · Domótica",
      contacto: configuracion?.empresaContacto ?? "info@netsegsolutions.ec",
      ciudad: configuracion?.empresaCiudad ?? "Guayaquil, Ecuador",
      garantiaTexto: configuracion?.garantiaTexto ?? "",
      formaPagoTexto: cotizacion.formaPagoTexto ?? configuracion?.formaPagoTexto ?? "",
      requisitosTexto: configuracion?.requisitosTexto ?? "",
      alcanceTexto: configuracion?.alcanceTexto ?? "",
    },
  };

  const buffer = await renderToBuffer(CotizacionPdf({ data }));
  const nombreArchivo = `${cotizacion.numero}${cotizacion.version > 1 ? `-v${cotizacion.version}` : ""}.pdf`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nombreArchivo}"`,
    },
  });
}
