// Adaptadores de ventas: implementaciones de infraestructura de los puertos.
export { PasarelaPagoSimulada } from "./pasarela-pago-simulada";
export {
  FirmadorHmac,
  VARIABLE_ENTORNO_SECRETO_FIRMA,
  obtenerSecretoFirmaSerial,
  validarSecretoFirmaSerial,
} from "./firmador-hmac";
export { generarSerialBoleto, verificarSerialBoleto } from "./serial-boleto";
export { generarQrDataUrlSerial, generarQrSvgSerial } from "./generador-qr";
export { RepositorioTiposEntradaDrizzle } from "./repositorio-tipos-entrada-drizzle";
export { RepositorioBoletosDrizzle } from "./repositorio-boletos-drizzle";
export { RepositorioConsultaBoletosDrizzle } from "./repositorio-consulta-boletos-drizzle";
export {
  consultarBoletosOperador,
  consultarBoletoVisitante,
  consultarDetalleBoletoOperador,
  validarBoleto,
} from "./composicion-consulta-boletos";
export {
  cancelarReservaOperador,
  cancelarReservaVisitante,
} from "./composicion-cancelacion-reserva";
export type { FuenteCatalogoExposiciones } from "./consulta-exposiciones-catalogo";
export {
  ConsultaExposicionesCatalogo,
  aExposicionVenta,
} from "./consulta-exposiciones-catalogo";
export {
  comprarEntrada,
  obtenerOpcionesCompraEntrada,
} from "./composicion-compra-entrada";
export type { FuenteGuiasReserva } from "./consulta-tours-guias";
export {
  ConsultaToursGuias,
  aTourReservaVenta,
} from "./consulta-tours-guias";
export {
  consultarToursVisitaGuiada,
  obtenerOpcionesReservaVisitaGuiada,
  reservarVisitaGuiada,
} from "./composicion-reserva-visita-guiada";
