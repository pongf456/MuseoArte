import { parsearSerialBoleto, serializarMetadatosBoleto } from "../domain/boleto";
import {
  aMetadatosBoleto,
  coincidenNombresVisitante,
  esConsultaVisitanteValida,
  normalizarDatosConsultaVisitante,
} from "../domain/consulta-boleto";
import type { Boleto } from "../domain/compra-entrada";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { FirmadorSerial } from "../ports/out/firmador-serial";
import type { ComandoConsultaBoletoVisitante } from "./dto";

export interface DependenciasAcreditacionVisitante {
  consultaBoletos: BoletosConsulta;
  firmadorSerial: FirmadorSerial;
}

async function obtenerBoletoPorSerial(
  serial: string,
  dependencias: DependenciasAcreditacionVisitante,
): Promise<Boleto | null> {
  if (typeof serial !== "string") return null;

  const partes = parsearSerialBoleto(serial.trim());
  if (!partes) return null;

  const boleto = await dependencias.consultaBoletos.obtenerPorId(partes.id);
  if (!boleto || boleto.id !== partes.id) return null;

  const contenido = serializarMetadatosBoleto(aMetadatosBoleto(boleto));
  if (!dependencias.firmadorSerial.verificar(contenido, partes.firma)) {
    return null;
  }

  return boleto;
}

/**
 * Acredita al visitante con ID + nombres/apellidos normalizados o serial firmado
 * verificado en tiempo constante. Devuelve null sin revelar si el boleto existe.
 */
export async function obtenerBoletoAcreditadoVisitante(
  comando: ComandoConsultaBoletoVisitante,
  dependencias: DependenciasAcreditacionVisitante,
): Promise<Boleto | null> {
  if (!comando || typeof comando !== "object") return null;

  if (comando.modo === "serial") {
    return obtenerBoletoPorSerial(comando.serial, dependencias);
  }
  if (comando.modo !== "datos") return null;

  const visitante = {
    names: comando.names,
    surnames: comando.surnames,
  };
  if (
    typeof visitante.names !== "string" ||
    typeof visitante.surnames !== "string" ||
    !esConsultaVisitanteValida(comando.boletoId, visitante)
  ) {
    return null;
  }

  const boleto = await dependencias.consultaBoletos.obtenerPorId(
    comando.boletoId,
  );
  if (!boleto) return null;

  if (
    !coincidenNombresVisitante(
      boleto,
      normalizarDatosConsultaVisitante(visitante),
    )
  ) {
    return null;
  }

  return boleto;
}
