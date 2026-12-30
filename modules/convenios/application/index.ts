// Aplicación de convenios: casos de uso y servicios.
export type {
  ConvenioDetalleDTO,
  ConvenioListadoDTO,
  ErroresValidacionCierrePrestamo,
  ErroresValidacionFormalizacionPrestamo,
  ErroresValidacionMuseoExterno,
  ErroresValidacionRespuestaPrestamo,
  ErroresValidacionSolicitudPrestamo,
  ItemPrestamoDetalleDTO,
  ItemPrestamoPendienteCierreDTO,
  ItemPrestamoPendienteDTO,
  MuseoExternoDTO,
  ResultadoActualizacionMuseoExterno,
  ResultadoCierrePrestamo,
  ResultadoEliminacionMuseoExterno,
  ResultadoFormalizacionPrestamo,
  ResultadoGestionItemPrestamo,
  ResultadoRegistroMuseoExterno,
  ResultadoRegistroTransitoItemPrestamo,
  ResultadoRespuestaPrestamo,
  ResultadoSolicitudPrestamo,
} from "./dto"
export {
  aConvenioDetalleDTO,
  aConvenioListadoDTO,
  aItemPrestamoDetalleDTO,
  aItemPrestamoPendienteCierreDTO,
  aItemPrestamoPendienteDTO,
  aMuseoExternoDTO,
  ordenarConveniosDTO,
  ordenarMuseosExternosDTO,
} from "./dto"
export type { DatosSolicitudPrestamoFormulario } from "./esquema-solicitud-prestamo"
export {
  erroresValidacionSolicitudPrestamo,
  esquemaSolicitudPrestamo,
} from "./esquema-solicitud-prestamo"
export type { DatosTransitoItemPrestamoFormulario } from "./esquema-transito-item-prestamo"
export { esquemaTransitoItemPrestamo } from "./esquema-transito-item-prestamo"
export type { DatosGestionItemPrestamo } from "./esquema-gestion-item-prestamo"
export { esquemaGestionItemPrestamo } from "./esquema-gestion-item-prestamo"
export type { DatosRespuestaSolicitudPrestamo } from "./esquema-respuesta-solicitud-prestamo"
export {
  erroresValidacionRespuestaPrestamo,
  esquemaRespuestaSolicitudPrestamo,
} from "./esquema-respuesta-solicitud-prestamo"
export type { DatosCierreConvenio } from "./esquema-cierre-convenio"
export {
  erroresValidacionCierrePrestamo,
  esquemaCierreConvenio,
} from "./esquema-cierre-convenio"
export type { DatosFormalizacionConvenio } from "./esquema-formalizacion-convenio"
export {
  erroresValidacionFormalizacionPrestamo,
  esquemaFormalizacionConvenio,
} from "./esquema-formalizacion-convenio"
export type { DatosMuseoExternoFormulario } from "./esquema-museo-externo"
export { esquemaMuseoExterno } from "./esquema-museo-externo"
export type { DependenciasServicioActualizarMuseoExterno } from "./servicio-actualizar-museo-externo"
export type { DependenciasServicioConsultarItemsPendientesTransito } from "./servicio-consultar-items-pendientes-transito"
export { ServicioConsultarItemsPendientesTransito } from "./servicio-consultar-items-pendientes-transito"
export type { DependenciasServicioConsultarConvenios } from "./servicio-consultar-convenios"
export { ServicioConsultarConvenios } from "./servicio-consultar-convenios"
export type { DependenciasServicioConsultarDetalleConvenio } from "./servicio-consultar-detalle-convenio"
export { ServicioConsultarDetalleConvenio } from "./servicio-consultar-detalle-convenio"
export type { DependenciasServicioSolicitarPrestamo } from "./servicio-solicitar-prestamo"
export { ServicioSolicitarPrestamo } from "./servicio-solicitar-prestamo"
export type { DependenciasServicioRegistrarTransitoItemPrestamo } from "./servicio-registrar-transito-item-prestamo"
export { ServicioRegistrarTransitoItemPrestamo } from "./servicio-registrar-transito-item-prestamo"
export type { DependenciasServicioGestionarItemPrestamo } from "./servicio-gestionar-item-prestamo"
export { ServicioGestionarItemPrestamo } from "./servicio-gestionar-item-prestamo"
export type { DependenciasServicioRegistrarRespuestaSolicitudPrestamo } from "./servicio-registrar-respuesta-solicitud-prestamo"
export { ServicioRegistrarRespuestaSolicitudPrestamo } from "./servicio-registrar-respuesta-solicitud-prestamo"
export type { DependenciasServicioCerrarConvenio } from "./servicio-cerrar-convenio"
export { ServicioCerrarConvenio } from "./servicio-cerrar-convenio"
export type { DependenciasServicioFormalizarConvenio } from "./servicio-formalizar-convenio"
export { ServicioFormalizarConvenio } from "./servicio-formalizar-convenio"
export { ServicioActualizarMuseoExterno } from "./servicio-actualizar-museo-externo"
export type { DependenciasServicioConsultarMuseosExternos } from "./servicio-consultar-museos-externos"
export { ServicioConsultarMuseosExternos } from "./servicio-consultar-museos-externos"
export type { DependenciasServicioEliminarMuseoExterno } from "./servicio-eliminar-museo-externo"
export { ServicioEliminarMuseoExterno } from "./servicio-eliminar-museo-externo"
export type { DependenciasServicioRegistrarMuseoExterno } from "./servicio-registrar-museo-externo"
export { ServicioRegistrarMuseoExterno } from "./servicio-registrar-museo-externo"
