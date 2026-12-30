// Aplicación de catalogo: casos de uso y servicios.
export type { DependenciasConsultarDetalleExposicion } from "./consultar-detalle-exposicion"
export { consultarDetalleExposicion } from "./consultar-detalle-exposicion"
export type {
  DetalleExposicionGestionDTO,
  ErroresValidacionExposicion,
  ExposicionDTO,
  ObraAsignadaDTO,
  ResultadoActualizacionExposicion,
  ResultadoAsignarObrasExposicion,
  ResultadoDesasignarObraExposicion,
  ResultadoEliminacionExposicion,
  ResultadoRegistroExposicion,
} from "./dto"
export {
  aExposicionDTO,
  aObraAsignadaDTO,
  ordenarExposicionesDTO,
} from "./dto"
export type { DatosExposicionFormulario } from "./esquema-exposicion"
export {
  aDatosExposicion,
  erroresValidacionExposicion,
  esquemaExposicion,
} from "./esquema-exposicion"
export type { DependenciasListarExposiciones } from "./listar-exposiciones"
export { listarExposiciones } from "./listar-exposiciones"
export type { DependenciasListarExposicionesDestacadas } from "./listar-exposiciones-destacadas"
export { listarExposicionesDestacadas } from "./listar-exposiciones-destacadas"
export type { DependenciasServicioActualizarExposicion } from "./servicio-actualizar-exposicion"
export { ServicioActualizarExposicion } from "./servicio-actualizar-exposicion"
export type { DependenciasServicioAsignarObrasExposicion } from "./servicio-asignar-obras-exposicion"
export { ServicioAsignarObrasExposicion } from "./servicio-asignar-obras-exposicion"
export type { DependenciasServicioConsultarDetalleExposicionGestion } from "./servicio-consultar-detalle-exposicion-gestion"
export { ServicioConsultarDetalleExposicionGestion } from "./servicio-consultar-detalle-exposicion-gestion"
export type { DependenciasServicioConsultarExposicionesGestion } from "./servicio-consultar-exposiciones-gestion"
export { ServicioConsultarExposicionesGestion } from "./servicio-consultar-exposiciones-gestion"
export type { DependenciasServicioDesasignarObraExposicion } from "./servicio-desasignar-obra-exposicion"
export { ServicioDesasignarObraExposicion } from "./servicio-desasignar-obra-exposicion"
export type { DependenciasServicioEliminarExposicion } from "./servicio-eliminar-exposicion"
export { ServicioEliminarExposicion } from "./servicio-eliminar-exposicion"
export type { DependenciasServicioRegistrarExposicion } from "./servicio-registrar-exposicion"
export { ServicioRegistrarExposicion } from "./servicio-registrar-exposicion"
