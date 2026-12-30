import {
  MENSAJE_CONVENIO_NO_ENCONTRADO,
  formatearMensajeConvenioNoAprobado,
} from "../domain/prestamo"
import type { FormalizarConvenio } from "../ports/in/formalizar-convenio"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import type { ResultadoFormalizacionPrestamo } from "./dto"
import {
  erroresValidacionFormalizacionPrestamo,
  esquemaFormalizacionConvenio,
} from "./esquema-formalizacion-convenio"

export interface DependenciasServicioFormalizarConvenio {
  repositorioConvenios: RepositorioConvenios
}

export class ServicioFormalizarConvenio implements FormalizarConvenio {
  constructor(
    private readonly dependencias: DependenciasServicioFormalizarConvenio,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoFormalizacionPrestamo> {
    const parseo = esquemaFormalizacionConvenio.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la formalización del convenio.",
        errores: erroresValidacionFormalizacionPrestamo(parseo.error),
      }
    }

    const { loanAgreementId, signedAt } = parseo.data
    const resultado =
      await this.dependencias.repositorioConvenios.formalizarConvenio(
        loanAgreementId,
        signedAt,
      )

    if (resultado.estado === "actualizado") {
      return {
        ok: true,
        convenioId: resultado.convenio.id,
        estado: resultado.convenio.status,
        signedAt: resultado.convenio.signedAt ?? signedAt,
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
      mensaje: formatearMensajeConvenioNoAprobado(resultado.estadoActual),
    }
  }
}
