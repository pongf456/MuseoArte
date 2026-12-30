import {
  generarSerialBoletoConFirmador,
  verificarSerialBoletoConFirmador,
  type ResultadoVerificacionSerial,
} from "../application/serial-boleto";
import type { MetadatosBoleto } from "../domain/boleto";
import type { ConsultaBoleto } from "../ports/out/consulta-boleto";
import { FirmadorHmac } from "./firmador-hmac";

const firmadorPorDefecto = new FirmadorHmac();

// API de servidor con el firmador HMAC por defecto (lee TICKET_SIGNING_SECRET).
export function generarSerialBoleto(metadatos: MetadatosBoleto): string {
  return generarSerialBoletoConFirmador(metadatos, firmadorPorDefecto);
}

export async function verificarSerialBoleto(
  serial: string,
  consulta: ConsultaBoleto,
): Promise<ResultadoVerificacionSerial> {
  return verificarSerialBoletoConFirmador(serial, consulta, firmadorPorDefecto);
}
