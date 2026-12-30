import type {
  DatosGestionGuiasDTO,
  ResultadoAsignacionIdiomas,
  ResultadoRegistroGuia,
} from "../application/dto"
import { ServicioAsignarIdiomasGuia } from "../application/servicio-asignar-idiomas-guia"
import { ServicioConsultarGuias } from "../application/servicio-consultar-guias"
import { ServicioRegistrarGuia } from "../application/servicio-registrar-guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { RepositorioGuiasDrizzle } from "./repositorio-guias-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioGuias: RepositorioGuias = new RepositorioGuiasDrizzle()

export function consultarGuias(): Promise<DatosGestionGuiasDTO> {
  return new ServicioConsultarGuias({ repositorioGuias }).ejecutar()
}

export function registrarGuia(
  comando: unknown,
): Promise<ResultadoRegistroGuia> {
  return new ServicioRegistrarGuia({ repositorioGuias }).ejecutar(comando)
}

export function asignarIdiomasGuia(
  comando: unknown,
): Promise<ResultadoAsignacionIdiomas> {
  return new ServicioAsignarIdiomasGuia({ repositorioGuias }).ejecutar(
    comando,
  )
}
