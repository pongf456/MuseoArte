// Dominio de ventas: entidades y reglas de negocio sin dependencias de UI ni persistencia.
export type { MetadatosBoleto, PartesSerialBoleto } from "./boleto";
export {
  PREFIJO_SERIAL_BOLETO,
  construirSerialBoleto,
  parsearSerialBoleto,
  serializarMetadatosBoleto,
} from "./boleto";
export type {
  Boleto,
  ExposicionVenta,
  NuevoBoleto,
  TipoExposicionVenta,
  VisitanteEntrada,
} from "./compra-entrada";
export type {
  FiltrosBoletosOperador,
  FiltrosBoletosOperadorEntrada,
} from "./consulta-boleto";
export {
  MENSAJE_BOLETO_INVALIDO,
  MENSAJE_BOLETO_NO_ENCONTRADO,
  aMetadatosBoleto,
  coincidenNombresVisitante,
  compararBoletosOperador,
  esConsultaVisitanteValida,
  hayFiltrosBoletosOperador,
  normalizarDatosConsultaVisitante,
  normalizarFiltrosBoletosOperador,
  normalizarTextoNombre,
} from "./consulta-boleto";
export type {
  EvaluacionCancelacionVisitaGuiada,
  MotivoCancelacionNoPermitida,
} from "./cancelacion-reserva";
export {
  MENSAJE_ERROR_CANCELACION,
  MENSAJE_ERROR_ELIMINACION_TRAS_REEMBOLSO,
  MENSAJE_NO_ES_VISITA_GUIADA,
  MENSAJE_REEMBOLSO_RECHAZADO,
  MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
  MENSAJE_VISITA_YA_OCURRIO,
  ZONA_HORARIA_MUSEO,
  evaluarCancelacionVisitaGuiada,
  fechaHoyMuseo,
  idTransaccionReembolsoBoleto,
} from "./cancelacion-reserva";
export {
  CANTIDAD_MAXIMA_ENTRADAS,
  LONGITUD_MAXIMA_NOMBRE,
  esCantidadEntradasValida,
  esExposicionVendible,
  esFechaISOValida,
  esIdPositivo,
  normalizarVisitante,
  validarExposicionVenta,
  validarVisitante,
} from "./compra-entrada";
export type { PrecioEntrada, TipoEntrada } from "./precio-entrada";
export {
  calcularPrecioEntrada,
  esTipoEntradaValido,
  redondearImporte,
  validarTipoEntrada,
} from "./precio-entrada";
export type {
  GuiaTour,
  HorarioTour,
  IdiomaTour,
  TourReserva,
} from "./reserva-visita-guiada";
export {
  ErrorCupoInsuficiente,
  MENSAJE_CUPO_AGOTADO,
  MENSAJE_HORARIO_NO_COINCIDE,
  MENSAJE_IDIOMA_NO_DISPONIBLE,
  MENSAJE_TOUR_NO_DISPONIBLE,
  calcularCupoRestanteTour,
  compararToursReserva,
  diaSemanaDeFecha,
  esTourReservaValido,
  esTourReservablePara,
  guiaDominaIdioma,
  horarioCoincideConFecha,
  mensajeCupoInsuficiente,
  validarCantidadReserva,
  validarTourReserva,
} from "./reserva-visita-guiada";
