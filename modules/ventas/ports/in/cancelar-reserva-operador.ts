import type {
  ComandoCancelarReservaOperador,
  ResultadoCancelacionReserva,
} from "../../application/dto";

// Puerto de entrada: cancelación de una reserva de visita guiada por el operador.
export interface CancelarReservaOperador {
  ejecutar(
    comando: ComandoCancelarReservaOperador,
  ): Promise<ResultadoCancelacionReserva>;
}
