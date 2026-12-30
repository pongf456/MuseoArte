// Aplicación de inventario: casos de uso y servicios.
export type {
  ErroresValidacionObra,
  ErroresValidacionUbicacion,
  ObraDetalleDTO,
  ObraResumenDTO,
  ResultadoActualizacionUbicacion,
  ResultadoEliminacionUbicacion,
  ResultadoRegistroObra,
  ResultadoRegistroUbicacion,
  UbicacionDTO,
} from "./dto"
export {
  aObraDetalleDTO,
  aObraResumenDTO,
  aUbicacionDTO,
  ordenarObrasDTO,
  ordenarUbicacionesDTO,
} from "./dto"
export type { DatosObraFormulario } from "./esquema-obra"
export {
  erroresValidacionObra,
  esquemaNuevaObra,
} from "./esquema-obra"
export type { DatosUbicacionFormulario } from "./esquema-ubicacion"
export {
  erroresValidacionUbicacion,
  esquemaUbicacion,
} from "./esquema-ubicacion"
export type { DependenciasServicioActualizarUbicacion } from "./servicio-actualizar-ubicacion"
export { ServicioActualizarUbicacion } from "./servicio-actualizar-ubicacion"
export type { DependenciasServicioConsultarDetalleObra } from "./servicio-consultar-detalle-obra"
export { ServicioConsultarDetalleObra } from "./servicio-consultar-detalle-obra"
export type { DependenciasServicioConsultarObras } from "./servicio-consultar-obras"
export { ServicioConsultarObras } from "./servicio-consultar-obras"
export type { DependenciasServicioConsultarUbicaciones } from "./servicio-consultar-ubicaciones"
export { ServicioConsultarUbicaciones } from "./servicio-consultar-ubicaciones"
export type { DependenciasServicioEliminarUbicacion } from "./servicio-eliminar-ubicacion"
export { ServicioEliminarUbicacion } from "./servicio-eliminar-ubicacion"
export type { DependenciasServicioRegistrarObra } from "./servicio-registrar-obra"
export { ServicioRegistrarObra } from "./servicio-registrar-obra"
export type { DependenciasServicioRegistrarUbicacion } from "./servicio-registrar-ubicacion"
export { ServicioRegistrarUbicacion } from "./servicio-registrar-ubicacion"
