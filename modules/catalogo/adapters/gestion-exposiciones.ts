import type {
  DetalleExposicionGestionDTO,
  ExposicionDTO,
  ResultadoActualizacionExposicion,
  ResultadoAsignarObrasExposicion,
  ResultadoDesasignarObraExposicion,
  ResultadoEliminacionExposicion,
  ResultadoRegistroExposicion,
} from "../application/dto"
import { ServicioActualizarExposicion } from "../application/servicio-actualizar-exposicion"
import { ServicioAsignarObrasExposicion } from "../application/servicio-asignar-obras-exposicion"
import { ServicioConsultarDetalleExposicionGestion } from "../application/servicio-consultar-detalle-exposicion-gestion"
import { ServicioConsultarExposicionesGestion } from "../application/servicio-consultar-exposiciones-gestion"
import { ServicioDesasignarObraExposicion } from "../application/servicio-desasignar-obra-exposicion"
import { ServicioEliminarExposicion } from "../application/servicio-eliminar-exposicion"
import { ServicioRegistrarExposicion } from "../application/servicio-registrar-exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import type { RepositorioObrasExposicion } from "../ports/out/repositorio-obras-exposicion"
import { RepositorioExposicionesDrizzle } from "./repositorio-exposiciones-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioExposiciones: RepositorioGestionExposiciones &
  RepositorioObrasExposicion = new RepositorioExposicionesDrizzle()

export function consultarExposicionesGestion(): Promise<ExposicionDTO[]> {
  return new ServicioConsultarExposicionesGestion({
    repositorioExposiciones,
  }).ejecutar()
}

export function registrarExposicion(
  comando: unknown,
): Promise<ResultadoRegistroExposicion> {
  return new ServicioRegistrarExposicion({
    repositorioExposiciones,
  }).ejecutar(comando)
}

export function actualizarExposicion(
  comando: unknown,
): Promise<ResultadoActualizacionExposicion> {
  return new ServicioActualizarExposicion({
    repositorioExposiciones,
  }).ejecutar(comando)
}

export function eliminarExposicion(
  comando: unknown,
): Promise<ResultadoEliminacionExposicion> {
  return new ServicioEliminarExposicion({
    repositorioExposiciones,
  }).ejecutar(comando)
}

export function obtenerDetalleExposicionGestion(
  id: number,
): Promise<DetalleExposicionGestionDTO | null> {
  return new ServicioConsultarDetalleExposicionGestion({
    repositorioExposiciones,
    repositorioObrasExposicion: repositorioExposiciones,
  }).ejecutar(id)
}

export function asignarObrasExposicion(
  comando: unknown,
): Promise<ResultadoAsignarObrasExposicion> {
  return new ServicioAsignarObrasExposicion({
    repositorioObrasExposicion: repositorioExposiciones,
  }).ejecutar(comando)
}

export function desasignarObraExposicion(
  comando: unknown,
): Promise<ResultadoDesasignarObraExposicion> {
  return new ServicioDesasignarObraExposicion({
    repositorioObrasExposicion: repositorioExposiciones,
  }).ejecutar(comando)
}
