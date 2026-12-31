import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { guardarCotizacion, eliminarCotizacion, duplicarCotizacion } from "../actions";
import { crearFacturaDesdeCotizacion } from "../../facturas/actions";
import { CotizacionForm } from "../cotizacion-form";
import { TrashIcon } from "@/components/admin-icons";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { parseCronograma } from "@/lib/cronograma";
import { formatFechaHora } from "@/lib/dates";
import { EnviarCotizacionButton } from "./enviar-cotizacion-button";
import { AdjuntosCotizacion } from "./adjuntos-cotizacion";
import { getMargenDefaultPct } from "@/lib/precios.server";
import { listarFrases } from "../../frases-cotizacion/actions";

export const dynamic = "force-dynamic";

export default async function CotizacionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ guardado?: string; error?: string }>;
}) {
  const { id } = await params;
  const { guardado, error } = await searchParams;
  const [cotizacion, clientes, facturaExistente, margenDefaultPct, frasesNota, frasesFormaPago] = await Promise.all([
    prisma.cotizacion.findUnique({
      where: { id },
      include: {
        lineas: { orderBy: { orden: "asc" } },
        cliente: true,
        adjuntos: { orderBy: { createdAt: "desc" } },
        solicitud: { select: { id: true } },
        proyectoGenerado: { select: { id: true, nombre: true } },
      },
    }),
    prisma.cliente.findMany({ orderBy: { razonSocial: "asc" } }),
    prisma.factura.findUnique({ where: { cotizacionId: id } }),
    getMargenDefaultPct(),
    listarFrases("nota"),
    listarFrases("forma_pago"),
  ]);
  if (!cotizacion) notFound();

  const host = (await headers()).get("host") ?? "localhost:3000";
  const proto = host.startsWith("localhost") ? "http" : "https";
  const pdfUrl = `${proto}://${host}/admin/cotizaciones/${cotizacion.id}/pdf`;

  const origenId = cotizacion.cotizacionOrigenId ?? cotizacion.id;
  const versiones = await prisma.cotizacion.findMany({
    where: { OR: [{ id: origenId }, { cotizacionOrigenId: origenId }] },
    orderBy: { version: "asc" },
    select: { id: true, version: true, estado: true, fecha: true },
  });
  const esUltimaVersion = versiones.length === 0 || versiones[versiones.length - 1].id === cotizacion.id;

  return (
    <div>
      <div className="admin-page-head">
        <h1 className="mono">
          {cotizacion.numero}
          {cotizacion.version > 1 && <span style={{ color: "var(--muted)", fontWeight: 400 }}> · v{cotizacion.version}</span>}
        </h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a href={`/admin/cotizaciones/${cotizacion.id}/pdf`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
            Descargar PDF
          </a>
          {cotizacion.estado === "BORRADOR" && (
            <EnviarCotizacionButton
              cotizacionId={cotizacion.id}
              clienteEmail={cotizacion.cliente.email}
              clienteNombre={cotizacion.cliente.nombreComercial || cotizacion.cliente.razonSocial}
              numero={cotizacion.numero}
              pdfUrl={pdfUrl}
            />
          )}
          {facturaExistente ? (
            <Link href={`/admin/facturas/${facturaExistente.id}`} className="btn btn-ghost btn-sm">
              Ver factura {facturaExistente.numero}
            </Link>
          ) : (
            cotizacion.estado === "ACEPTADA" && (
              <form action={crearFacturaDesdeCotizacion.bind(null, cotizacion.id)}>
                <button type="submit" className="btn btn-primary btn-sm">
                  Generar factura
                </button>
              </form>
            )
          )}
          {cotizacion.proyectoGenerado ? (
            <Link href={`/admin/proyectos/${cotizacion.proyectoGenerado.id}`} className="btn btn-ghost btn-sm">
              Ver proyecto {cotizacion.proyectoGenerado.nombre}
            </Link>
          ) : (
            cotizacion.estado === "ACEPTADA" && (
              <Link
                href={`/admin/proyectos/nuevo?clienteId=${cotizacion.clienteId}&cotizacionId=${cotizacion.id}`}
                className="btn btn-ghost btn-sm"
              >
                Crear proyecto
              </Link>
            )
          )}
          <form action={duplicarCotizacion.bind(null, cotizacion.id)}>
            <button type="submit" className="btn btn-ghost btn-sm">
              Duplicar
            </button>
          </form>
          {facturaExistente || cotizacion.proyectoGenerado ? (
            <span style={{ display: "inline-flex", flexDirection: "column", gap: 2 }}>
              <button type="button" className="btn btn-ghost btn-sm" disabled aria-describedby="eliminar-cotizacion-motivo">
                <TrashIcon /> Eliminar
              </button>
              <span id="eliminar-cotizacion-motivo" className="form-note" style={{ margin: 0 }}>
                {facturaExistente ? "No se puede eliminar: ya tiene una factura generada" : "No se puede eliminar: ya tiene un proyecto creado"}
              </span>
            </span>
          ) : (
            <form action={eliminarCotizacion.bind(null, cotizacion.id)}>
              <ConfirmSubmitButton className="btn btn-ghost btn-sm" message="¿Eliminar esta cotización? Esta acción no se puede deshacer.">
                <TrashIcon /> Eliminar
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </div>

      {guardado === "1" && (
        <p className="form-note ok" role="status" style={{ marginBottom: 14 }}>
          Guardado correctamente.
        </p>
      )}
      {error && (
        <p className="form-note error" role="status" style={{ marginBottom: 14 }}>
          {error}
        </p>
      )}

      {versiones.length > 1 && (
        <div className="admin-card" style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: ".82rem", color: "var(--muted)" }}>Versiones de {cotizacion.numero}:</span>
          {versiones.map((v) => (
            <Link
              key={v.id}
              href={`/admin/cotizaciones/${v.id}`}
              className="btn btn-sm"
              style={{
                background: v.id === cotizacion.id ? "var(--accent)" : "var(--surface-2)",
                color: v.id === cotizacion.id ? "var(--accent-fg)" : "var(--fg)",
                border: "1px solid var(--border)",
              }}
            >
              v{v.version} — {v.estado}
            </Link>
          ))}
        </div>
      )}

      {!esUltimaVersion && (
        <p className="form-note" role="status" style={{ marginBottom: 14, color: "var(--muted)" }}>
          Esta es la versión v{cotizacion.version}, no la más reciente. Se muestra tal como se envió — para seguir
          cotizando, abre la última versión de la lista de arriba.
        </p>
      )}

      {cotizacion.solicitud && (
        <p className="form-note" role="status" style={{ marginBottom: 14, color: "var(--muted)" }}>
          Origen: <Link href={`/admin/solicitudes/${cotizacion.solicitud.id}`}>solicitud del portal</Link>
        </p>
      )}

      {(cotizacion.enviadaEn || cotizacion.fechaRespuestaCliente) && (
        <p className="form-note" role="status" style={{ marginBottom: 14, color: "var(--muted)" }}>
          {cotizacion.enviadaEn && <>Enviada al cliente el {formatFechaHora(cotizacion.enviadaEn)}. </>}
          {cotizacion.fechaRespuestaCliente && (
            <>
              El cliente respondió <strong>{cotizacion.estado === "ACEPTADA" ? "Aceptada" : "Rechazada"}</strong> el{" "}
              {formatFechaHora(cotizacion.fechaRespuestaCliente)} desde el portal.
              {cotizacion.motivoRechazo && <> Motivo: {cotizacion.motivoRechazo}</>}
            </>
          )}
        </p>
      )}

      <AdjuntosCotizacion cotizacionId={cotizacion.id} adjuntos={cotizacion.adjuntos} />

      <CotizacionForm
        action={guardarCotizacion.bind(null, cotizacion.id)}
        clientes={clientes}
        margenDefaultPct={margenDefaultPct}
        frasesNota={frasesNota}
        frasesFormaPago={frasesFormaPago}
        esNuevaVersion={esUltimaVersion && cotizacion.estado !== "BORRADOR"}
        inicial={{
          clienteId: cotizacion.clienteId,
          solicitudId: cotizacion.solicitudId,
          fecha: cotizacion.fecha.toISOString(),
          validaHasta: cotizacion.validaHasta ? cotizacion.validaHasta.toISOString() : null,
          ivaPct: Number(cotizacion.ivaPct),
          descuentoPct: Number(cotizacion.descuentoPct),
          margenAplicadoPct: cotizacion.margenAplicadoPct === null ? null : Number(cotizacion.margenAplicadoPct),
          estado: cotizacion.estado,
          proyecto: cotizacion.proyecto,
          ubicacion: cotizacion.ubicacion,
          resumenEjecutivo: cotizacion.resumenEjecutivo,
          tiempoEjecucion: cotizacion.tiempoEjecucion,
          validezOferta: cotizacion.validezOferta,
          criterioCalculo: cotizacion.criterioCalculo,
          notasTerminos: cotizacion.notasTerminos,
          formaPagoTexto: cotizacion.formaPagoTexto,
          cronograma: parseCronograma(cotizacion.cronogramaJson),
          notas: cotizacion.notas,
          lineas: cotizacion.lineas.map((l) => ({
            categoria: l.categoria ?? "",
            descripcion: l.descripcion,
            cantidad: String(Number(l.cantidad)),
            unidad: l.unidad,
            precioUnitario: String(Number(l.precioUnitario)),
            imagenUrl: l.imagenUrl,
          })),
        }}
      />
    </div>
  );
}
