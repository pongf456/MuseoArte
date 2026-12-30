import type { HorarioDTO, ResultadoRegistroHorario } from "../application/dto"
import { ServicioConsultarHorarios } from "../application/servicio-consultar-horarios"
import { ServicioRegistrarHorario } from "../application/servicio-registrar-horario"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import { RepositorioHorariosDrizzle } from "./repositorio-horarios-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioHorarios: RepositorioHorarios =
  new RepositorioHorariosDrizzle()

export function consultarHorarios(): Promise<HorarioDTO[]> {
  return new ServicioConsultarHorarios({ repositorioHorarios }).ejecutar()
}

export function registrarHorario(
  comando: unknown,
): Promise<ResultadoRegistroHorario> {
  return new ServicioRegistrarHorario({ repositorioHorarios }).ejecutar(
    comando,
  )
}
