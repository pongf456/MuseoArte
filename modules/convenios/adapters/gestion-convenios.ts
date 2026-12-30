import type {
  ConvenioDetalleDTO,
  ConvenioListadoDTO,
  ResultadoCierrePrestamo,
  ResultadoFormalizacionPrestamo,
  ResultadoRespuestaPrestamo,
  ResultadoSolicitudPrestamo,
} from "../application/dto"
import type { FiltrosConveniosEntrada } from "../domain/consulta-convenio"
import { ServicioCerrarConvenio } from "../application/servicio-cerrar-convenio"
import { ServicioConsultarConvenios } from "../application/servicio-consultar-convenios"
import { ServicioConsultarDetalleConvenio } from "../application/servicio-consultar-detalle-convenio"
import { ServicioFormalizarConvenio } from "../application/servicio-formalizar-convenio"
import { ServicioRegistrarRespuestaSolicitudPrestamo } from "../application/servicio-registrar-respuesta-solicitud-prestamo"
import { ServicioSolicitarPrestamo } from "../application/servicio-solicitar-prestamo"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import { RepositorioConveniosDrizzle } from "./repositorio-convenios-drizzle"

const repositorioConvenios: RepositorioConvenios =
  new RepositorioConveniosDrizzle()

export function consultarConvenios(
  filtros?: FiltrosConveniosEntrada,
): Promise<ConvenioListadoDTO[]> {
  return new ServicioConsultarConvenios({ repositorioConvenios }).ejecutar(
    filtros,
  )
}

export function obtenerDetalleConvenio(
  id: unknown,
): Promise<ConvenioDetalleDTO | null> {
  return new ServicioConsultarDetalleConvenio({
    repositorioConvenios,
  }).ejecutar(id)
}

export function solicitarPrestamo(
  comando: unknown,
): Promise<ResultadoSolicitudPrestamo> {
  return new ServicioSolicitarPrestamo({
    repositorioConvenios,
  }).ejecutar(comando)
}

export function registrarRespuestaSolicitudPrestamo(
  comando: unknown,
): Promise<ResultadoRespuestaPrestamo> {
  return new ServicioRegistrarRespuestaSolicitudPrestamo({
    repositorioConvenios,
  }).ejecutar(comando)
}

export function formalizarConvenio(
  comando: unknown,
): Promise<ResultadoFormalizacionPrestamo> {
  return new ServicioFormalizarConvenio({
    repositorioConvenios,
  }).ejecutar(comando)
}

export function cerrarConvenio(
  comando: unknown,
): Promise<ResultadoCierrePrestamo> {
  return new ServicioCerrarConvenio({
    repositorioConvenios,
  }).ejecutar(comando)
}
