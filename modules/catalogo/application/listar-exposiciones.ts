import {
  aExposicionCatalogo,
  compararExposicionesPorInicio,
  esExposicionValida,
  normalizarFiltrosExposiciones,
  type ExposicionCatalogo,
  type FiltrosExposicionesEntrada,
} from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"

export interface DependenciasListarExposiciones {
  repositorioExposiciones: RepositorioExposiciones
}

/**
 * Caso de uso del catálogo: todas las exposiciones válidas con filtros
 * opcionales por tipo y búsqueda parcial por título.
 */
export async function listarExposiciones(
  dependencias: DependenciasListarExposiciones,
  filtros?: FiltrosExposicionesEntrada,
): Promise<ExposicionCatalogo[]> {
  const filtrosNormalizados = normalizarFiltrosExposiciones(filtros)

  const exposiciones = await dependencias.repositorioExposiciones.listar(
    filtrosNormalizados,
  )

  return exposiciones
    .filter((exposicion) => esExposicionValida(exposicion))
    .sort(compararExposicionesPorInicio)
    .map(aExposicionCatalogo)
}
