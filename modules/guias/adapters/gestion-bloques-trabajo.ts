import type {
  DatosBloquesTrabajoDTO,
  ResultadoSeleccionBloquesTrabajo,
} from "../application/dto"
import { ServicioConsultarBloquesTrabajo } from "../application/servicio-consultar-bloques-trabajo"
import { ServicioSeleccionarBloquesTrabajo } from "../application/servicio-seleccionar-bloques-trabajo"
import type { RepositorioBloquesTrabajo } from "../ports/out/repositorio-bloques-trabajo"
import { RepositorioBloquesTrabajoDrizzle } from "./repositorio-bloques-trabajo-drizzle"

// Composición de adaptadores reales para la pantalla «Mi horario» del guía.
const repositorioBloquesTrabajo: RepositorioBloquesTrabajo =
  new RepositorioBloquesTrabajoDrizzle()

export function consultarBloquesTrabajo(
  usuarioId: number,
): Promise<DatosBloquesTrabajoDTO> {
  return new ServicioConsultarBloquesTrabajo({
    repositorioBloquesTrabajo,
  }).ejecutar(usuarioId)
}

export function seleccionarBloquesTrabajo(
  usuarioId: number,
  comando: unknown,
): Promise<ResultadoSeleccionBloquesTrabajo> {
  return new ServicioSeleccionarBloquesTrabajo({
    repositorioBloquesTrabajo,
  }).ejecutar(usuarioId, comando)
}
