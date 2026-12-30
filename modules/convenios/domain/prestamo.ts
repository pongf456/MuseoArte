// Convenios de préstamo (`loan_agreements`), ítems (`loan_items`) y sus reglas.
export const ESTADOS_CONVENIO = [
  "requested",
  "approved",
  "rejected",
  "formalized",
  "closed",
] as const

export type EstadoConvenio = (typeof ESTADOS_CONVENIO)[number]

export const ESTADO_CONVENIO_SOLICITADO: EstadoConvenio = "requested"
export const ESTADO_CONVENIO_APROBADO = "approved" satisfies EstadoConvenio
export const ESTADO_CONVENIO_RECHAZADO = "rejected" satisfies EstadoConvenio
export const ESTADO_CONVENIO_FORMALIZADO: EstadoConvenio = "formalized"
export const ESTADO_CONVENIO_CERRADO = "closed" satisfies EstadoConvenio

export const RESPUESTAS_SOLICITUD_PRESTAMO = ["approved", "rejected"] as const

export type RespuestaSolicitudPrestamo =
  (typeof RESPUESTAS_SOLICITUD_PRESTAMO)[number]

export const ESTADOS_ITEM_PRESTAMO = [
  "requested",
  "in_transit",
  "received",
  "verified",
  "returned",
  "rejected",
] as const

export type EstadoItemPrestamo = (typeof ESTADOS_ITEM_PRESTAMO)[number]

export const ESTADO_ITEM_PRESTAMO_SOLICITADO: EstadoItemPrestamo = "requested"
export const ESTADO_ITEM_PRESTAMO_EN_TRANSITO: EstadoItemPrestamo = "in_transit"
export const ESTADO_ITEM_PRESTAMO_RECIBIDO = "received" satisfies EstadoItemPrestamo
export const ESTADO_ITEM_PRESTAMO_VERIFICADO = "verified" satisfies EstadoItemPrestamo
export const ESTADO_ITEM_PRESTAMO_DEVUELTO = "returned" satisfies EstadoItemPrestamo
export const ESTADO_ITEM_PRESTAMO_RECHAZADO: EstadoItemPrestamo = "rejected"

export const ACCIONES_ITEM_PRESTAMO = [
  "recepcion",
  "verificacion",
  "devolucion",
] as const

export type AccionItemPrestamo = (typeof ACCIONES_ITEM_PRESTAMO)[number]

export const ETIQUETAS_ESTADO_CONVENIO: Record<EstadoConvenio, string> = {
  requested: "Solicitado",
  approved: "Aprobado",
  rejected: "Rechazado",
  formalized: "Formalizado",
  closed: "Cerrado",
}

export const ETIQUETAS_ESTADO_ITEM_PRESTAMO: Record<
  EstadoItemPrestamo,
  string
> = {
  requested: "Solicitado",
  in_transit: "En tránsito",
  received: "Recibido",
  verified: "Verificado",
  returned: "Devuelto",
  rejected: "Rechazado",
}

export const MENSAJE_ITEM_PRESTAMO_INVALIDO =
  "Selecciona un ítem de préstamo válido."
export const MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO =
  "El ítem de préstamo ya no está disponible."
export const MENSAJE_CONVENIO_NO_FORMALIZADO =
  "El convenio de préstamo no está formalizado."
export const MENSAJE_CONVENIO_NO_FORMALIZADO_ITEM =
  "Solo se pueden recepcionar o verificar ítems de un convenio en estado «Formalizado»."
export const MENSAJE_ITEM_NO_SOLICITADO =
  "El ítem de préstamo ya no está en estado solicitado."
export const MENSAJE_ITEM_NO_RECEPCIONABLE =
  "Solo se puede registrar la recepción de un ítem en estado «Solicitado» o «En tránsito»."
export const MENSAJE_ITEM_NO_VERIFICABLE =
  "Solo se puede verificar un ítem en estado «Recibido»."
export const MENSAJE_CONVENIO_NO_FORMALIZADO_DEVOLUCION =
  "Solo se puede registrar la devolución de ítems de un convenio en estado «Formalizado»."
export const MENSAJE_ITEM_NO_DEVOLUBLE =
  "Solo se puede registrar la devolución de un ítem en estado «Recibido» o «Verificado»."
export const MENSAJE_ITEM_SIN_RECEPCION =
  "El ítem de préstamo no tiene fecha de recepción registrada."
export const MENSAJE_DEVOLUCION_FECHA_INVALIDA =
  "La fecha de devolución no puede ser anterior a la fecha de recepción."
export const MENSAJE_ACCION_ITEM_PRESTAMO_INVALIDA =
  "Selecciona una acción válida para el ítem de préstamo."
export const MENSAJE_CONVENIO_NO_ENCONTRADO =
  "El convenio de préstamo ya no está disponible."
export const MENSAJE_CONVENIO_INVALIDO =
  "Selecciona un convenio de préstamo válido."
export const MENSAJE_RESPUESTA_PRESTAMO_INVALIDA =
  "Selecciona una respuesta válida para la solicitud de préstamo."
export const MENSAJE_CONVENIO_NO_SOLICITADO =
  "Solo se puede registrar la respuesta de una solicitud en estado «Solicitado»."
export const MENSAJE_CONVENIO_NO_APROBADO =
  "Solo se puede formalizar un convenio en estado «Aprobado»."
export const MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA =
  "Ingresa la fecha de firma del convenio."
export const MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA =
  "Ingresa una fecha de firma válida con formato AAAA-MM-DD."
export const MENSAJE_CONVENIO_NO_FORMALIZADO_CIERRE =
  "Solo se puede cerrar un convenio en estado «Formalizado»."
export const MENSAJE_CONVENIO_ITEMS_PENDIENTES_CIERRE =
  "No se puede cerrar el convenio porque hay obras sin devolver."

export const MENSAJE_MUSEO_PRESTAMO_REQUERIDO =
  "Selecciona el museo externo."
export const MENSAJE_EXPOSICION_PRESTAMO_REQUERIDA =
  "Selecciona la exposición temporal."
export const MENSAJE_FECHA_INICIO_PRESTAMO_REQUERIDA =
  "Ingresa la fecha de inicio del préstamo."
export const MENSAJE_FECHA_FIN_PRESTAMO_REQUERIDA =
  "Ingresa la fecha de fin del préstamo."
export const MENSAJE_FECHA_PRESTAMO_INVALIDA =
  "Ingresa una fecha válida con formato AAAA-MM-DD."
export const MENSAJE_RANGO_FECHAS_PRESTAMO =
  "La fecha de fin debe ser posterior a la fecha de inicio."
export const MENSAJE_PRESTAMO_SIN_OBRAS =
  "Selecciona al menos una obra para solicitar el préstamo."
export const MENSAJE_PRESTAMO_OBRAS_INVALIDAS =
  "Selecciona obras válidas para solicitar el préstamo."
export const MENSAJE_PRESTAMO_OBRAS_DUPLICADAS =
  "No puedes solicitar la misma obra más de una vez."
export const MENSAJE_CONVENIO_YA_EXISTE =
  "Ya existe un convenio de préstamo para esta exposición y museo externo."
export const MENSAJE_MUSEO_PRESTAMO_NO_EXISTE =
  "El museo externo seleccionado ya no está disponible."
export const MENSAJE_EXPOSICION_PRESTAMO_NO_EXISTE =
  "La exposición seleccionada ya no está disponible."
export const MENSAJE_EXPOSICION_PRESTAMO_NO_TEMPORAL =
  "Los convenios de préstamo solo pueden asociarse a exposiciones temporales."
export const MENSAJE_PRESTAMO_OBRAS_NO_EXISTEN =
  "Una o más obras seleccionadas ya no están disponibles en el inventario."
export const MENSAJE_PRESTAMO_OBRAS_NO_ELEGIBLES =
  "Solo puedes solicitar obras prestadas del museo externo seleccionado."
export const MENSAJE_REFERENCIA_PRESTAMO_NO_DISPONIBLE =
  "Algunos datos de la solicitud ya no están disponibles. Revisa la selección e inténtalo de nuevo."

export interface ObraSolicitudPrestamo {
  id: number
  name: string
  isOwned: boolean
  ownerMuseumId: number | null
}

export interface DatosSolicitudPrestamo {
  externalMuseumId: number
  exhibitionId: number
  startDate: string
  endDate: string
  artworkIds: number[]
}

export interface ConvenioPrestamo {
  id: number
  externalMuseumId: number
  exhibitionId: number
  status: EstadoConvenio
  startDate: string
  endDate: string
  signedAt: string | null
}

export interface ReferenciaMuseoConvenio {
  id: number
  name: string
}

export interface ReferenciaExposicionConvenio {
  id: number
  title: string
  type: string
}

export interface ConvenioListado {
  id: number
  status: EstadoConvenio
  startDate: string
  endDate: string
  externalMuseum: ReferenciaMuseoConvenio
  exhibition: ReferenciaExposicionConvenio
}

export interface ItemPrestamoDetalle {
  artworkId: number
  artworkName: string
  artworkAuthor: string
  status: EstadoItemPrestamo
  receivedAt: string | null
  returnedAt: string | null
}

export interface ConvenioDetalle extends ConvenioListado {
  signedAt: string | null
  items: ItemPrestamoDetalle[]
}

export interface ItemPrestamoPendienteCierre {
  artworkId: number
  artworkName: string
  status: EstadoItemPrestamo
}

export interface ItemPrestamoPendienteTransito {
  loanAgreementId: number
  artworkId: number
  artworkName: string
  artworkAuthor: string
  externalMuseumName: string
  exhibitionTitle: string
  startDate: string
  endDate: string
}

export class ErrorConvenioDuplicado extends Error {
  constructor(mensaje = MENSAJE_CONVENIO_YA_EXISTE) {
    super(mensaje)
    this.name = "ErrorConvenioDuplicado"
  }
}

export class ErrorReferenciaPrestamoNoEncontrada extends Error {
  constructor(mensaje = MENSAJE_REFERENCIA_PRESTAMO_NO_DISPONIBLE) {
    super(mensaje)
    this.name = "ErrorReferenciaPrestamoNoEncontrada"
  }
}

/** Verifica que una fecha `YYYY-MM-DD` exista en el calendario. */
export function esFechaPrestamoValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false
  const fechaUtc = new Date(`${fecha}T00:00:00.000Z`)
  if (Number.isNaN(fechaUtc.getTime())) return false
  return fechaUtc.toISOString().slice(0, 10) === fecha
}

/** El convenio exige fechas válidas con fin posterior al inicio. */
export function esRangoFechasPrestamoValido(
  inicio: string,
  fin: string,
): boolean {
  return (
    esFechaPrestamoValida(inicio) &&
    esFechaPrestamoValida(fin) &&
    fin > inicio
  )
}

/** Diccionario: el convenio solo aplica a exposiciones temporales. */
export function esExposicionTemporalConvenio(tipo: string): boolean {
  return tipo === "temporary"
}

/** Una obra solo es elegible si es prestada y pertenece al museo elegido. */
export function esObraElegiblePrestamo(
  obra: Pick<ObraSolicitudPrestamo, "isOwned" | "ownerMuseumId">,
  externalMuseumId: number,
): boolean {
  return !obra.isOwned && obra.ownerMuseumId === externalMuseumId
}

export function obtenerObrasNoElegibles(
  obras: readonly ObraSolicitudPrestamo[],
  externalMuseumId: number,
): ObraSolicitudPrestamo[] {
  return obras.filter(
    (obra) => !esObraElegiblePrestamo(obra, externalMuseumId),
  )
}

export function formatearMensajeObrasNoElegibles(
  obras: readonly Pick<ObraSolicitudPrestamo, "name">[],
): string {
  if (obras.length === 0) return MENSAJE_PRESTAMO_OBRAS_NO_ELEGIBLES
  const nombres = obras.map((obra) => `«${obra.name}»`).join(", ")
  return `${MENSAJE_PRESTAMO_OBRAS_NO_ELEGIBLES} Obras no válidas: ${nombres}.`
}

/** Convierte un id de convenio (número o parámetro de ruta) en positivo. */
export function parsearIdConvenio(valor: unknown): number | null {
  if (typeof valor === "number") {
    return Number.isInteger(valor) && valor > 0 && Number.isSafeInteger(valor)
      ? valor
      : null
  }
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) return null
  const id = Number(valor)
  return Number.isSafeInteger(id) ? id : null
}

/** Ordena convenios por fecha de inicio y desempata por id. */
export function compararConveniosPorInicio(
  a: Pick<ConvenioListado, "id" | "startDate">,
  b: Pick<ConvenioListado, "id" | "startDate">,
): number {
  if (a.startDate !== b.startDate) {
    return a.startDate < b.startDate ? -1 : 1
  }
  return a.id - b.id
}

/** Solo un ítem solicitado de un convenio formalizado puede pasar a tránsito. */
export function puedeRegistrarTransitoItem(
  estadoConvenio: string,
  estadoItem: string,
): boolean {
  return (
    estadoConvenio === ESTADO_CONVENIO_FORMALIZADO &&
    estadoItem === ESTADO_ITEM_PRESTAMO_SOLICITADO
  )
}

/** Solo una solicitud en estado solicitado admite respuesta del museo externo. */
export function puedeResponderSolicitudPrestamo(estadoConvenio: string): boolean {
  return estadoConvenio === ESTADO_CONVENIO_SOLICITADO
}

export function esRespuestaPrestamoValida(
  valor: unknown,
): valor is RespuestaSolicitudPrestamo {
  return (
    typeof valor === "string" &&
    (RESPUESTAS_SOLICITUD_PRESTAMO as readonly string[]).includes(valor)
  )
}

export interface TransicionRespuestaPrestamo {
  estadoConvenio: RespuestaSolicitudPrestamo
  estadoItems: EstadoItemPrestamo
}

/**
 * Aprobar conserva los ítems solicitados; rechazar rechaza el convenio y
 * todos sus ítems.
 */
export function obtenerTransicionRespuestaPrestamo(
  respuesta: RespuestaSolicitudPrestamo,
): TransicionRespuestaPrestamo {
  if (respuesta === "approved") {
    return {
      estadoConvenio: ESTADO_CONVENIO_APROBADO,
      estadoItems: ESTADO_ITEM_PRESTAMO_SOLICITADO,
    }
  }
  return {
    estadoConvenio: ESTADO_CONVENIO_RECHAZADO,
    estadoItems: ESTADO_ITEM_PRESTAMO_RECHAZADO,
  }
}

/** Solo un convenio aprobado por el museo externo puede formalizarse. */
export function puedeFormalizarConvenio(estadoConvenio: string): boolean {
  return estadoConvenio === ESTADO_CONVENIO_APROBADO
}

/** Solo un convenio formalizado puede cerrarse. */
export function puedeCerrarConvenio(estadoConvenio: string): boolean {
  return estadoConvenio === ESTADO_CONVENIO_FORMALIZADO
}

/** Un ítem está devuelto cuando ya no bloquea el cierre del convenio. */
export function esItemDevueltoPrestamo(estadoItem: string): boolean {
  return estadoItem === ESTADO_ITEM_PRESTAMO_DEVUELTO
}

/** Obtiene los ítems que aún no están devueltos y bloquean el cierre. */
export function obtenerItemsPendientesCierre<T extends { status: string }>(
  items: readonly T[],
): T[] {
  return items.filter((item) => !esItemDevueltoPrestamo(item.status))
}

/** Explica el estado actual cuando el convenio no admite cierre. */
export function formatearMensajeConvenioNoFormalizadoCierre(
  estado: string,
): string {
  return `El convenio está en estado «${etiquetaEstadoConvenio(estado)}». ${MENSAJE_CONVENIO_NO_FORMALIZADO_CIERRE}`
}

/** Lista las obras pendientes con su estado al bloquear el cierre. */
export function formatearMensajeItemsPendientesCierre(
  items: readonly Pick<ItemPrestamoPendienteCierre, "artworkName" | "status">[],
): string {
  if (items.length === 0) return MENSAJE_CONVENIO_ITEMS_PENDIENTES_CIERRE
  const pendientes = items
    .map(
      (item) =>
        `«${item.artworkName}» (${etiquetaEstadoItemPrestamo(item.status)})`,
    )
    .join(", ")
  return `${MENSAJE_CONVENIO_ITEMS_PENDIENTES_CIERRE} Obras pendientes: ${pendientes}.`
}

function etiquetaEstadoConvenio(estado: string): string {
  return (ESTADOS_CONVENIO as readonly string[]).includes(estado)
    ? ETIQUETAS_ESTADO_CONVENIO[estado as EstadoConvenio]
    : estado
}

/** Explica el estado actual cuando el convenio ya no admite respuesta. */
export function formatearMensajeConvenioNoSolicitado(estado: string): string {
  return `El convenio está en estado «${etiquetaEstadoConvenio(estado)}». ${MENSAJE_CONVENIO_NO_SOLICITADO}`
}

/** Explica el estado actual cuando el convenio no admite formalización. */
export function formatearMensajeConvenioNoAprobado(estado: string): string {
  return `El convenio está en estado «${etiquetaEstadoConvenio(estado)}». ${MENSAJE_CONVENIO_NO_APROBADO}`
}

function etiquetaEstadoItemPrestamo(estado: string): string {
  return (ESTADOS_ITEM_PRESTAMO as readonly string[]).includes(estado)
    ? ETIQUETAS_ESTADO_ITEM_PRESTAMO[estado as EstadoItemPrestamo]
    : estado
}

export function esAccionItemPrestamoValida(
  valor: unknown,
): valor is AccionItemPrestamo {
  return (
    typeof valor === "string" &&
    (ACCIONES_ITEM_PRESTAMO as readonly string[]).includes(valor)
  )
}

/** Solo un ítem solicitado o en tránsito de un convenio formalizado se recepciona. */
export function puedeRegistrarRecepcionItem(
  estadoConvenio: string,
  estadoItem: string,
): boolean {
  return (
    estadoConvenio === ESTADO_CONVENIO_FORMALIZADO &&
    (estadoItem === ESTADO_ITEM_PRESTAMO_SOLICITADO ||
      estadoItem === ESTADO_ITEM_PRESTAMO_EN_TRANSITO)
  )
}

/** Solo un ítem recibido de un convenio formalizado puede verificarse. */
export function puedeVerificarItem(
  estadoConvenio: string,
  estadoItem: string,
): boolean {
  return (
    estadoConvenio === ESTADO_CONVENIO_FORMALIZADO &&
    estadoItem === ESTADO_ITEM_PRESTAMO_RECIBIDO
  )
}

/** Solo un ítem recibido o verificado con fecha de recepción puede devolverse. */
export function puedeDevolverItem(
  estadoConvenio: string,
  estadoItem: string,
  receivedAt: string | Date | null | undefined,
): boolean {
  return (
    estadoConvenio === ESTADO_CONVENIO_FORMALIZADO &&
    (estadoItem === ESTADO_ITEM_PRESTAMO_RECIBIDO ||
      estadoItem === ESTADO_ITEM_PRESTAMO_VERIFICADO) &&
    receivedAt !== null &&
    receivedAt !== undefined &&
    receivedAt !== ""
  )
}

/** La fecha de devolución no puede ser anterior a la de recepción. */
export function esFechaDevolucionValida(
  returnedAt: Date,
  receivedAt: Date,
): boolean {
  const devolucion = returnedAt.getTime()
  const recepcion = receivedAt.getTime()
  if (Number.isNaN(devolucion) || Number.isNaN(recepcion)) return false
  return devolucion >= recepcion
}

/** Estado al que pasa el ítem al completar la acción de gestión. */
export function obtenerEstadoItemTrasAccion(
  accion: AccionItemPrestamo,
):
  | typeof ESTADO_ITEM_PRESTAMO_RECIBIDO
  | typeof ESTADO_ITEM_PRESTAMO_VERIFICADO
  | typeof ESTADO_ITEM_PRESTAMO_DEVUELTO {
  if (accion === "recepcion") return ESTADO_ITEM_PRESTAMO_RECIBIDO
  if (accion === "verificacion") return ESTADO_ITEM_PRESTAMO_VERIFICADO
  return ESTADO_ITEM_PRESTAMO_DEVUELTO
}

/** Explica el estado actual cuando el convenio no admite recepción ni verificación. */
export function formatearMensajeConvenioNoFormalizado(estado: string): string {
  return `El convenio está en estado «${etiquetaEstadoConvenio(estado)}». ${MENSAJE_CONVENIO_NO_FORMALIZADO_ITEM}`
}

/** Explica el estado actual cuando el ítem no admite recepción. */
export function formatearMensajeItemNoRecepcionable(estado: string): string {
  return `El ítem de préstamo está en estado «${etiquetaEstadoItemPrestamo(estado)}». ${MENSAJE_ITEM_NO_RECEPCIONABLE}`
}

/** Explica el estado actual cuando el ítem no admite verificación. */
export function formatearMensajeItemNoVerificable(estado: string): string {
  return `El ítem de préstamo está en estado «${etiquetaEstadoItemPrestamo(estado)}». ${MENSAJE_ITEM_NO_VERIFICABLE}`
}

/** Explica el estado actual cuando el convenio no admite devoluciones. */
export function formatearMensajeConvenioNoFormalizadoDevolucion(
  estado: string,
): string {
  return `El convenio está en estado «${etiquetaEstadoConvenio(estado)}». ${MENSAJE_CONVENIO_NO_FORMALIZADO_DEVOLUCION}`
}

/** Explica el estado actual cuando el ítem no admite devolución. */
export function formatearMensajeItemNoDevoluble(estado: string): string {
  return `El ítem de préstamo está en estado «${etiquetaEstadoItemPrestamo(estado)}». ${MENSAJE_ITEM_NO_DEVOLUBLE}`
}
