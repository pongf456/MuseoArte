import {
  MENSAJE_CONVENIO_NO_ENCONTRADO,
  formatearMensajeConvenioNoFormalizadoCierre,
  formatearMensajeItemsPendientesCierre,
} from "../domain/prestamo"
import type { CerrarConvenio } from "../ports/in/cerrar-convenio"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import type { ResultadoCierrePrestamo } from "./dto"
import { aItemPrestamoPendienteCierreDTO } from "./dto"
import {
  erroresValidacionCierrePrestamo,
  esquemaCierreConvenio,
} from "./esquema-cierre-convenio"

export interface DependenciasServicioCerrarConvenio {
  repositorioConvenios: RepositorioConvenios
}

export class ServicioCerrarConvenio implements CerrarConvenio {
  constructor(private readonly dependencias: DependenciasServicioCerrarConvenio) {}

  async ejecutar(comando: unknown): Promise<ResultadoCierrePrestamo> {
    const parseo = esquemaCierreConvenio.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos del cierre del convenio.",
        errores: erroresValidacionCierrePrestamo(parseo.error),
      }
    }

    const { loanAgreementId } = parseo.data
    const resultado =
      await this.dependencias.repositorioConvenios.cerrarConvenio(
        loanAgreementId,
      )

    if (resultado.estado === "actualizado") {
      return {
        ok: true,
        convenioId: resultado.convenio.id,
        estado: resultado.convenio.status,
      }
    }
    if (resultado.estado === "no_encontrado") {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_CONVENIO_NO_ENCONTRADO,
      }
    }
    if (resultado.estado === "items_pendientes") {
      return {
        ok: false,
        codigo: "items_pendientes",
        mensaje: formatearMensajeItemsPendientesCierre(resultado.items),
        itemsPendientes: resultado.items.map(aItemPrestamoPendienteCierreDTO),
      }
    }
    return {
      ok: false,
      codigo: "estado_invalido",
      mensaje: formatearMensajeConvenioNoFormalizadoCierre(
        resultado.estadoActual,
      ),
    }
  }
}
