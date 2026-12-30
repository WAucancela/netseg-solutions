"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { put, del } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { TipoProductoInventario } from "@/generated/prisma/client";
import { inferirCategoria } from "@/lib/taxonomia";
import { parseCsv } from "@/lib/csv";
import { getSession } from "@/lib/auth";
import { extensionParaImagen } from "@/lib/imagenes";

export type ProductoFormState = { error: string; ok?: boolean };

const IMAGEN_MAX_BYTES = 5 * 1024 * 1024;

export async function guardarProducto(
  id: string | null,
  _prevState: ProductoFormState,
  formData: FormData
): Promise<ProductoFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const nombre = String(formData.get("nombre") ?? "").trim();
  const categoria = String(formData.get("categoria") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim();
  const unidad = String(formData.get("unidad") ?? "unidad").trim();
  const tipo = String(formData.get("tipo") ?? "SIMPLE") as TipoProductoInventario;
  const stockMinimoRaw = String(formData.get("stockMinimo") ?? "0").trim();
  const costoUnitarioRaw = String(formData.get("costoUnitario") ?? "").trim();
  const margenPctRaw = String(formData.get("margenPct") ?? "").trim();
  const proveedorId = String(formData.get("proveedorId") ?? "").trim();
  const imagenFile = formData.get("imagen");
  const quitarImagen = formData.get("quitarImagen") === "on";

  if (!nombre || !categoria) return { error: "Nombre y categoría son obligatorios" };

  let nuevaImagenUrl: string | null | undefined;

  if (imagenFile instanceof File && imagenFile.size > 0) {
    const ext = extensionParaImagen(imagenFile.type);
    if (!ext) {
      return { error: "El archivo de imagen debe ser JPG, PNG, WEBP o GIF" };
    }
    if (imagenFile.size > IMAGEN_MAX_BYTES) {
      return { error: "La imagen no puede superar los 5 MB" };
    }
    const blob = await put(`productos/${randomUUID()}.${ext}`, imagenFile, {
      access: "public",
      addRandomSuffix: false,
      contentType: imagenFile.type,
    });
    nuevaImagenUrl = blob.url;
  } else if (quitarImagen) {
    nuevaImagenUrl = null;
  }

  const data = {
    nombre,
    categoria,
    sku: sku || null,
    unidad: unidad || "unidad",
    tipo,
    stockMinimo: stockMinimoRaw === "" ? 0 : Number(stockMinimoRaw),
    costoUnitario: costoUnitarioRaw === "" ? null : Number(costoUnitarioRaw),
    margenPct: margenPctRaw === "" ? null : Number(margenPctRaw),
    proveedorId: proveedorId || null,
    ...(nuevaImagenUrl !== undefined ? { imagenUrl: nuevaImagenUrl } : {}),
  };

  try {
    if (id) {
      let imagenAnterior: string | null = null;
      if (nuevaImagenUrl !== undefined) {
        const actual = await prisma.productoInventario.findUnique({ where: { id }, select: { imagenUrl: true } });
        imagenAnterior = actual?.imagenUrl ?? null;
      }
      await prisma.productoInventario.update({ where: { id }, data });
      if (imagenAnterior && imagenAnterior !== nuevaImagenUrl) {
        await del(imagenAnterior).catch(() => {});
      }
      revalidatePath("/admin/inventario");
      revalidatePath(`/admin/inventario/${id}`);
      return { error: "", ok: true };
    }
    const creado = await prisma.productoInventario.create({ data });
    revalidatePath("/admin/inventario");
    redirect(`/admin/inventario/${creado.id}`);
  } catch (e: unknown) {
    if (e instanceof Error && e.message.includes("Unique constraint")) {
      return { error: "Ya existe un producto con ese SKU" };
    }
    throw e;
  }
}

export async function eliminarProducto(id: string) {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return;

  const producto = await prisma.productoInventario.delete({ where: { id } });
  if (producto.imagenUrl) {
    await del(producto.imagenUrl).catch(() => {});
  }
  revalidatePath("/admin/inventario");
  redirect("/admin/inventario");
}

export type AjusteFormState = { error: string };

export async function ajustarStock(
  productoId: string,
  _prevState: AjusteFormState,
  formData: FormData
): Promise<AjusteFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const tipo = String(formData.get("tipo") ?? "AJUSTE") as "ENTRADA" | "SALIDA" | "AJUSTE";
  const cantidad = Number(formData.get("cantidad") ?? 0);
  const motivo = String(formData.get("motivo") ?? "").trim();

  if (!cantidad || cantidad <= 0) return { error: "La cantidad debe ser mayor a 0" };

  const delta = tipo === "SALIDA" ? -cantidad : cantidad;

  await prisma.$transaction([
    prisma.productoInventario.update({
      where: { id: productoId },
      data: { stockActual: { increment: delta } },
    }),
    prisma.movimientoInventario.create({
      data: { productoId, tipo, cantidad, motivo: motivo || null },
    }),
  ]);

  revalidatePath(`/admin/inventario/${productoId}`);
  revalidatePath("/admin/inventario");
  return { error: "" };
}

async function descargarYSubirImagen(url: string): Promise<{ url: string } | { error: string }> {
  let resp: Response;
  try {
    resp = await fetch(url);
  } catch {
    return { error: `no se pudo descargar la imagen (${url})` };
  }
  if (!resp.ok) return { error: `la imagen respondió ${resp.status} (${url})` };

  const contentType = resp.headers.get("content-type") ?? "";
  const ext = extensionParaImagen(contentType);
  if (!ext) return { error: `tipo de imagen no soportado "${contentType}" (${url})` };

  const buffer = await resp.arrayBuffer();
  if (buffer.byteLength === 0) return { error: `imagen vacía (${url})` };
  if (buffer.byteLength > IMAGEN_MAX_BYTES) return { error: `imagen supera 5 MB (${url})` };

  const blob = await put(`productos/${randomUUID()}.${ext}`, Buffer.from(buffer), {
    access: "public",
    addRandomSuffix: false,
    contentType,
  });
  return { url: blob.url };
}

export type ImportarFormState = { mensaje: string; errores: string[] };

export async function importarProductos(
  _prevState: ImportarFormState,
  formData: FormData
): Promise<ImportarFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { mensaje: "", errores: ["No tienes permiso para esta acción"] };

  const archivo = formData.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { mensaje: "", errores: ["Selecciona un archivo CSV"] };
  }

  const texto = await archivo.text();
  const filas = parseCsv(texto);
  if (filas.length < 2) {
    return { mensaje: "", errores: ["El archivo está vacío o solo tiene encabezados"] };
  }

  const headers = filas[0].map((h) => h.trim().toLowerCase());
  const col = (nombre: string) => headers.indexOf(nombre);
  const iNombre = col("nombre");
  const iCategoria = col("categoria");
  if (iNombre === -1 || iCategoria === -1) {
    return { mensaje: "", errores: ['El archivo debe tener al menos las columnas "nombre" y "categoria"'] };
  }
  const iSku = col("sku");
  const iUnidad = col("unidad");
  const iTipo = col("tipo");
  const iStockActual = col("stockactual");
  const iStockMinimo = col("stockminimo");
  const iCosto = col("costounitario");
  const iProveedor = col("proveedor");
  const iImagenUrl = col("imagenurl");

  type FilaValida = {
    sku: string | null;
    nombre: string;
    categoria: string;
    unidad: string | undefined;
    tipo: TipoProductoInventario | undefined;
    stockActual: number;
    stockMinimo: number | undefined;
    costoUnitario: number | null | undefined;
    proveedorNombre: string | null | undefined;
    imagenUrl: string | null;
  };

  const errores: string[] = [];
  const validas: FilaValida[] = [];
  let categoriaAproximada = 0;

  for (let f = 1; f < filas.length; f++) {
    const fila = filas[f];
    if (fila.length === 0 || fila.every((c) => c.trim() === "")) continue;
    const numLinea = f + 1;

    const nombre = (fila[iNombre] ?? "").trim();
    const categoriaRaw = (fila[iCategoria] ?? "").trim();
    if (!nombre || !categoriaRaw) {
      errores.push(`Línea ${numLinea}: falta nombre o categoría`);
      continue;
    }

    // Nunca rechaza por categoría: si no coincide exacto con nuestro catálogo, la aproxima
    // por palabra clave (ver inferirCategoria) y en el peor caso cae en "Otro".
    const categoria = inferirCategoria(categoriaRaw);
    if (categoria === "OTR" && categoriaRaw.toLowerCase() !== "otro" && categoriaRaw.toLowerCase() !== "otros") {
      categoriaAproximada++;
    }

    const sku = iSku === -1 ? "" : (fila[iSku] ?? "").trim();
    const unidadRaw = iUnidad === -1 ? "" : (fila[iUnidad] ?? "").trim();
    const tipoRaw = iTipo === -1 ? "" : (fila[iTipo] ?? "").trim().toUpperCase();
    const costoRaw = iCosto === -1 ? "" : (fila[iCosto] ?? "").trim();
    const stockMinimoRaw = iStockMinimo === -1 ? "" : (fila[iStockMinimo] ?? "").trim();
    const stockActualRaw = iStockActual === -1 ? "" : (fila[iStockActual] ?? "").trim();
    const proveedorRaw = iProveedor === -1 ? "" : (fila[iProveedor] ?? "").trim();
    const imagenUrlRaw = iImagenUrl === -1 ? "" : (fila[iImagenUrl] ?? "").trim();

    if (costoRaw && Number.isNaN(Number(costoRaw))) {
      errores.push(`Línea ${numLinea}: costo unitario inválido`);
      continue;
    }
    if (stockMinimoRaw && Number.isNaN(Number(stockMinimoRaw))) {
      errores.push(`Línea ${numLinea}: stock mínimo inválido`);
      continue;
    }
    if (stockActualRaw && Number.isNaN(Number(stockActualRaw))) {
      errores.push(`Línea ${numLinea}: stock actual inválido`);
      continue;
    }

    // Una columna ausente del archivo (índice -1) deja el campo en undefined: al actualizar un
    // producto existente no se toca ese campo, en vez de resetearlo al default (bug previo de
    // archivos editados a propósito con menos columnas que el formato completo).
    validas.push({
      sku: sku || null,
      nombre,
      categoria,
      unidad: iUnidad === -1 ? undefined : unidadRaw || "unidad",
      tipo: iTipo === -1 ? undefined : (tipoRaw === "COMPUESTO" ? "COMPUESTO" : "SIMPLE"),
      stockActual: stockActualRaw === "" ? 0 : Number(stockActualRaw),
      stockMinimo: iStockMinimo === -1 ? undefined : (stockMinimoRaw === "" ? 0 : Number(stockMinimoRaw)),
      costoUnitario: iCosto === -1 ? undefined : (costoRaw === "" ? null : Number(costoRaw)),
      proveedorNombre: iProveedor === -1 ? undefined : (proveedorRaw || null),
      imagenUrl: imagenUrlRaw || null,
    });
  }

  if (validas.length === 0) {
    return { mensaje: "", errores: errores.length ? errores : ["No se encontraron filas válidas para importar"] };
  }

  // Proveedores: crea automáticamente los que vengan en el archivo y no existan todavía,
  // en vez de descartar la referencia (evita cientos de avisos repetidos en archivos grandes).
  const nombresProveedor = [...new Set(validas.map((f) => f.proveedorNombre).filter((n): n is string => !!n))];
  const proveedoresExistentes = await prisma.proveedor.findMany({
    where: { nombre: { in: nombresProveedor } },
    select: { id: true, nombre: true },
  });
  const proveedorPorNombre = new Map(proveedoresExistentes.map((p) => [p.nombre.toLowerCase(), p.id]));
  const porCrear = nombresProveedor.filter((n) => !proveedorPorNombre.has(n.toLowerCase()));
  if (porCrear.length > 0) {
    await prisma.proveedor.createMany({
      data: porCrear.map((nombre) => ({ nombre })),
      skipDuplicates: true,
    });
    const nuevos = await prisma.proveedor.findMany({
      where: { nombre: { in: porCrear } },
      select: { id: true, nombre: true },
    });
    for (const p of nuevos) proveedorPorNombre.set(p.nombre.toLowerCase(), p.id);
  }

  // Divide en crear/actualizar con UNA consulta (no una por fila) para soportar archivos de
  // miles de líneas sin agotar el tiempo de una transacción interactiva.
  const skusDelArchivo = validas.map((f) => f.sku).filter((s): s is string => !!s);
  const existentes =
    skusDelArchivo.length > 0
      ? await prisma.productoInventario.findMany({
          where: { sku: { in: skusDelArchivo } },
          select: { id: true, sku: true, imagenUrl: true },
        })
      : [];
  const idPorSku = new Map(existentes.map((p) => [p.sku as string, p.id]));
  const imagenActualPorSku = new Map(existentes.map((p) => [p.sku as string, p.imagenUrl]));

  const paraCrear = validas.filter((f) => !f.sku || !idPorSku.has(f.sku));
  const paraActualizar = validas.filter((f) => f.sku && idPorSku.has(f.sku));

  const nuevosConId = paraCrear.map((f) => ({ ...f, id: randomUUID() }));

  // Imágenes por URL: solo se descargan para filas que de verdad la traen y, al actualizar,
  // solo si el producto todavía no tiene una propia (nunca pisa una imagen ya subida a mano).
  // Concurrencia baja y errores por fila (no abortan el resto) porque dependen de un sitio externo.
  const IMG_CONCURRENCIA = 6;
  const filasConImagenNueva = [...nuevosConId, ...paraActualizar].filter(
    (f) => f.imagenUrl && (!f.sku || !imagenActualPorSku.get(f.sku))
  );
  const imagenSubidaPorSku = new Map<string, string>();
  for (let i = 0; i < filasConImagenNueva.length; i += IMG_CONCURRENCIA) {
    const lote = filasConImagenNueva.slice(i, i + IMG_CONCURRENCIA);
    await Promise.all(
      lote.map(async (f) => {
        const resultado = await descargarYSubirImagen(f.imagenUrl!);
        if ("error" in resultado) {
          errores.push(`SKU ${f.sku ?? "(sin sku)"}: ${resultado.error}`);
        } else if (f.sku) {
          imagenSubidaPorSku.set(f.sku, resultado.url);
        }
      })
    );
  }

  if (nuevosConId.length > 0) {
    await prisma.productoInventario.createMany({
      data: nuevosConId.map((f) => ({
        id: f.id,
        sku: f.sku,
        nombre: f.nombre,
        categoria: f.categoria,
        unidad: f.unidad ?? "unidad",
        tipo: f.tipo ?? "SIMPLE",
        stockActual: f.stockActual,
        stockMinimo: f.stockMinimo ?? 0,
        costoUnitario: f.costoUnitario ?? null,
        proveedorId: f.proveedorNombre ? (proveedorPorNombre.get(f.proveedorNombre.toLowerCase()) ?? null) : null,
        imagenUrl: f.sku ? (imagenSubidaPorSku.get(f.sku) ?? null) : null,
      })),
      skipDuplicates: true,
    });

    const conStockInicial = nuevosConId.filter((f) => f.stockActual > 0);
    if (conStockInicial.length > 0) {
      await prisma.movimientoInventario.createMany({
        data: conStockInicial.map((f) => ({
          productoId: f.id,
          tipo: "ENTRADA" as const,
          cantidad: f.stockActual,
          motivo: "Carga inicial por importación",
        })),
      });
    }
  }

  const CONCURRENCIA = 20;
  for (let i = 0; i < paraActualizar.length; i += CONCURRENCIA) {
    const lote = paraActualizar.slice(i, i + CONCURRENCIA);
    await Promise.all(
      lote.map((f) =>
        prisma.productoInventario.update({
          where: { id: idPorSku.get(f.sku as string)! },
          data: {
            nombre: f.nombre,
            categoria: f.categoria,
            ...(f.unidad !== undefined ? { unidad: f.unidad } : {}),
            ...(f.tipo !== undefined ? { tipo: f.tipo } : {}),
            ...(f.stockMinimo !== undefined ? { stockMinimo: f.stockMinimo } : {}),
            ...(f.costoUnitario !== undefined ? { costoUnitario: f.costoUnitario } : {}),
            ...(f.sku && imagenSubidaPorSku.has(f.sku) ? { imagenUrl: imagenSubidaPorSku.get(f.sku) } : {}),
            ...(f.proveedorNombre !== undefined
              ? { proveedorId: f.proveedorNombre ? (proveedorPorNombre.get(f.proveedorNombre.toLowerCase()) ?? null) : null }
              : {}),
          },
        })
      )
    );
  }

  if (categoriaAproximada > 0) {
    errores.push(
      `${categoriaAproximada} producto(s) se cargaron con categoría "Otro" porque su categoría original del archivo no tiene equivalente exacto en el sistema — puedes reclasificarlos luego desde su ficha.`
    );
  }

  revalidatePath("/admin/inventario");
  return {
    mensaje: `Importación completa: ${nuevosConId.length} producto(s) creado(s), ${paraActualizar.length} actualizado(s).`,
    errores,
  };
}

export type MargenFormState = { error: string; ok?: boolean };

export async function guardarMargenDefault(
  _prevState: MargenFormState,
  formData: FormData
): Promise<MargenFormState> {
  const session = await getSession();
  if (session?.rol !== "ADMIN") return { error: "No tienes permiso para esta acción" };

  const margenRaw = String(formData.get("margenDefaultPct") ?? "").trim();
  const margen = Number(margenRaw);
  if (margenRaw === "" || Number.isNaN(margen) || margen < 0) {
    return { error: "El margen debe ser un número mayor o igual a 0" };
  }

  await prisma.configuracion.upsert({
    where: { id: "global" },
    create: { id: "global", margenDefaultPct: margen },
    update: { margenDefaultPct: margen },
  });

  revalidatePath("/admin/inventario");
  return { error: "", ok: true };
}
