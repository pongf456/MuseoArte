// Aplicación de ventas: casos de uso y servicios.
export type {
  BoletoDetalleDTO,
  BoletoEmitido,
  BoletoResumenDTO,
  BoletoValidadoDTO,
  CodigoRechazoCompra,
  CodigoRechazoReserva,
  ComandoCancelarReservaOperador,
  ComandoCancelarReservaVisitante,
  ComandoCompraEntrada,
  ComandoConsultaBoletoVisitante,
  ComandoReservaVisitaGuiada,
  ComandoValidarBoleto,
  DatosTourConfirmado,
  DetalleTourBoletoDTO,
  ExhibicionBoletoDTO,
  IdiomaReservaDTO,
  OpcionesReservaVisitaGuiada,
  ReembolsoCancelacionDTO,
  ResultadoCancelacionReserva,
  ResultadoPago,
  ResultadoReembolso,
  ResultadoCompra,
  ResultadoConsultaBoletoVisitante,
  ResultadoConsultaToursReserva,
  ResultadoReservaVisitaGuiada,
  ResultadoValidacionBoleto,
  SolicitudCobro,
  SolicitudReembolso,
  TipoEntradaBoletoDTO,
  TourReservableDTO,
  VisitanteCompra,
} from "./dto";
export { esquemaComandoCompraEntrada } from "./esquema-compra-entrada";
export {
  esquemaConsultaBoletoVisitante,
  esquemaConsultaDetalleBoleto,
} from "./esquema-consulta-boleto";
export { esquemaValidarBoleto } from "./esquema-validar-boleto";
export type {
  DependenciasServicioCompraEntrada,
} from "./servicio-compra-entrada";
export { ServicioCompraEntrada } from "./servicio-compra-entrada";
export {
  esquemaComandoReservaVisitaGuiada,
  esquemaConsultaToursVisitaGuiada,
} from "./esquema-reserva-visita-guiada";
export type {
  DependenciasServicioConsultarBoletoVisitante,
} from "./servicio-consultar-boleto-visitante";
export { ServicioConsultarBoletoVisitante } from "./servicio-consultar-boleto-visitante";
export type {
  DependenciasServicioCancelarReserva,
} from "./servicio-cancelar-reserva";
export {
  ServicioCancelarReservaOperador,
  ServicioCancelarReservaVisitante,
} from "./servicio-cancelar-reserva";
export type {
  DependenciasServicioConsultarBoletosOperador,
} from "./servicio-consultar-boletos-operador";
export { ServicioConsultarBoletosOperador } from "./servicio-consultar-boletos-operador";
export type {
  DependenciasServicioValidarBoleto,
} from "./servicio-validar-boleto";
export { ServicioValidarBoleto } from "./servicio-validar-boleto";
export type {
  DependenciasServicioConsultarToursVisitaGuiada,
} from "./servicio-consultar-tours-visita-guiada";
export { ServicioConsultarToursVisitaGuiada } from "./servicio-consultar-tours-visita-guiada";
export {
  construirDetalleBoleto,
  construirResumenBoleto,
} from "./enriquecer-boleto";
export type {
  DependenciasConstruccionBoleto,
  DependenciasDetalleBoleto,
} from "./enriquecer-boleto";
export type {
  DependenciasServicioReservaVisitaGuiada,
} from "./servicio-reserva-visita-guiada";
export { ServicioReservaVisitaGuiada } from "./servicio-reserva-visita-guiada";
export type {
  MotivoSerialInvalido,
  ResultadoVerificacionSerial,
} from "./serial-boleto";
export {
  generarSerialBoletoConFirmador,
  verificarSerialBoletoConFirmador,
} from "./serial-boleto";
