import {
  compararVisitasGuiadas,
  esVisitaGuiadaValida,
} from "../domain/visita-guiada"
import type { ConsultarMisVisitas } from "../ports/in/consultar-mis-visitas"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import { aVisitaGuiadaDTO, type VisitaGuiadaDTO } from "./dto"

export interface DependenciasServicioConsultarMisVisitas {
  repositorioGuias: RepositorioGuias
  repositorioTours: RepositorioTours
}

// Lista los tours asignados al guía del usuario autenticado (aviso U51 / Mis visitas).
export class ServicioConsultarMisVisitas implements ConsultarMisVisitas {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarMisVisitas,
  ) {}

  async ejecutar(usuarioId: number): Promise<VisitaGuiadaDTO[]> {
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) return []

    const [guias, visitas] = await Promise.all([
      this.dependencias.repositorioGuias.listarDetalladas(),
      this.dependencias.repositorioTours.listarDetalladas(),
    ])
    const guia = guias.find((item) => item.userId === usuarioId)
    if (!guia) return []

    return visitas
      .filter(
        (visita) => visita.guideId === guia.id && esVisitaGuiadaValida(visita),
      )
      .sort(compararVisitasGuiadas)
      .map(aVisitaGuiadaDTO)
  }
}
