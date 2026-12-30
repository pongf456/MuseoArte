import type {
  ComandoCancelarReservaVisitante,
  ResultadoCancelacionReserva,
} from "../../application/dto";

// Puerto de entrada: cancelación de una reserva de visita guiada por el visitante.
export interface CancelarReservaVisitante {
  ejecutar(
    comando: ComandoCancelarReservaVisitante,
  ): Promise<ResultadoCancelacionReserva>;
}
