// Aplicación de ventas: casos de uso y servicios.
export type {
  ResultadoPago,
  ResultadoReembolso,
  SolicitudCobro,
  SolicitudReembolso,
} from "./dto";
export type {
  MotivoSerialInvalido,
  ResultadoVerificacionSerial,
} from "./serial-boleto";
export {
  generarSerialBoletoConFirmador,
  verificarSerialBoletoConFirmador,
} from "./serial-boleto";
