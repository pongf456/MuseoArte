import {
  compararVisitasGuiadas,
  esVisitaGuiadaValida,
} from "../domain/visita-guiada"
import type { ConsultarMisVisitas } from "../ports/in/consultar-mis-visitas"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioReservasTours } from "../ports/out/repositorio-reservas-tours"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import {
  aGuiaOpcionDTO,
  aVisitaGuiadaAsignadaDTO,
  type DatosMisVisitasDTO,
} from "./dto"

export interface DependenciasServicioConsultarMisVisitas {
  repositorioGuias: RepositorioGuias
  repositorioTours: RepositorioTours
  repositorioReservasTours: RepositorioReservasTours
}

// Lista los tours asignados al guía del usuario autenticado (U39 / U51 / Mis visitas).
export class ServicioConsultarMisVisitas implements ConsultarMisVisitas {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarMisVisitas,
  ) {}

  async ejecutar(usuarioId: number): Promise<DatosMisVisitasDTO> {
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      return { guia: null, visitas: [] }
    }

    const guias = await this.dependencias.repositorioGuias.listarDetalladas()
    const guia = guias.find((item) => item.userId === usuarioId)
    if (!guia) return { guia: null, visitas: [] }

    const visitas = await this.dependencias.repositorioTours.listarDetalladas()
    const propias = visitas
      .filter(
        (visita) => visita.guideId === guia.id && esVisitaGuiadaValida(visita),
      )
      .sort(compararVisitasGuiadas)
    if (propias.length === 0) {
      return { guia: aGuiaOpcionDTO(guia), visitas: [] }
    }

    const reservas =
      await this.dependencias.repositorioReservasTours.contarPorTour(
        propias.map((visita) => visita.id),
      )
    return {
      guia: aGuiaOpcionDTO(guia),
      visitas: propias.map((visita) =>
        aVisitaGuiadaAsignadaDTO(visita, reservas[visita.id] ?? 0),
      ),
    }
  }
}
