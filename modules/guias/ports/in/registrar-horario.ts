import type { ResultadoRegistroHorario } from "../../application/dto"

// Puerto de entrada: caso de uso para registrar un horario semanal.
export interface RegistrarHorario {
  ejecutar(comando: unknown): Promise<ResultadoRegistroHorario>
}
