import type {
  MuseoExternoDTO,
  ResultadoActualizacionMuseoExterno,
  ResultadoEliminacionMuseoExterno,
  ResultadoRegistroMuseoExterno,
} from "../application/dto"
import { ServicioActualizarMuseoExterno } from "../application/servicio-actualizar-museo-externo"
import { ServicioConsultarMuseosExternos } from "../application/servicio-consultar-museos-externos"
import { ServicioEliminarMuseoExterno } from "../application/servicio-eliminar-museo-externo"
import { ServicioRegistrarMuseoExterno } from "../application/servicio-registrar-museo-externo"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import { RepositorioMuseosExternosDrizzle } from "./repositorio-museos-externos-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioMuseosExternos: RepositorioMuseosExternos =
  new RepositorioMuseosExternosDrizzle()

export function consultarMuseosExternos(): Promise<MuseoExternoDTO[]> {
  return new ServicioConsultarMuseosExternos({
    repositorioMuseosExternos,
  }).ejecutar()
}

export function registrarMuseoExterno(
  comando: unknown,
): Promise<ResultadoRegistroMuseoExterno> {
  return new ServicioRegistrarMuseoExterno({
    repositorioMuseosExternos,
  }).ejecutar(comando)
}

export function actualizarMuseoExterno(
  comando: unknown,
): Promise<ResultadoActualizacionMuseoExterno> {
  return new ServicioActualizarMuseoExterno({
    repositorioMuseosExternos,
  }).ejecutar(comando)
}

export function eliminarMuseoExterno(
  comando: unknown,
): Promise<ResultadoEliminacionMuseoExterno> {
  return new ServicioEliminarMuseoExterno({
    repositorioMuseosExternos,
  }).ejecutar(comando)
}
