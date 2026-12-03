// Las fechas elegidas en formularios (<input type="date">) se guardan como medianoche UTC
// del día elegido; mostrarlas con la zona horaria por defecto del proceso Node (que en
// producción suele ser UTC, pero en una máquina local puede ser cualquier otra) les resta
// un día en cualquier timezone detrás de UTC. Formateamos esos campos fijando timeZone: "UTC"
// para recuperar siempre el día calendario que se eligió, sin importar dónde corra el servidor.
export function formatFecha(d: Date): string {
  return d.toLocaleDateString("es-EC", { timeZone: "UTC" });
}

// createdAt y otros timestamps reales sí representan un instante preciso, así que se
// muestran en la zona horaria del negocio (Guayaquil) en vez de en la del servidor.
const TIMEZONE_NEGOCIO = "America/Guayaquil";

export function formatFechaHora(d: Date): string {
  return d.toLocaleDateString("es-EC", { timeZone: TIMEZONE_NEGOCIO });
}

export function formatFechaHoraCompleta(d: Date): string {
  return d.toLocaleString("es-EC", { timeZone: TIMEZONE_NEGOCIO });
}
