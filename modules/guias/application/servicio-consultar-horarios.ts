import {
  compararHorarios,
  esHorarioValido,
} from "../domain/horario"
import type { ConsultarHorarios } from "../ports/in/consultar-horarios"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import { aHorarioDTO, type HorarioDTO } from "./dto"

export interface DependenciasServicioConsultarHorarios {
  repositorioHorarios: RepositorioHorarios
}

export class ServicioConsultarHorarios implements ConsultarHorarios {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarHorarios,
  ) {}

  async ejecutar(): Promise<HorarioDTO[]> {
    const horarios = await this.dependencias.repositorioHorarios.listar()
    return horarios
      .filter((horario) => esHorarioValido(horario))
      .sort(compararHorarios)
      .map(aHorarioDTO)
  }
}
