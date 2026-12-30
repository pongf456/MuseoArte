import type {
  ResultadoActualizacionUbicacion,
  ResultadoEliminacionUbicacion,
  ResultadoRegistroUbicacion,
  UbicacionDTO,
} from "../application/dto"
import { ServicioActualizarUbicacion } from "../application/servicio-actualizar-ubicacion"
import { ServicioConsultarUbicaciones } from "../application/servicio-consultar-ubicaciones"
import { ServicioEliminarUbicacion } from "../application/servicio-eliminar-ubicacion"
import { ServicioRegistrarUbicacion } from "../application/servicio-registrar-ubicacion"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import { RepositorioUbicacionesDrizzle } from "./repositorio-ubicaciones-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioUbicaciones: RepositorioUbicaciones =
  new RepositorioUbicacionesDrizzle()

export function consultarUbicaciones(): Promise<UbicacionDTO[]> {
  return new ServicioConsultarUbicaciones({ repositorioUbicaciones }).ejecutar()
}

export function registrarUbicacion(
  comando: unknown,
): Promise<ResultadoRegistroUbicacion> {
  return new ServicioRegistrarUbicacion({ repositorioUbicaciones }).ejecutar(
    comando,
  )
}

export function actualizarUbicacion(
  comando: unknown,
): Promise<ResultadoActualizacionUbicacion> {
  return new ServicioActualizarUbicacion({ repositorioUbicaciones }).ejecutar(
    comando,
  )
}

export function eliminarUbicacion(
  comando: unknown,
): Promise<ResultadoEliminacionUbicacion> {
  return new ServicioEliminarUbicacion({ repositorioUbicaciones }).ejecutar(
    comando,
  )
}
