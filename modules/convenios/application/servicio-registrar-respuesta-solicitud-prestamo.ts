import {
  MENSAJE_CONVENIO_NO_ENCONTRADO,
  formatearMensajeConvenioNoSolicitado,
  obtenerTransicionRespuestaPrestamo,
} from "../domain/prestamo"
import type { RegistrarRespuestaSolicitudPrestamo } from "../ports/in/registrar-respuesta-solicitud-prestamo"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import type { ResultadoRespuestaPrestamo } from "./dto"
import {
  erroresValidacionRespuestaPrestamo,
  esquemaRespuestaSolicitudPrestamo,
} from "./esquema-respuesta-solicitud-prestamo"

export interface DependenciasServicioRegistrarRespuestaSolicitudPrestamo {
  repositorioConvenios: RepositorioConvenios
}

export class ServicioRegistrarRespuestaSolicitudPrestamo
  implements RegistrarRespuestaSolicitudPrestamo
{
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarRespuestaSolicitudPrestamo,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRespuestaPrestamo> {
    const parseo = esquemaRespuestaSolicitudPrestamo.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la respuesta de la solicitud de préstamo.",
        errores: erroresValidacionRespuestaPrestamo(parseo.error),
      }
    }

    const { loanAgreementId, respuesta } = parseo.data
    const resultado =
      await this.dependencias.repositorioConvenios.registrarRespuesta(
        loanAgreementId,
        respuesta,
      )

    if (resultado.estado === "actualizado") {
      const transicion = obtenerTransicionRespuestaPrestamo(respuesta)
      return {
        ok: true,
        convenioId: resultado.convenio.id,
        estado: transicion.estadoConvenio,
        estadoItems: transicion.estadoItems,
      }
    }
    if (resultado.estado === "no_encontrado") {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_CONVENIO_NO_ENCONTRADO,
      }
    }
    return {
      ok: false,
      codigo: "estado_invalido",
      mensaje: formatearMensajeConvenioNoSolicitado(resultado.estadoActual),
    }
  }
}
