// Aplicación de convenios: casos de uso y servicios.
export type {
  ErroresValidacionMuseoExterno,
  MuseoExternoDTO,
  ResultadoActualizacionMuseoExterno,
  ResultadoEliminacionMuseoExterno,
  ResultadoRegistroMuseoExterno,
} from "./dto"
export {
  aMuseoExternoDTO,
  ordenarMuseosExternosDTO,
} from "./dto"
export type { DatosMuseoExternoFormulario } from "./esquema-museo-externo"
export { esquemaMuseoExterno } from "./esquema-museo-externo"
export type { DependenciasServicioActualizarMuseoExterno } from "./servicio-actualizar-museo-externo"
export { ServicioActualizarMuseoExterno } from "./servicio-actualizar-museo-externo"
export type { DependenciasServicioConsultarMuseosExternos } from "./servicio-consultar-museos-externos"
export { ServicioConsultarMuseosExternos } from "./servicio-consultar-museos-externos"
export type { DependenciasServicioEliminarMuseoExterno } from "./servicio-eliminar-museo-externo"
export { ServicioEliminarMuseoExterno } from "./servicio-eliminar-museo-externo"
export type { DependenciasServicioRegistrarMuseoExterno } from "./servicio-registrar-museo-externo"
export { ServicioRegistrarMuseoExterno } from "./servicio-registrar-museo-externo"
