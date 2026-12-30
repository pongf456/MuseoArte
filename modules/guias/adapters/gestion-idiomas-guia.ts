import type {
  DatosIdiomasGuiaDTO,
  ResultadoAgregarIdiomaGuia,
  ResultadoEliminarIdiomaGuia,
} from "../application/dto"
import { ServicioAgregarIdiomaGuia } from "../application/servicio-agregar-idioma-guia"
import { ServicioConsultarIdiomasGuia } from "../application/servicio-consultar-idiomas-guia"
import { ServicioEliminarIdiomaGuia } from "../application/servicio-eliminar-idioma-guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { RepositorioGuiasDrizzle } from "./repositorio-guias-drizzle"

// Composición de adaptadores reales para la pantalla «Mis idiomas» del guía.
const repositorioGuias: RepositorioGuias = new RepositorioGuiasDrizzle()

export function consultarIdiomasGuia(
  usuarioId: number,
): Promise<DatosIdiomasGuiaDTO> {
  return new ServicioConsultarIdiomasGuia({ repositorioGuias }).ejecutar(
    usuarioId,
  )
}

export function agregarIdiomaGuia(
  usuarioId: number,
  comando: unknown,
): Promise<ResultadoAgregarIdiomaGuia> {
  return new ServicioAgregarIdiomaGuia({ repositorioGuias }).ejecutar(
    usuarioId,
    comando,
  )
}

export function eliminarIdiomaGuia(
  usuarioId: number,
  comando: unknown,
): Promise<ResultadoEliminarIdiomaGuia> {
  return new ServicioEliminarIdiomaGuia({ repositorioGuias }).ejecutar(
    usuarioId,
    comando,
  )
}
