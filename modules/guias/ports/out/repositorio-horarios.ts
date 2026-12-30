import type { Horario, HorarioSinId } from "../../domain/horario"

// Puerto de salida: persistencia de horarios (`schedules`).
export interface RepositorioHorarios {
  listar(): Promise<Horario[]>
  existeDuplicado(horario: HorarioSinId): Promise<boolean>
  crear(horario: HorarioSinId): Promise<Horario>
}
