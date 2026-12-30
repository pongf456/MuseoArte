import {
  construirSerialBoleto,
  parsearSerialBoleto,
  serializarMetadatosBoleto,
  type MetadatosBoleto,
} from "../domain/boleto";
import type { ConsultaBoleto } from "../ports/out/consulta-boleto";
import type { FirmadorSerial } from "../ports/out/firmador-serial";

export type MotivoSerialInvalido =
  | "formato_invalido"
  | "boleto_no_encontrado"
  | "firma_invalida";

// Resultado de verificar un serial. No expone datos sensibles cuando es inválido.
export type ResultadoVerificacionSerial =
  | { valido: true; metadatos: MetadatosBoleto }
  | { valido: false; motivo: MotivoSerialInvalido };

export function generarSerialBoletoConFirmador(
  metadatos: MetadatosBoleto,
  firmador: FirmadorSerial,
): string {
  const firma = firmador.firmar(serializarMetadatosBoleto(metadatos));
  return construirSerialBoleto(metadatos.id, firma);
}

export async function verificarSerialBoletoConFirmador(
  serial: string,
  consulta: ConsultaBoleto,
  firmador: FirmadorSerial,
): Promise<ResultadoVerificacionSerial> {
  const partes = parsearSerialBoleto(serial);
  if (!partes) return { valido: false, motivo: "formato_invalido" };

  const metadatos = await consulta.obtenerPorId(partes.id);
  if (!metadatos || metadatos.id !== partes.id) {
    return { valido: false, motivo: "boleto_no_encontrado" };
  }

  const contenido = serializarMetadatosBoleto(metadatos);
  if (!firmador.verificar(contenido, partes.firma)) {
    return { valido: false, motivo: "firma_invalida" };
  }

  return { valido: true, metadatos };
}
