import type { ComandoReservaVisitaGuiada, ResultadoReservaVisitaGuiada } from "../../application/dto";

// Puerto de entrada: caso de uso de reserva de visita guiada en línea.
export interface ReservarVisitaGuiada {
  ejecutar(comando: ComandoReservaVisitaGuiada): Promise<ResultadoReservaVisitaGuiada>;
}
