"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { buscarProductos, type CotizacionFormState, type ProductoBuscado } from "./actions";
import { buscarActividades, type ActividadCatalogoBuscada } from "../actividades/actions";
import type { FraseBuscada } from "../frases-cotizacion/actions";
import type { ActividadCronograma, TipoActividadCronograma } from "@/lib/cronograma";
import { ArrowUpIcon, ArrowDownIcon } from "@/components/admin-icons";
import { lineaInputStyle } from "@/lib/form-styles";
import { calcularPvp } from "@/lib/precios";
import { mostrarFotoEnCotizacion, CATEGORIA_OPCIONES } from "@/lib/taxonomia";

const initialState: CotizacionFormState = { error: "" };

type Linea = {
  categoria: string;
  descripcion: string;
  cantidad: string;
  unidad: string;
  precioUnitario: string;
  imagenUrl: string | null;
};

type CotizacionInicial = {
  clienteId: string;
  solicitudId: string | null;
  fecha: string;
  validaHasta: string | null;
  ivaPct: number;
  descuentoPct: number;
  margenAplicadoPct: number | null;
  estado: string;
  proyecto: string | null;
  ubicacion: string | null;
  resumenEjecutivo: string | null;
  tiempoEjecucion: string | null;
  validezOferta: string | null;
  criterioCalculo: string | null;
  notasTerminos: string | null;
  formaPagoTexto: string | null;
  cronograma: ActividadCronograma[];
  notas: string | null;
  lineas: Linea[];
};

function totales(lineas: Linea[], ivaPct: number, descuentoPct: number) {
  const subtotal = lineas.reduce((acc, l) => acc + (Number(l.cantidad) || 0) * (Number(l.precioUnitario) || 0), 0);
  const descuento = subtotal * (descuentoPct / 100);
  const baseConDescuento = subtotal - descuento;
  const iva = baseConDescuento * (ivaPct / 100);
  return { subtotal, descuento, baseConDescuento, iva, total: baseConDescuento + iva };
}

const fmt = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const TIPOS_ACTIVIDAD: { value: TipoActividadCronograma; label: string }[] = [
  { value: "sitio", label: "Trabajo en sitio" },
  { value: "taller", label: "Fabricación en taller" },
  { value: "hito", label: "Hito de entrega" },
];

const VALIDEZ_OFERTA_OPCIONES = [
  "8 días calendario",
  "15 días calendario",
  "30 días calendario",
  "45 días calendario",
  "60 días calendario",
];
const VALIDEZ_OFERTA_DEFECTO = "15 días calendario";

function extraerDias(texto: string): number | null {
  const m = texto.match(/\d+/);
  return m ? Number(m[0]) : null;
}

function fechaISOLocal(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function hoyISO(): string {
  return fechaISOLocal(new Date());
}

function sumarDiasISO(fechaISO: string, dias: number): string {
  const d = new Date(`${fechaISO}T00:00:00`);
  d.setDate(d.getDate() + dias);
  return fechaISOLocal(d);
}

function precioSugerido(p: ProductoBuscado, margenDefaultPct: number): string {
  const conMargen = calcularPvp(p.costoUnitario, p.margenPct, margenDefaultPct);
  if (conMargen === null) return "";
  return String(Math.round(conMargen * 100) / 100);
}

function BuscadorProductos({
  id,
  label,
  margenDefaultPct,
  onSeleccionar,
}: {
  id: string;
  label: string;
  margenDefaultPct: number;
  onSeleccionar: (p: ProductoBuscado) => void;
}) {
  const [termino, setTermino] = useState("");
  const [resultados, setResultados] = useState<ProductoBuscado[]>([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [buscando, setBuscando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const resultadosId = `buscador-productos-resultados-${id}`;
  const busquedaIdRef = useRef(0);

  useEffect(() => {
    const q = termino.trim();
    /* eslint-disable react-hooks/set-state-in-effect -- limpia/activa el estado de búsqueda
       en cuanto cambia el término, antes de que dispare el timeout del debounce */
    if (q.length < 2) {
      busquedaIdRef.current += 1;
      setResultados([]);
      setTotalResultados(0);
      setBuscando(false);
      return;
    }
    setBuscando(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    const idActual = ++busquedaIdRef.current;
    const timeout = setTimeout(() => {
      buscarProductos(q)
        .then(({ resultados: r, total }) => {
          if (busquedaIdRef.current !== idActual) return;
          setResultados(r);
          setTotalResultados(total);
          setAbierto(true);
        })
        .finally(() => {
          if (busquedaIdRef.current === idActual) setBuscando(false);
        });
    }, 250);
    return () => clearTimeout(timeout);
  }, [termino]);

  useEffect(() => {
    function onClickFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener("mousedown", onClickFuera);
    return () => document.removeEventListener("mousedown", onClickFuera);
  }, []);

  return (
    <div ref={contenedorRef} style={{ position: "relative" }}>
      <input
        type="text"
        placeholder="Buscar producto del inventario por nombre o SKU..."
        aria-label={label}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={abierto && termino.trim().length >= 2}
        aria-controls={resultadosId}
        value={termino}
        onChange={(e) => setTermino(e.target.value)}
        onFocus={() => resultados.length > 0 && setAbierto(true)}
        style={{ fontSize: ".82rem" }}
      />
      {abierto && termino.trim().length >= 2 && (
        <div
          id={resultadosId}
          className="admin-card"
          role="listbox"
          aria-label="Resultados de búsqueda de productos"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 20,
            maxHeight: 320,
            overflowY: "auto",
            padding: 4,
          }}
        >
          {buscando ? (
            <p style={{ color: "var(--muted)", fontSize: ".78rem", padding: "6px 8px" }}>Buscando...</p>
          ) : resultados.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: ".78rem", padding: "6px 8px" }}>Sin resultados para &quot;{termino}&quot;.</p>
          ) : (
            <>
            {totalResultados > resultados.length && (
              <p style={{ color: "var(--warn)", fontSize: ".74rem", padding: "4px 8px", margin: 0 }}>
                Mostrando {resultados.length} de {totalResultados}. Agrega más palabras (marca, modelo o SKU) para afinar.
              </p>
            )}
            {resultados.map((r) => (
              <button
                key={r.id}
                type="button"
                role="option"
                aria-selected={false}
                title={r.sku ? `${r.nombre} (${r.sku})` : r.nombre}
                onClick={() => {
                  onSeleccionar(r);
                  setTermino("");
                  setResultados([]);
                  setAbierto(false);
                }}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  textAlign: "left",
                  padding: "5px 8px",
                  borderRadius: 6,
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                {r.imagenUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- thumbnail pequeño dentro de una lista de resultados, next/image no aporta aquí
                  <img
                    src={r.imagenUrl}
                    alt=""
                    style={{ width: 24, height: 24, borderRadius: 5, objectFit: "cover", border: "1px solid var(--border)", flexShrink: 0 }}
                  />
                )}
                <span style={{ fontSize: ".78rem", lineHeight: 1.3, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {r.nombre}
                  {r.sku && (
                    <span className="mono" style={{ color: "var(--muted)", marginLeft: 6, fontSize: ".68rem" }}>
                      {r.sku}
                    </span>
                  )}
                </span>
                <span style={{ fontSize: ".74rem", color: "var(--muted)", whiteSpace: "nowrap", flexShrink: 0 }}>
                  {r.costoUnitario === null ? "—" : fmt(Number(precioSugerido(r, margenDefaultPct)))}
                </span>
              </button>
            ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

const TIPO_ACTIVIDAD_LABEL: Record<string, string> = { sitio: "Sitio", taller: "Taller", hito: "Hito" };

function BuscadorActividades({ onSeleccionar }: { onSeleccionar: (a: ActividadCatalogoBuscada) => void }) {
  const [termino, setTermino] = useState("");
  const [categoria, setCategoria] = useState("");
  const [resultados, setResultados] = useState<ActividadCatalogoBuscada[]>([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [buscando, setBuscando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const busquedaIdRef = useRef(0);

  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- activa el estado de búsqueda
       en cuanto cambia el término, antes de que dispare el timeout del debounce */
    setBuscando(true);
    const idActual = ++busquedaIdRef.current;
    const timeout = setTimeout(() => {
      buscarActividades(termino.trim(), categoria || undefined)
        .then(({ resultados: r, total }) => {
          if (busquedaIdRef.current !== idActual) return;
          setResultados(r);
          setTotalResultados(total);
        })
        .finally(() => {
          if (busquedaIdRef.current === idActual) setBuscando(false);
        });
    }, 250);
    return () => clearTimeout(timeout);
  }, [termino, categoria]);

  useEffect(() => {
    function onClickFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener("mousedown", onClickFuera);
    return () => document.removeEventListener("mousedown", onClickFuera);
  }, []);

  return (
    <div ref={contenedorRef} style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          type="text"
          placeholder="Buscar actividad del catálogo (o deja vacío para ver todas)..."
          aria-label="Buscar actividad del catálogo para agregar al cronograma"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={abierto}
          aria-controls="buscador-actividades-resultados"
          value={termino}
          onChange={(e) => setTermino(e.target.value)}
          onFocus={() => setAbierto(true)}
          style={{ fontSize: ".82rem", flex: 1 }}
        />
        <select
          aria-label="Filtrar actividades por solución"
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          style={{ fontSize: ".82rem", flex: "0 0 200px" }}
        >
          <option value="">Todas las soluciones</option>
          {CATEGORIA_OPCIONES.map((c) => (
            <option key={c.codigo} value={c.codigo}>
              {c.etiqueta}
            </option>
          ))}
        </select>
      </div>
      {abierto && (
        <div
          id="buscador-actividades-resultados"
          className="admin-card"
          role="listbox"
          aria-label="Resultados de búsqueda de actividades"
          style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 20, maxHeight: 320, overflowY: "auto", padding: 4 }}
        >
          {buscando ? (
            <p style={{ color: "var(--muted)", fontSize: ".78rem", padding: "6px 8px" }}>Buscando...</p>
          ) : resultados.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: ".78rem", padding: "6px 8px" }}>
              {termino.trim() ? <>Sin resultados para &quot;{termino}&quot;.</> : "El catálogo de actividades está vacío."}
            </p>
          ) : (
            <>
              {totalResultados > resultados.length && (
                <p style={{ color: "var(--warn)", fontSize: ".74rem", padding: "4px 8px", margin: 0 }}>
                  Mostrando {resultados.length} de {totalResultados}. Escribe para afinar.
                </p>
              )}
              {resultados.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  title={a.nombre}
                  onClick={() => {
                    onSeleccionar(a);
                    setTermino("");
                    setAbierto(false);
                  }}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                    textAlign: "left",
                    padding: "5px 8px",
                    borderRadius: 6,
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <span style={{ fontSize: ".78rem", lineHeight: 1.3, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {a.nombre}
                    <span style={{ color: "var(--muted)", marginLeft: 6, fontSize: ".68rem" }}>{a.seccion}</span>
                  </span>
                  <span style={{ fontSize: ".74rem", color: "var(--muted)", whiteSpace: "nowrap", flexShrink: 0 }}>
                    {a.duracionDiasDefecto} d · {TIPO_ACTIVIDAD_LABEL[a.tipo] ?? a.tipo}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function InsertarFrase({ frases, textareaRef }: { frases: FraseBuscada[]; textareaRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const [seleccion, setSeleccion] = useState("");

  if (frases.length === 0) return null;

  function insertar() {
    const frase = frases.find((f) => f.id === seleccion);
    const textarea = textareaRef.current;
    if (!frase || !textarea) return;
    textarea.value = textarea.value.trim() ? `${textarea.value.trim()}\n${frase.texto}` : frase.texto;
    setSeleccion("");
  }

  return (
    <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
      <select
        aria-label="Insertar una frase frecuente"
        value={seleccion}
        onChange={(e) => setSeleccion(e.target.value)}
        style={{ fontSize: ".8rem", flex: 1 }}
      >
        <option value="">Insertar frase frecuente...</option>
        {frases.map((f) => (
          <option key={f.id} value={f.id}>
            {f.texto.length > 90 ? `${f.texto.slice(0, 90)}…` : f.texto}
          </option>
        ))}
      </select>
      <button type="button" className="btn btn-ghost btn-sm" disabled={!seleccion} onClick={insertar}>
        Agregar
      </button>
    </div>
  );
}

function ClienteSelector({
  clientes,
  valorInicial,
}: {
  clientes: { id: string; razonSocial: string }[];
  valorInicial: string;
}) {
  const inicial = clientes.find((c) => c.id === valorInicial) ?? null;
  const [clienteId, setClienteId] = useState(valorInicial);
  const [termino, setTermino] = useState(inicial?.razonSocial ?? "");
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener("mousedown", onClickFuera);
    return () => document.removeEventListener("mousedown", onClickFuera);
  }, []);

  const resultados =
    termino.trim().length === 0
      ? clientes
      : clientes.filter((c) => c.razonSocial.toLowerCase().includes(termino.trim().toLowerCase()));

  return (
    <div ref={contenedorRef} style={{ position: "relative" }}>
      <input type="hidden" name="clienteId" value={clienteId} />
      <input
        id="clienteId"
        type="text"
        placeholder="Busca un cliente por razón social..."
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls="cliente-selector-resultados"
        value={termino}
        onChange={(e) => {
          setTermino(e.target.value);
          setClienteId("");
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
      />
      {abierto && (
        <div
          id="cliente-selector-resultados"
          className="admin-card"
          role="listbox"
          aria-label="Resultados de búsqueda de clientes"
          style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 20, maxHeight: 280, overflowY: "auto", padding: 6 }}
        >
          {resultados.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: ".82rem", padding: 8 }}>Sin resultados para &quot;{termino}&quot;.</p>
          ) : (
            resultados.map((c) => (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={c.id === clienteId}
                onClick={() => {
                  setClienteId(c.id);
                  setTermino(c.razonSocial);
                  setAbierto(false);
                }}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  fontSize: ".86rem",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                {c.razonSocial}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function CotizacionForm({
  action,
  clientes,
  clientePreseleccionado,
  solicitudIdPreseleccionado,
  esNuevaVersion,
  inicial,
  margenDefaultPct,
  frasesNota = [],
  frasesFormaPago = [],
}: {
  action: (prevState: CotizacionFormState, formData: FormData) => Promise<CotizacionFormState>;
  clientes: { id: string; razonSocial: string }[];
  clientePreseleccionado?: string;
  solicitudIdPreseleccionado?: string;
  esNuevaVersion?: boolean;
  inicial?: CotizacionInicial;
  margenDefaultPct: number;
  frasesNota?: FraseBuscada[];
  frasesFormaPago?: FraseBuscada[];
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const solicitudId = inicial?.solicitudId ?? solicitudIdPreseleccionado ?? "";
  const notasTerminosRef = useRef<HTMLTextAreaElement>(null);
  const formaPagoRef = useRef<HTMLTextAreaElement>(null);
  const [lineas, setLineas] = useState<Linea[]>(
    inicial?.lineas && inicial.lineas.length > 0
      ? inicial.lineas
      : [{ categoria: "", descripcion: "", cantidad: "1", unidad: "u", precioUnitario: "", imagenUrl: null }]
  );
  const [ivaPct, setIvaPct] = useState(inicial?.ivaPct ?? 15);
  const [descuentoPct, setDescuentoPct] = useState(inicial?.descuentoPct ?? 0);
  const [cronograma, setCronograma] = useState<ActividadCronograma[]>(inicial?.cronograma ?? []);
  const [validezOferta, setValidezOferta] = useState(inicial?.validezOferta || VALIDEZ_OFERTA_DEFECTO);
  const [validezPersonalizada, setValidezPersonalizada] = useState(
    !!inicial?.validezOferta && !VALIDEZ_OFERTA_OPCIONES.includes(inicial.validezOferta)
  );
  const [fecha, setFecha] = useState(inicial?.fecha ? inicial.fecha.slice(0, 10) : hoyISO());
  const [validaHasta, setValidaHasta] = useState(() => {
    if (inicial?.validaHasta) return inicial.validaHasta.slice(0, 10);
    const dias = extraerDias(inicial?.validezOferta || VALIDEZ_OFERTA_DEFECTO);
    const base = inicial?.fecha ? inicial.fecha.slice(0, 10) : hoyISO();
    return dias !== null ? sumarDiasISO(base, dias) : "";
  });
  // Una vez que el usuario toca "Válida hasta" a mano, dejamos de recalcularla automáticamente
  // al cambiar la fecha o la validez de la oferta, para no pisar su ajuste.
  const [validaHastaManual, setValidaHastaManual] = useState(!!inicial?.validaHasta);

  function recalcularValidaHasta(fechaISO: string, textoValidez: string) {
    const dias = extraerDias(textoValidez);
    if (dias !== null) setValidaHasta(sumarDiasISO(fechaISO, dias));
  }

  function updateLinea(i: number, field: keyof Linea, value: string) {
    setLineas((prev) => prev.map((l, idx) => (idx === i ? { ...l, [field]: value } : l)));
  }
  function agregarProducto(p: ProductoBuscado) {
    const nueva: Linea = {
      categoria: p.categoria,
      descripcion: p.nombre,
      cantidad: "1",
      unidad: p.unidad,
      precioUnitario: precioSugerido(p, margenDefaultPct),
      imagenUrl: mostrarFotoEnCotizacion(p.categoria) ? p.imagenUrl : null,
    };
    setLineas((prev) => {
      // Si solo hay una línea en blanco (el estado inicial del formulario), se reemplaza en vez
      // de dejarla huérfana junto a la nueva.
      const soloUnaEnBlanco = prev.length === 1 && !prev[0].categoria && !prev[0].descripcion && !prev[0].precioUnitario;
      return soloUnaEnBlanco ? [nueva] : [...prev, nueva];
    });
  }
  function addLinea() {
    setLineas((prev) => [...prev, { categoria: "", descripcion: "", cantidad: "1", unidad: "u", precioUnitario: "", imagenUrl: null }]);
  }
  function removeLinea(i: number) {
    setLineas((prev) => prev.filter((_, idx) => idx !== i));
  }
  function moverLinea(i: number, direccion: -1 | 1) {
    setLineas((prev) => {
      const destino = i + direccion;
      if (destino < 0 || destino >= prev.length) return prev;
      const copia = [...prev];
      [copia[i], copia[destino]] = [copia[destino], copia[i]];
      return copia;
    });
  }

  function updateActividad(i: number, field: keyof ActividadCronograma, value: string | number) {
    setCronograma((prev) => prev.map((a, idx) => (idx === i ? { ...a, [field]: value } : a)));
  }
  function addActividad() {
    setCronograma((prev) => [...prev, { seccion: "", actividad: "", diaInicio: 1, duracionDias: 1, tipo: "sitio" }]);
  }
  function agregarActividadCatalogo(a: ActividadCatalogoBuscada) {
    setCronograma((prev) => {
      const diaInicio = prev.length === 0 ? 1 : Math.max(...prev.map((p) => p.diaInicio + p.duracionDias));
      const tipo: TipoActividadCronograma = a.tipo === "taller" || a.tipo === "hito" ? a.tipo : "sitio";
      return [...prev, { seccion: a.seccion, actividad: a.nombre, diaInicio, duracionDias: a.duracionDiasDefecto, tipo }];
    });
  }
  function removeActividad(i: number) {
    setCronograma((prev) => prev.filter((_, idx) => idx !== i));
  }

  const { subtotal, descuento, iva, total } = totales(lineas, ivaPct, descuentoPct);

  return (
    <form action={formAction} className="admin-card">
      <input
        type="hidden"
        name="lineasJson"
        value={JSON.stringify(lineas.map((l) => ({ ...l, cantidad: Number(l.cantidad), precioUnitario: Number(l.precioUnitario) })))}
      />
      <input type="hidden" name="cronogramaJson" value={JSON.stringify(cronograma)} />
      {solicitudId && <input type="hidden" name="solicitudId" value={solicitudId} />}

      {esNuevaVersion && (
        <p className="form-note" role="status" style={{ marginBottom: 14, color: "var(--accent)" }}>
          Esta cotización ya fue enviada. Al guardar se crea una <strong>nueva versión</strong> — la actual queda
          congelada tal cual se envió.
        </p>
      )}

      <div className="row2">
        <div className="field">
          <label htmlFor="clienteId">Cliente</label>
          <ClienteSelector clientes={clientes} valorInicial={inicial?.clienteId ?? clientePreseleccionado ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="estado">Estado</label>
          <select id="estado" name="estado" defaultValue={inicial?.estado ?? "BORRADOR"}>
            <option value="BORRADOR">Borrador</option>
            <option value="ENVIADA">Enviada</option>
            <option value="ACEPTADA">Aceptada</option>
            <option value="RECHAZADA">Rechazada</option>
            <option value="VENCIDA">Vencida</option>
          </select>
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="fecha">Fecha</label>
          <input
            id="fecha"
            name="fecha"
            type="date"
            value={fecha}
            onChange={(e) => {
              setFecha(e.target.value);
              if (!validaHastaManual) recalcularValidaHasta(e.target.value, validezOferta);
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="validaHasta">Válida hasta</label>
          <input
            id="validaHasta"
            name="validaHasta"
            type="date"
            value={validaHasta}
            onChange={(e) => {
              setValidaHasta(e.target.value);
              setValidaHastaManual(true);
            }}
          />
          {validaHastaManual && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ marginTop: 4, alignSelf: "flex-start" }}
              onClick={() => {
                setValidaHastaManual(false);
                recalcularValidaHasta(fecha, validezOferta);
              }}
            >
              Recalcular desde la validez de la oferta
            </button>
          )}
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="proyecto">Proyecto</label>
          <input id="proyecto" name="proyecto" type="text" defaultValue={inicial?.proyecto ?? ""} placeholder="Ej: Cerco eléctrico 200 m · 5 hilos · 2 esquinas" />
        </div>
        <div className="field">
          <label htmlFor="ubicacion">Ubicación</label>
          <input id="ubicacion" name="ubicacion" type="text" defaultValue={inicial?.ubicacion ?? ""} placeholder="Ciudad / sector" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="resumenEjecutivo">Resumen ejecutivo (texto que aparece en el PDF, sección 1)</label>
        <textarea id="resumenEjecutivo" name="resumenEjecutivo" defaultValue={inicial?.resumenEjecutivo ?? ""} rows={3} />
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="tiempoEjecucion">Tiempo de ejecución</label>
          <input id="tiempoEjecucion" name="tiempoEjecucion" type="text" defaultValue={inicial?.tiempoEjecucion ?? ""} placeholder="Ej: 6 días laborables desde el anticipo" />
        </div>
        <div className="field">
          <label htmlFor="validezOferta">Validez de la oferta</label>
          <select
            id="validezOferta"
            value={validezPersonalizada ? "personalizado" : validezOferta}
            onChange={(e) => {
              if (e.target.value === "personalizado") {
                setValidezPersonalizada(true);
              } else {
                setValidezPersonalizada(false);
                setValidezOferta(e.target.value);
                if (!validaHastaManual) recalcularValidaHasta(fecha, e.target.value);
              }
            }}
          >
            {VALIDEZ_OFERTA_OPCIONES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
            <option value="personalizado">Personalizado...</option>
          </select>
          {validezPersonalizada && (
            <input
              type="text"
              value={validezOferta}
              onChange={(e) => {
                setValidezOferta(e.target.value);
                if (!validaHastaManual) recalcularValidaHasta(fecha, e.target.value);
              }}
              placeholder="Ej: 20 días calendario"
              style={{ marginTop: 6 }}
            />
          )}
          <input type="hidden" name="validezOferta" value={validezOferta} />
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="ivaPct">IVA (%)</label>
          <input
            id="ivaPct"
            name="ivaPct"
            type="number"
            step="0.1"
            value={ivaPct}
            onChange={(e) => setIvaPct(Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="margenAplicadoPct">Margen aplicado (%, interno)</label>
          <input id="margenAplicadoPct" name="margenAplicadoPct" type="number" step="0.1" defaultValue={inicial?.margenAplicadoPct ?? ""} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="descuentoPct">Descuento (%, sobre el subtotal)</label>
        <input
          id="descuentoPct"
          name="descuentoPct"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={descuentoPct}
          onChange={(e) => setDescuentoPct(Number(e.target.value))}
        />
      </div>

      <div className="field" style={{ marginTop: 6 }}>
        <label>Líneas de detalle</label>
        <p style={{ color: "var(--muted)", fontSize: ".8rem", marginTop: -4, marginBottom: 8 }}>
          Busca un producto del inventario y selecciónalo para agregarlo como línea nueva (los campos quedan
          editables después), o usa &quot;Agregar línea&quot; para escribir una línea en blanco. La categoría agrupa
          líneas consecutivas bajo un mismo encabezado en el PDF (ej. &quot;EQUIPOS DE ENERGIZACIÓN&quot;). Déjala
          vacía si no necesitas agrupar.
        </p>
        <div style={{ marginBottom: 10 }}>
          <BuscadorProductos
            id="nueva-linea"
            label="Buscar producto del inventario para agregar una línea nueva"
            margenDefaultPct={margenDefaultPct}
            onSeleccionar={agregarProducto}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {/* Encabezado solo visual (se oculta en movil) — cada input de abajo ya lleva su propio
              aria-label, así que si se agrega/quita una columna hay que revisar ambos lugares. */}
          {lineas.length > 0 && (
            <div className="linea-header-grid" style={{ fontSize: ".74rem", color: "var(--muted)", padding: "0 2px" }} aria-hidden="true">
              <span>Categoría</span>
              <span>Descripción</span>
              <span>Cant.</span>
              <span>Unidad</span>
              <span>Precio unit.</span>
              <span />
              <span />
            </div>
          )}
          {lineas.map((l, i) => (
            <div
              key={i}
              style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}
            >
              <div className="linea-row-grid">
                <input
                  type="text"
                  placeholder="Categoría"
                  aria-label={`Categoría (línea ${i + 1})`}
                  value={l.categoria}
                  onChange={(e) => updateLinea(i, "categoria", e.target.value)}
                  style={lineaInputStyle}
                />
                <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  {l.imagenUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- thumbnail pequeño dentro de una fila dinámica, next/image no aporta aquí
                    <img
                      src={l.imagenUrl}
                      alt=""
                      style={{ width: 28, height: 28, borderRadius: 6, objectFit: "cover", border: "1px solid var(--border)", flexShrink: 0 }}
                    />
                  )}
                  <input
                    type="text"
                    placeholder="Descripción"
                    aria-label={`Descripción (línea ${i + 1})`}
                    value={l.descripcion}
                    onChange={(e) => updateLinea(i, "descripcion", e.target.value)}
                    style={{ ...lineaInputStyle, flex: 1, minWidth: 0 }}
                  />
                </div>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Cant."
                  aria-label={`Cantidad (línea ${i + 1})`}
                  value={l.cantidad}
                  onChange={(e) => updateLinea(i, "cantidad", e.target.value)}
                  style={lineaInputStyle}
                />
                <input
                  type="text"
                  placeholder="Unid."
                  aria-label={`Unidad (línea ${i + 1})`}
                  value={l.unidad}
                  onChange={(e) => updateLinea(i, "unidad", e.target.value)}
                  style={lineaInputStyle}
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="Precio unit."
                  aria-label={`Precio unitario (línea ${i + 1})`}
                  value={l.precioUnitario}
                  onChange={(e) => updateLinea(i, "precioUnitario", e.target.value)}
                  style={lineaInputStyle}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    aria-label={`Mover línea ${i + 1} hacia arriba`}
                    onClick={() => moverLinea(i, -1)}
                    disabled={i === 0}
                  >
                    <ArrowUpIcon />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    aria-label={`Mover línea ${i + 1} hacia abajo`}
                    onClick={() => moverLinea(i, 1)}
                    disabled={i === lineas.length - 1}
                  >
                    <ArrowDownIcon />
                  </button>
                </div>
                <button type="button" className="btn btn-ghost btn-xs" onClick={() => removeLinea(i)} disabled={lineas.length === 1}>
                  Quitar
                </button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 10 }} onClick={addLinea}>
          Agregar línea
        </button>
      </div>

      <div className="admin-card" style={{ background: "var(--surface-2)", marginTop: 14, padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".88rem", marginBottom: 4 }}>
          <span>Subtotal</span>
          <span className="mono">{fmt(subtotal)}</span>
        </div>
        {descuentoPct > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".88rem", marginBottom: 4, color: "var(--muted)" }}>
            <span>Descuento ({descuentoPct}%)</span>
            <span className="mono">-{fmt(descuento)}</span>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".88rem", marginBottom: 4 }}>
          <span>IVA ({ivaPct}%)</span>
          <span className="mono">{fmt(iva)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
          <span>Total</span>
          <span className="mono">{fmt(total)}</span>
        </div>
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="criterioCalculo">Criterio de cálculo (nota técnica al pie de la tabla en el PDF)</label>
        <textarea id="criterioCalculo" name="criterioCalculo" defaultValue={inicial?.criterioCalculo ?? ""} rows={2} />
      </div>

      <div className="field" style={{ marginTop: 18 }}>
        <label>Cronograma de trabajo (sección 3 del PDF)</label>
        <p style={{ color: "var(--muted)", fontSize: ".8rem", marginTop: -4, marginBottom: 8 }}>
          Día 1 = primer día laborable. Las actividades con la misma sección consecutivas se agrupan bajo un mismo
          encabezado (ej. PREPARACIÓN, OBRA, ENTREGA). Si no agregas ninguna actividad, el PDF omite esta sección.
        </p>
        <div style={{ marginBottom: 10 }}>
          <BuscadorActividades onSeleccionar={agregarActividadCatalogo} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {/* Igual que en líneas: encabezado solo visual, se oculta en movil. Cada input lleva
              su propio aria-label — revisar ambos lugares si se agrega/quita una columna. */}
          {cronograma.length > 0 && (
            <div className="cronograma-header-grid" style={{ fontSize: ".74rem", color: "var(--muted)", padding: "0 2px" }} aria-hidden="true">
              <span>Sección</span>
              <span>Actividad</span>
              <span>Día inicio</span>
              <span>Duración</span>
              <span>Tipo</span>
              <span />
            </div>
          )}
          {cronograma.map((a, i) => (
            <div key={i} className="cronograma-row-grid">
              <input
                type="text"
                placeholder="Sección"
                aria-label={`Sección (actividad ${i + 1})`}
                value={a.seccion}
                onChange={(e) => updateActividad(i, "seccion", e.target.value)}
                style={lineaInputStyle}
              />
              <input
                type="text"
                placeholder="Actividad"
                aria-label={`Actividad (fila ${i + 1})`}
                value={a.actividad}
                onChange={(e) => updateActividad(i, "actividad", e.target.value)}
                style={lineaInputStyle}
              />
              <input
                type="number"
                min={1}
                placeholder="Día inicio"
                aria-label={`Día de inicio (actividad ${i + 1})`}
                value={a.diaInicio}
                onChange={(e) => updateActividad(i, "diaInicio", Number(e.target.value))}
                style={lineaInputStyle}
              />
              <input
                type="number"
                min={1}
                placeholder="Duración"
                aria-label={`Duración en días (actividad ${i + 1})`}
                value={a.duracionDias}
                onChange={(e) => updateActividad(i, "duracionDias", Number(e.target.value))}
                style={lineaInputStyle}
              />
              <select
                value={a.tipo}
                aria-label={`Tipo de actividad (fila ${i + 1})`}
                onChange={(e) => updateActividad(i, "tipo", e.target.value)}
                style={lineaInputStyle}
              >
                {TIPOS_ACTIVIDAD.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => removeActividad(i)}>
                Quitar
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 10 }} onClick={addActividad}>
          Agregar actividad
        </button>
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="formaPagoTexto">Forma de pago (opcional, reemplaza la plantilla fija solo en esta cotización)</label>
        <textarea id="formaPagoTexto" name="formaPagoTexto" defaultValue={inicial?.formaPagoTexto ?? ""} rows={2} ref={formaPagoRef} />
        <InsertarFrase frases={frasesFormaPago} textareaRef={formaPagoRef} />
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="notasTerminos">Notas adicionales a los términos (opcional, se suman a la plantilla fija)</label>
        <textarea id="notasTerminos" name="notasTerminos" defaultValue={inicial?.notasTerminos ?? ""} rows={2} ref={notasTerminosRef} />
        <InsertarFrase frases={frasesNota} textareaRef={notasTerminosRef} />
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="notas">Notas internas (no salen en el PDF)</label>
        <textarea id="notas" name="notas" defaultValue={inicial?.notas ?? ""} rows={2} />
      </div>

      {state.error && <p className="form-note error" role="status">{state.error}</p>}

      <button className="btn btn-primary" type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : esNuevaVersion ? "Guardar como nueva versión" : "Guardar cotización"}
      </button>
    </form>
  );
}
