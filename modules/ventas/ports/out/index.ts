// Puertos de salida de ventas: interfaces hacia infraestructura (persistencia, servicios externos).
export type { PasarelaPago } from "./pasarela-pago";
export type { ConsultaBoleto } from "./consulta-boleto";
export type { FirmadorSerial } from "./firmador-serial";
export type { ConsultaExposiciones } from "./consulta-exposiciones";
export type { TiposEntrada } from "./tipos-entrada";
export type { Boletos } from "./boletos";
export type { BoletosConsulta } from "./boletos-consulta";
export type { BoletosCancelacion } from "./boletos-cancelacion";
export type {
  ConsultaToursReserva,
  IdiomaReserva,
} from "./consulta-tours-reserva";
export type {
  BoletosVisitaGuiada,
  CupoTourReserva,
} from "./boletos-visita-guiada";
