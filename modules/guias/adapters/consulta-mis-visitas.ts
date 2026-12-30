import { ServicioConsultarMisVisitas } from "../application/servicio-consultar-mis-visitas"
import { ServicioObtenerVisitaAsignada } from "../application/servicio-obtener-visita-asignada"
import type {
  DatosMisVisitasDTO,
  DetalleVisitaAsignadaDTO,
} from "../application/dto"
import { RepositorioGuiasDrizzle } from "./repositorio-guias-drizzle"
import { RepositorioReservasToursDrizzle } from "./repositorio-reservas-tours-drizzle"
import { RepositorioToursDrizzle } from "./repositorio-tours-drizzle"

// Composición de adaptadores reales para la pantalla «Mis visitas» del guía.
const repositorioGuias = new RepositorioGuiasDrizzle()
const repositorioTours = new RepositorioToursDrizzle()
const repositorioReservasTours = new RepositorioReservasToursDrizzle()

export function consultarMisVisitas(
  usuarioId: number,
): Promise<DatosMisVisitasDTO> {
  return new ServicioConsultarMisVisitas({
    repositorioGuias,
    repositorioTours,
    repositorioReservasTours,
  }).ejecutar(usuarioId)
}

export function obtenerVisitaAsignada(
  usuarioId: number,
  tourId: number,
): Promise<DetalleVisitaAsignadaDTO | null> {
  return new ServicioObtenerVisitaAsignada({
    repositorioGuias,
    repositorioTours,
    repositorioReservasTours,
  }).ejecutar(usuarioId, tourId)
}
