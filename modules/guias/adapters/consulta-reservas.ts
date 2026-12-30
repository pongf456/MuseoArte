import {
  ServicioConsultarToursReservables,
  ServicioObtenerTourReserva,
} from "../application/servicio-consultar-tours-reservables"
import { ServicioConsultarIdiomasReserva } from "../application/servicio-consultar-idiomas"
import type {
  ConsultaTourReservaDTO,
  ConsultaToursReservablesDTO,
  DatosToursReservablesDTO,
  IdiomaDTO,
  TourReservaDTO,
} from "../application/dto"
import type { OcupacionTours } from "../ports/out/ocupacion-tours"
import { RepositorioGuiasDrizzle } from "./repositorio-guias-drizzle"
import { RepositorioToursDrizzle } from "./repositorio-tours-drizzle"

// API pública de guias para reservas: el consumidor aporta la ocupación (ventas).
function crearDependencias(ocupacionTours: OcupacionTours) {
  return {
    repositorioTours: new RepositorioToursDrizzle(),
    repositorioGuias: new RepositorioGuiasDrizzle(),
    ocupacionTours,
  }
}

export function listarIdiomasReserva(): Promise<IdiomaDTO[]> {
  return new ServicioConsultarIdiomasReserva({
    repositorioGuias: new RepositorioGuiasDrizzle(),
  }).ejecutar()
}

export function consultarToursReservables(
  consulta: ConsultaToursReservablesDTO,
  ocupacionTours: OcupacionTours,
): Promise<DatosToursReservablesDTO> {
  return new ServicioConsultarToursReservables(
    crearDependencias(ocupacionTours),
  ).ejecutar(consulta)
}

export function obtenerTourReserva(
  consulta: ConsultaTourReservaDTO,
  ocupacionTours: OcupacionTours,
): Promise<TourReservaDTO | null> {
  return new ServicioObtenerTourReserva(
    crearDependencias(ocupacionTours),
  ).ejecutar(consulta)
}
