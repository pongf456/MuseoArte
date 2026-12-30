import {
  aMetadatosBoleto,
  coincidenNombresVisitante,
  esConsultaVisitanteValida,
  normalizarDatosConsultaVisitante,
} from "../domain/consulta-boleto";
import type { Boleto } from "../domain/compra-entrada";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { ConsultaBoleto } from "../ports/out/consulta-boleto";
import type { FirmadorSerial } from "../ports/out/firmador-serial";
import type { ComandoConsultaBoletoVisitante } from "./dto";
import { verificarSerialBoletoConFirmador } from "./serial-boleto";

export interface DependenciasAcreditacionVisitante {
  consultaBoletos: BoletosConsulta;
  firmadorSerial: FirmadorSerial;
}

async function obtenerBoletoPorSerial(
  serial: string,
  dependencias: DependenciasAcreditacionVisitante,
): Promise<Boleto | null> {
  if (typeof serial !== "string") return null;

  const encontrado: { boleto: Boleto | null } = { boleto: null };
  const consulta: ConsultaBoleto = {
    obtenerPorId: async (id) => {
      encontrado.boleto = await dependencias.consultaBoletos.obtenerPorId(id);
      return encontrado.boleto ? aMetadatosBoleto(encontrado.boleto) : null;
    },
  };

  const resultado = await verificarSerialBoletoConFirmador(
    serial.trim(),
    consulta,
    dependencias.firmadorSerial,
  );
  if (!resultado.valido) return null;

  return encontrado.boleto;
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
