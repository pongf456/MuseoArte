import { compararGuias } from "../domain/guia"
import { compararHorarios, esHorarioValido } from "../domain/horario"
import {
  compararVisitasGuiadas,
  esVisitaGuiadaValida,
} from "../domain/visita-guiada"
import type { ConsultarVisitasGuiadas } from "../ports/in/consultar-visitas-guiadas"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import {
  aGuiaOpcionDTO,
  aHorarioDTO,
  aVisitaGuiadaDTO,
  type DatosGestionVisitasGuiadasDTO,
} from "./dto"

export interface DependenciasServicioConsultarVisitasGuiadas {
  repositorioTours: RepositorioTours
  repositorioGuias: RepositorioGuias
  repositorioHorarios: RepositorioHorarios
}

export class ServicioConsultarVisitasGuiadas
  implements ConsultarVisitasGuiadas
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarVisitasGuiadas,
  ) {}

  async ejecutar(): Promise<DatosGestionVisitasGuiadasDTO> {
    const { repositorioTours, repositorioGuias, repositorioHorarios } =
      this.dependencias
    const [visitas, guias, horarios] = await Promise.all([
      repositorioTours.listarDetalladas(),
      repositorioGuias.listarDetalladas(),
      repositorioHorarios.listar(),
    ])

    return {
      visitas: visitas
        .filter(esVisitaGuiadaValida)
        .sort(compararVisitasGuiadas)
        .map(aVisitaGuiadaDTO),
      guias: [...guias].sort(compararGuias).map(aGuiaOpcionDTO),
      horarios: horarios
        .filter(esHorarioValido)
        .sort(compararHorarios)
        .map(aHorarioDTO),
    }
  }
}
