// Adaptadores de convenios: implementaciones de infraestructura de los puertos.
export {
  cerrarConvenio,
  consultarConvenios,
  formalizarConvenio,
  obtenerDetalleConvenio,
  registrarRespuestaSolicitudPrestamo,
  solicitarPrestamo,
} from "./gestion-convenios"
export {
  actualizarMuseoExterno,
  consultarMuseosExternos,
  eliminarMuseoExterno,
  registrarMuseoExterno,
} from "./gestion-museos-externos"
export {
  consultarItemsPendientesTransito,
  gestionarItemPrestamo,
  registrarTransitoItemPrestamo,
} from "./gestion-prestamos"
export { RepositorioConveniosDrizzle } from "./repositorio-convenios-drizzle"
export { RepositorioMuseosExternosDrizzle } from "./repositorio-museos-externos-drizzle"
export { RepositorioPrestamosDrizzle } from "./repositorio-prestamos-drizzle"
