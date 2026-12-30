import type { ResultadoProgramarVisitaGuiada } from "../../application/dto"

// Puerto de entrada: caso de uso para programar una visita guiada.
export interface ProgramarVisitaGuiada {
  ejecutar(comando: unknown): Promise<ResultadoProgramarVisitaGuiada>
}
