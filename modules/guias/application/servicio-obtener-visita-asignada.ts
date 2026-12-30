import { esVisitaGuiadaValida } from "../domain/visita-guiada"
import type { ObtenerVisitaAsignada } from "../ports/in/obtener-visita-asignada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioReservasTours } from "../ports/out/repositorio-reservas-tours"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import {
  aReservaTourDTO,
  aVisitaGuiadaAsignadaDTO,
  type DetalleVisitaAsignadaDTO,
} from "./dto"

export interface DependenciasServicioObtenerVisitaAsignada {
  repositorioGuias: RepositorioGuias
  repositorioTours: RepositorioTours
  repositorioReservasTours: RepositorioReservasTours
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
}

// Detalle de un tour propio del guía autenticado; null si no existe o es ajeno.
export class ServicioObtenerVisitaAsignada implements ObtenerVisitaAsignada {
  constructor(
    private readonly dependencias: DependenciasServicioObtenerVisitaAsignada,
  ) {}

  async ejecutar(
    usuarioId: number,
    tourId: number,
  ): Promise<DetalleVisitaAsignadaDTO | null> {
    if (!esEnteroPositivo(usuarioId) || !esEnteroPositivo(tourId)) return null

    const guias = await this.dependencias.repositorioGuias.listarDetalladas()
    const guia = guias.find((item) => item.userId === usuarioId)
    if (!guia) return null

    const visita =
      await this.dependencias.repositorioTours.obtenerDetallePorGuia(
        tourId,
        guia.id,
      )
    if (
      !visita ||
      visita.guideId !== guia.id ||
      !esVisitaGuiadaValida(visita)
    ) {
      return null
    }

    const reservas =
      await this.dependencias.repositorioReservasTours.listarPorTour(tourId)
    return {
      ...aVisitaGuiadaAsignadaDTO(visita, reservas.length),
      reservas: reservas.map(aReservaTourDTO),
    }
  }
}
