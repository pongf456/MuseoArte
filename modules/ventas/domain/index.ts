// Dominio de ventas: entidades y reglas de negocio sin dependencias de UI ni persistencia.
export type { MetadatosBoleto, PartesSerialBoleto } from "./boleto";
export {
  PREFIJO_SERIAL_BOLETO,
  construirSerialBoleto,
  parsearSerialBoleto,
  serializarMetadatosBoleto,
} from "./boleto";
