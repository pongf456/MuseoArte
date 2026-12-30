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
