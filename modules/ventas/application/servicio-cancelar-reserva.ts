import { esIdPositivo } from "../domain/compra-entrada";
import type { Boleto } from "../domain/compra-entrada";
import {
  MENSAJE_ERROR_ELIMINACION_TRAS_REEMBOLSO,
  MENSAJE_REEMBOLSO_RECHAZADO,
  MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
  evaluarCancelacionVisitaGuiada,
  fechaHoyMuseo,
  idTransaccionReembolsoBoleto,
} from "../domain/cancelacion-reserva";
import { MENSAJE_BOLETO_NO_ENCONTRADO } from "../domain/consulta-boleto";
import type { CancelarReservaOperador } from "../ports/in/cancelar-reserva-operador";
import type { CancelarReservaVisitante } from "../ports/in/cancelar-reserva-visitante";
import type { BoletosCancelacion } from "../ports/out/boletos-cancelacion";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { FirmadorSerial } from "../ports/out/firmador-serial";
import type { PasarelaPago } from "../ports/out/pasarela-pago";
import { obtenerBoletoAcreditadoVisitante } from "./acreditacion-visitante";
import type {
  ComandoCancelarReservaOperador,
  ComandoCancelarReservaVisitante,
  ResultadoCancelacionReserva,
} from "./dto";

export interface DependenciasServicioCancelarReserva {
  consultaBoletos: BoletosConsulta;
  boletosCancelacion: BoletosCancelacion;
  pasarelaPago: PasarelaPago;
  firmadorSerial: FirmadorSerial;
  ahora?: () => Date;
}

/**
 * Orden coherente de la cancelación: primero se solicita el reembolso simulado
 * (si falla, la reserva queda intacta) y luego se elimina el boleto (liberando
 * cupo). Si la eliminación falla tras el reembolso, se informa sin ocultar el hecho.
 */
async function cancelarBoleto(
  boleto: Boleto,
  dependencias: DependenciasServicioCancelarReserva,
): Promise<ResultadoCancelacionReserva> {
  const ahora = dependencias.ahora ?? (() => new Date());
  const evaluacion = evaluarCancelacionVisitaGuiada(
    boleto,
    fechaHoyMuseo(ahora()),
  );
  if (!evaluacion.cancelable) {
    return {
      estado: "no_cancelable",
      motivo: evaluacion.motivo,
      mensaje: evaluacion.mensaje,
    };
  }

  let reembolsoPasarela;
  try {
    reembolsoPasarela = await dependencias.pasarelaPago.reembolsar({
      idTransaccion: idTransaccionReembolsoBoleto(boleto),
      monto: boleto.finalPrice,
    });
  } catch (error) {
    console.error("La pasarela de pago falló al reembolsar la reserva", error);
    return { estado: "reembolso_rechazado", motivo: MENSAJE_REEMBOLSO_RECHAZADO };
  }
  if (reembolsoPasarela.estado !== "refunded") {
    return { estado: "reembolso_rechazado", motivo: MENSAJE_REEMBOLSO_RECHAZADO };
  }

  let eliminado: boolean;
  try {
    eliminado = await dependencias.boletosCancelacion.eliminarPorId(boleto.id);
  } catch (error) {
    console.error(
      "No se pudo eliminar el boleto tras el reembolso simulado",
      error,
    );
    eliminado = false;
  }
  if (!eliminado) {
    return {
      estado: "error_persistencia",
      motivo: MENSAJE_ERROR_ELIMINACION_TRAS_REEMBOLSO,
    };
  }

  return {
    estado: "cancelada",
    boletoId: boleto.id,
    reembolso: {
      idTransaccion: reembolsoPasarela.idTransaccion,
      monto: reembolsoPasarela.monto,
      simulado: true,
    },
  };
}

export class ServicioCancelarReservaVisitante
  implements CancelarReservaVisitante
{
  constructor(
    private readonly dependencias: DependenciasServicioCancelarReserva,
  ) {}

  async ejecutar(
    comando: ComandoCancelarReservaVisitante,
  ): Promise<ResultadoCancelacionReserva> {
    const boleto = await obtenerBoletoAcreditadoVisitante(
      comando,
      this.dependencias,
    );
    if (!boleto) {
      return { estado: "no_encontrada", motivo: MENSAJE_BOLETO_NO_ENCONTRADO };
    }
    return cancelarBoleto(boleto, this.dependencias);
  }
}

export class ServicioCancelarReservaOperador
  implements CancelarReservaOperador
{
  constructor(
    private readonly dependencias: DependenciasServicioCancelarReserva,
  ) {}

  async ejecutar(
    comando: ComandoCancelarReservaOperador,
  ): Promise<ResultadoCancelacionReserva> {
    if (
      !comando ||
      typeof comando !== "object" ||
      !esIdPositivo(comando.boletoId)
    ) {
      return {
        estado: "no_encontrada",
        motivo: MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
      };
    }

    const boleto = await this.dependencias.consultaBoletos.obtenerPorId(
      comando.boletoId,
    );
    if (!boleto) {
      return {
        estado: "no_encontrada",
        motivo: MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
      };
    }
    return cancelarBoleto(boleto, this.dependencias);
  }
}
