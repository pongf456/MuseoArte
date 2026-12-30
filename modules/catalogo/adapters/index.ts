// Adaptadores de catalogo: implementaciones de infraestructura de los puertos.
export { RepositorioExposicionesDrizzle } from "./repositorio-exposiciones-drizzle"
export {
  obtenerCatalogoExposiciones,
  obtenerDetalleExposicion,
  obtenerExposicionesDestacadas,
} from "./consulta-exposiciones"
export {
  actualizarExposicion,
  asignarObrasExposicion,
  consultarExposicionesGestion,
  desasignarObraExposicion,
  eliminarExposicion,
  obtenerDetalleExposicionGestion,
  registrarExposicion,
} from "./gestion-exposiciones"
