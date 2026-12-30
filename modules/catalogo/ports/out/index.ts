// Puertos de salida de catalogo: interfaces hacia infraestructura (persistencia, servicios externos).
export type { RepositorioExposiciones } from "./repositorio-exposiciones"
export type {
  RepositorioGestionExposiciones,
  ResultadoEliminacionExposicionRepositorio,
} from "./repositorio-gestion-exposiciones"
export type {
  RepositorioObrasExposicion,
  ResultadoAsignacionObrasRepositorio,
  ResultadoDesasignacionObraRepositorio,
} from "./repositorio-obras-exposicion"
