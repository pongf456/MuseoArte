// Adaptadores de inventario: implementaciones de infraestructura de los puertos.
export {
  consultarObras,
  consultarObrasEnTransito,
  obtenerDetalleObra,
} from "./consulta-obras"
export {
  actualizarUbicacion,
  consultarUbicaciones,
  eliminarUbicacion,
  registrarUbicacion,
} from "./gestion-ubicaciones"
export {
  actualizarObra,
  eliminarObra,
  registrarObra,
  reubicarObra,
} from "./gestion-obras"
export { RepositorioObrasDrizzle } from "./repositorio-obras-drizzle"
export { RepositorioUbicacionesDrizzle } from "./repositorio-ubicaciones-drizzle"
