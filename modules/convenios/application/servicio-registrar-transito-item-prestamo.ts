import {
  MENSAJE_CONVENIO_NO_FORMALIZADO,
  MENSAJE_ITEM_NO_SOLICITADO,
  MENSAJE_ITEM_PRESTAMO_INVALIDO,
  MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
} from "../domain/prestamo"
import type { RegistrarTransitoItemPrestamo } from "../ports/in/registrar-transito-item-prestamo"
import type { RepositorioPrestamos } from "../ports/out/repositorio-prestamos"
import type { ResultadoRegistroTransitoItemPrestamo } from "./dto"
import { esquemaTransitoItemPrestamo } from "./esquema-transito-item-prestamo"

export interface DependenciasServicioRegistrarTransitoItemPrestamo {
  repositorioPrestamos: RepositorioPrestamos
}

export class ServicioRegistrarTransitoItemPrestamo
  implements RegistrarTransitoItemPrestamo
{
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarTransitoItemPrestamo,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroTransitoItemPrestamo> {
    const parseo = esquemaTransitoItemPrestamo.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: MENSAJE_ITEM_PRESTAMO_INVALIDO,
      }
    }

    const { loanAgreementId, artworkId } = parseo.data
    const resultado =
      await this.dependencias.repositorioPrestamos.marcarItemEnTransito(
        loanAgreementId,
        artworkId,
      )

    if (resultado.estado === "actualizado") {
      return { ok: true, loanAgreementId, artworkId }
    }
    if (resultado.estado === "no_encontrado") {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
      }
    }
    if (resultado.estado === "convenio_no_formalizado") {
      return {
        ok: false,
        codigo: "convenio_no_formalizado",
        mensaje: MENSAJE_CONVENIO_NO_FORMALIZADO,
      }
    }
    return {
      ok: false,
      codigo: "item_no_solicitado",
      mensaje: MENSAJE_ITEM_NO_SOLICITADO,
    }
  }
}
