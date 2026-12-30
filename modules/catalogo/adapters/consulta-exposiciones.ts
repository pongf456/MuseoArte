import { consultarDetalleExposicion } from "../application/consultar-detalle-exposicion"
import { listarExposiciones } from "../application/listar-exposiciones"
import { listarExposicionesDestacadas } from "../application/listar-exposiciones-destacadas"
import type {
  ExposicionCatalogo,
  ExposicionDetalle,
  FiltrosExposicionesEntrada,
} from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"
import { RepositorioExposicionesDrizzle } from "./repositorio-exposiciones-drizzle"

// Composición de adaptadores reales para componentes de servidor.
const repositorioExposiciones: RepositorioExposiciones =
  new RepositorioExposicionesDrizzle()

export function obtenerExposicionesDestacadas(
  hoy?: string,
): Promise<ExposicionCatalogo[]> {
  return listarExposicionesDestacadas({ repositorioExposiciones, hoy })
}

export function obtenerCatalogoExposiciones(
  filtros?: FiltrosExposicionesEntrada,
): Promise<ExposicionCatalogo[]> {
  return listarExposiciones({ repositorioExposiciones }, filtros)
}

export function obtenerDetalleExposicion(
  id: number,
): Promise<ExposicionDetalle | null> {
  return consultarDetalleExposicion({ repositorioExposiciones }, id)
}
