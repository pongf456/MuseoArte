import { and, asc, eq, inArray } from "drizzle-orm"
import {
  artworks,
  exhibitions,
  externalMuseums,
  loanAgreements,
  loanItems,
} from "@/database/schema"
import {
  ESTADOS_CONVENIO,
  ESTADOS_ITEM_PRESTAMO,
  ESTADO_CONVENIO_FORMALIZADO,
  ESTADO_ITEM_PRESTAMO_DEVUELTO,
  ESTADO_ITEM_PRESTAMO_EN_TRANSITO,
  ESTADO_ITEM_PRESTAMO_RECIBIDO,
  ESTADO_ITEM_PRESTAMO_SOLICITADO,
  ESTADO_ITEM_PRESTAMO_VERIFICADO,
  esFechaDevolucionValida,
  puedeDevolverItem,
  puedeRegistrarRecepcionItem,
  puedeVerificarItem,
  type AccionItemPrestamo,
  type EstadoConvenio,
  type EstadoItemPrestamo,
  type ItemPrestamoPendienteTransito,
} from "../domain/prestamo"
import type {
  RepositorioPrestamos,
  ResultadoGestionItemPrestamoRepositorio,
  ResultadoTransitoItemPrestamoRepositorio,
} from "../ports/out/repositorio-prestamos"
import { obtenerDb } from "./cliente-drizzle"

function aEstadoConvenio(valor: string): EstadoConvenio {
  if (!(ESTADOS_CONVENIO as readonly string[]).includes(valor)) {
    throw new Error(`Estado de convenio inválido en la base de datos: ${valor}`)
  }
  return valor as EstadoConvenio
}

function aEstadoItemPrestamo(valor: string): EstadoItemPrestamo {
  if (!(ESTADOS_ITEM_PRESTAMO as readonly string[]).includes(valor)) {
    throw new Error(
      `Estado de ítem de préstamo inválido en la base de datos: ${valor}`,
    )
  }
  return valor as EstadoItemPrestamo
}

function aFechaISO(valor: Date | string | null | undefined): string | null {
  if (valor === null || valor === undefined) return null
  return valor instanceof Date ? valor.toISOString() : valor
}

export class RepositorioPrestamosDrizzle implements RepositorioPrestamos {
  async listarItemsPendientesTransito(): Promise<
    ItemPrestamoPendienteTransito[]
  > {
    return obtenerDb()
      .select({
        loanAgreementId: loanAgreements.id,
        artworkId: loanItems.artworkId,
        artworkName: artworks.name,
        artworkAuthor: artworks.author,
        externalMuseumName: externalMuseums.name,
        exhibitionTitle: exhibitions.title,
        startDate: loanAgreements.startDate,
        endDate: loanAgreements.endDate,
      })
      .from(loanItems)
      .innerJoin(
        loanAgreements,
        eq(loanItems.loanAgreementId, loanAgreements.id),
      )
      .innerJoin(artworks, eq(loanItems.artworkId, artworks.id))
      .innerJoin(
        externalMuseums,
        eq(loanAgreements.externalMuseumId, externalMuseums.id),
      )
      .innerJoin(
        exhibitions,
        eq(loanAgreements.exhibitionId, exhibitions.id),
      )
      .where(
        and(
          eq(loanAgreements.status, ESTADO_CONVENIO_FORMALIZADO),
          eq(loanItems.status, ESTADO_ITEM_PRESTAMO_SOLICITADO),
        ),
      )
      .orderBy(
        asc(loanAgreements.id),
        asc(artworks.name),
        asc(loanItems.artworkId),
      )
  }

  async marcarItemEnTransito(
    loanAgreementId: number,
    artworkId: number,
  ): Promise<ResultadoTransitoItemPrestamoRepositorio> {
    return obtenerDb().transaction(async (tx) => {
      const [fila] = await tx
        .select({
          agreementStatus: loanAgreements.status,
          itemStatus: loanItems.status,
        })
        .from(loanItems)
        .innerJoin(
          loanAgreements,
          eq(loanItems.loanAgreementId, loanAgreements.id),
        )
        .where(
          and(
            eq(loanItems.loanAgreementId, loanAgreementId),
            eq(loanItems.artworkId, artworkId),
          ),
        )
        .limit(1)
        .for("update")

      if (!fila) return { estado: "no_encontrado" }
      if (fila.agreementStatus !== ESTADO_CONVENIO_FORMALIZADO) {
        return { estado: "convenio_no_formalizado" }
      }
      if (fila.itemStatus !== ESTADO_ITEM_PRESTAMO_SOLICITADO) {
        return { estado: "item_no_solicitado" }
      }

      const [actualizado] = await tx
        .update(loanItems)
        .set({ status: ESTADO_ITEM_PRESTAMO_EN_TRANSITO })
        .where(
          and(
            eq(loanItems.loanAgreementId, loanAgreementId),
            eq(loanItems.artworkId, artworkId),
            eq(loanItems.status, ESTADO_ITEM_PRESTAMO_SOLICITADO),
          ),
        )
        .returning({ artworkId: loanItems.artworkId })
      return actualizado
        ? { estado: "actualizado" }
        : { estado: "item_no_solicitado" }
    })
  }

  async gestionarItemPrestamo(
    loanAgreementId: number,
    artworkId: number,
    accion: AccionItemPrestamo,
  ): Promise<ResultadoGestionItemPrestamoRepositorio> {
    return obtenerDb().transaction(async (tx) => {
      const [fila] = await tx
        .select({
          agreementStatus: loanAgreements.status,
          itemStatus: loanItems.status,
          receivedAt: loanItems.receivedAt,
        })
        .from(loanItems)
        .innerJoin(
          loanAgreements,
          eq(loanItems.loanAgreementId, loanAgreements.id),
        )
        .where(
          and(
            eq(loanItems.loanAgreementId, loanAgreementId),
            eq(loanItems.artworkId, artworkId),
          ),
        )
        .limit(1)
        .for("update")

      if (!fila) return { estado: "no_encontrado" }

      const estadoConvenio = aEstadoConvenio(fila.agreementStatus)
      const estadoItem = aEstadoItemPrestamo(fila.itemStatus)
      if (estadoConvenio !== ESTADO_CONVENIO_FORMALIZADO) {
        return { estado: "convenio_no_formalizado", estadoConvenio }
      }

      let cambios: {
        status: EstadoItemPrestamo
        receivedAt?: Date
        returnedAt?: Date | null
      }
      let estadosOrigen: EstadoItemPrestamo[]

      if (accion === "recepcion") {
        if (!puedeRegistrarRecepcionItem(estadoConvenio, estadoItem)) {
          return { estado: "item_estado_invalido", estadoItem }
        }
        cambios = {
          status: ESTADO_ITEM_PRESTAMO_RECIBIDO,
          receivedAt: new Date(),
          returnedAt: null,
        }
        estadosOrigen = [
          ESTADO_ITEM_PRESTAMO_SOLICITADO,
          ESTADO_ITEM_PRESTAMO_EN_TRANSITO,
        ]
      } else if (accion === "verificacion") {
        if (!puedeVerificarItem(estadoConvenio, estadoItem)) {
          return { estado: "item_estado_invalido", estadoItem }
        }
        cambios = { status: ESTADO_ITEM_PRESTAMO_VERIFICADO }
        estadosOrigen = [ESTADO_ITEM_PRESTAMO_RECIBIDO]
      } else {
        if (!puedeDevolverItem(estadoConvenio, estadoItem, fila.receivedAt)) {
          if (
            estadoItem === ESTADO_ITEM_PRESTAMO_RECIBIDO ||
            estadoItem === ESTADO_ITEM_PRESTAMO_VERIFICADO
          ) {
            return { estado: "item_sin_recepcion" }
          }
          return { estado: "item_estado_invalido", estadoItem }
        }
        const recibidoEn =
          fila.receivedAt instanceof Date
            ? fila.receivedAt
            : new Date(String(fila.receivedAt))
        const devolucionEn = new Date()
        if (!esFechaDevolucionValida(devolucionEn, recibidoEn)) {
          return { estado: "fechas_invalidas" }
        }
        cambios = {
          status: ESTADO_ITEM_PRESTAMO_DEVUELTO,
          returnedAt: devolucionEn,
        }
        estadosOrigen = [
          ESTADO_ITEM_PRESTAMO_RECIBIDO,
          ESTADO_ITEM_PRESTAMO_VERIFICADO,
        ]
      }

      const [actualizado] = await tx
        .update(loanItems)
        .set(cambios)
        .where(
          and(
            eq(loanItems.loanAgreementId, loanAgreementId),
            eq(loanItems.artworkId, artworkId),
            inArray(loanItems.status, estadosOrigen),
          ),
        )
        .returning({
          receivedAt: loanItems.receivedAt,
          returnedAt: loanItems.returnedAt,
        })

      if (!actualizado) {
        const [vigente] = await tx
          .select({ status: loanItems.status })
          .from(loanItems)
          .where(
            and(
              eq(loanItems.loanAgreementId, loanAgreementId),
              eq(loanItems.artworkId, artworkId),
            ),
          )
          .limit(1)
        if (!vigente) return { estado: "no_encontrado" }
        return {
          estado: "item_estado_invalido",
          estadoItem: aEstadoItemPrestamo(vigente.status),
        }
      }

      const receivedAt = aFechaISO(actualizado.receivedAt)
      if (!receivedAt) {
        throw new Error(
          "No se pudo registrar la fecha de recepción del ítem de préstamo",
        )
      }
      const returnedAt = aFechaISO(actualizado.returnedAt)
      if (accion === "devolucion" && !returnedAt) {
        throw new Error(
          "No se pudo registrar la fecha de devolución del ítem de préstamo",
        )
      }
      return { estado: "actualizado", receivedAt, returnedAt }
    })
  }
}
