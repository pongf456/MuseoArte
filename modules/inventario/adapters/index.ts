// Adaptadores de inventario: implementaciones de infraestructura de los puertos.
export { consultarObras, obtenerDetalleObra } from "./consulta-obras"
export {
  actualizarUbicacion,
  consultarUbicaciones,
  eliminarUbicacion,
  registrarUbicacion,
} from "./gestion-ubicaciones"
export { RepositorioObrasDrizzle } from "./repositorio-obras-drizzle"
export { RepositorioUbicacionesDrizzle } from "./repositorio-ubicaciones-drizzle"
