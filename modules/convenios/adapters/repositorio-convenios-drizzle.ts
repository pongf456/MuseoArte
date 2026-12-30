import { and, asc, eq, inArray, ne, or, sql, type SQL } from "drizzle-orm"
import {
  artworks,
  exhibitions,
  externalMuseums,
  loanAgreements,
  loanItems,
} from "@/database/schema"
import {
  normalizarTextoConvenio,
  type FiltrosConvenios,
} from "../domain/consulta-convenio"
import {
  ESTADOS_CONVENIO,
  ESTADOS_ITEM_PRESTAMO,
  ESTADO_CONVENIO_APROBADO,
  ESTADO_CONVENIO_CERRADO,
  ESTADO_CONVENIO_FORMALIZADO,
  ESTADO_CONVENIO_SOLICITADO,
  ESTADO_ITEM_PRESTAMO_DEVUELTO,
  ESTADO_ITEM_PRESTAMO_SOLICITADO,
  ErrorConvenioDuplicado,
  ErrorReferenciaPrestamoNoEncontrada,
  obtenerTransicionRespuestaPrestamo,
  puedeCerrarConvenio,
  puedeFormalizarConvenio,
  puedeResponderSolicitudPrestamo,
  type ConvenioDetalle,
  type ConvenioListado,
  type ConvenioPrestamo,
  type DatosSolicitudPrestamo,
  type EstadoConvenio,
  type EstadoItemPrestamo,
  type ItemPrestamoDetalle,
  type ItemPrestamoPendienteCierre,
  type ObraSolicitudPrestamo,
  type ReferenciaExposicionConvenio,
  type RespuestaSolicitudPrestamo,
} from "../domain/prestamo"
import type {
  RepositorioConvenios,
  ResultadoCierreConvenioRepositorio,
  ResultadoFormalizacionConvenioRepositorio,
  ResultadoRespuestaPrestamoRepositorio,
} from "../ports/out/repositorio-convenios"
import { codigoErrorPostgres, obtenerDb } from "./cliente-drizzle"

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

function aFechaISO(valor: Date | string | null): string | null {
  if (valor === null) return null
  return valor instanceof Date ? valor.toISOString() : valor
}

type FilaConvenio = {
  id: number
  status: string
  startDate: string
  endDate: string
  externalMuseumId: number
  externalMuseumName: string
  exhibitionId: number
  exhibitionTitle: string
  exhibitionType: string
}

function aConvenioListado(fila: FilaConvenio): ConvenioListado {
  return {
    id: fila.id,
    status: aEstadoConvenio(fila.status),
    startDate: fila.startDate,
    endDate: fila.endDate,
    externalMuseum: { id: fila.externalMuseumId, name: fila.externalMuseumName },
    exhibition: {
      id: fila.exhibitionId,
      title: fila.exhibitionTitle,
      type: fila.exhibitionType,
    },
  }
}

function escaparPatronIlike(texto: string): string {
  return texto.replace(/[\\%_]/g, "\\$&")
}

// Traduce tildes y mayúsculas acentuadas a ASCII minúscula para búsquedas normalizadas.
const LETRAS_ACENTUADAS = "ÁÉÍÓÚÜÑáéíóúüñ"
const LETRAS_NORMALIZADAS = "aeiouunaeiouun"

function condicionBusquedaConvenio(termino: string): SQL | undefined {
  const texto = normalizarTextoConvenio(termino)
  if (texto.length === 0) return undefined
  const patron = `%${escaparPatronIlike(texto)}%`
  return or(
    sql`translate(${externalMuseums.name}, ${LETRAS_ACENTUADAS}, ${LETRAS_NORMALIZADAS}) ILIKE ${patron}`,
    sql`translate(${exhibitions.title}, ${LETRAS_ACENTUADAS}, ${LETRAS_NORMALIZADAS}) ILIKE ${patron}`,
    sql`CAST(${loanAgreements.id} AS TEXT) ILIKE ${patron}`,
  )
}

export class RepositorioConveniosDrizzle implements RepositorioConvenios {
  async listar(filtros: FiltrosConvenios = {}): Promise<ConvenioListado[]> {
    const condiciones: SQL[] = []
    if (filtros.estado !== undefined) {
      condiciones.push(eq(loanAgreements.status, filtros.estado))
    }
    if (filtros.externalMuseumId !== undefined) {
      condiciones.push(
        eq(loanAgreements.externalMuseumId, filtros.externalMuseumId),
      )
    }
    if (filtros.exhibitionId !== undefined) {
      condiciones.push(eq(loanAgreements.exhibitionId, filtros.exhibitionId))
    }
    if (filtros.busqueda !== undefined) {
      const condicion = condicionBusquedaConvenio(filtros.busqueda)
      if (condicion) condiciones.push(condicion)
    }

    const filas = await obtenerDb()
      .select({
        id: loanAgreements.id,
        status: loanAgreements.status,
        startDate: loanAgreements.startDate,
        endDate: loanAgreements.endDate,
        externalMuseumId: externalMuseums.id,
        externalMuseumName: externalMuseums.name,
        exhibitionId: exhibitions.id,
        exhibitionTitle: exhibitions.title,
        exhibitionType: exhibitions.type,
      })
      .from(loanAgreements)
      .innerJoin(
        externalMuseums,
        eq(loanAgreements.externalMuseumId, externalMuseums.id),
      )
      .innerJoin(
        exhibitions,
        eq(loanAgreements.exhibitionId, exhibitions.id),
      )
      .where(condiciones.length > 0 ? and(...condiciones) : undefined)
      .orderBy(asc(loanAgreements.startDate), asc(loanAgreements.id))
    return filas.map(aConvenioListado)
  }

  async obtenerDetalle(id: number): Promise<ConvenioDetalle | null> {
    const db = obtenerDb()
    const [fila] = await db
      .select({
        id: loanAgreements.id,
        status: loanAgreements.status,
        startDate: loanAgreements.startDate,
        endDate: loanAgreements.endDate,
        signedAt: loanAgreements.signedAt,
        externalMuseumId: externalMuseums.id,
        externalMuseumName: externalMuseums.name,
        exhibitionId: exhibitions.id,
        exhibitionTitle: exhibitions.title,
        exhibitionType: exhibitions.type,
      })
      .from(loanAgreements)
      .innerJoin(
        externalMuseums,
        eq(loanAgreements.externalMuseumId, externalMuseums.id),
      )
      .innerJoin(
        exhibitions,
        eq(loanAgreements.exhibitionId, exhibitions.id),
      )
      .where(eq(loanAgreements.id, id))
      .limit(1)
    if (!fila) return null

    const filasItems = await db
      .select({
        artworkId: loanItems.artworkId,
        artworkName: artworks.name,
        artworkAuthor: artworks.author,
        status: loanItems.status,
        receivedAt: loanItems.receivedAt,
        returnedAt: loanItems.returnedAt,
      })
      .from(loanItems)
      .innerJoin(artworks, eq(loanItems.artworkId, artworks.id))
      .where(eq(loanItems.loanAgreementId, id))
      .orderBy(asc(artworks.name), asc(loanItems.artworkId))

    const items: ItemPrestamoDetalle[] = filasItems.map((item) => ({
      artworkId: item.artworkId,
      artworkName: item.artworkName,
      artworkAuthor: item.artworkAuthor,
      status: aEstadoItemPrestamo(item.status),
      receivedAt: aFechaISO(item.receivedAt),
      returnedAt: aFechaISO(item.returnedAt),
    }))

    return {
      ...aConvenioListado(fila),
      signedAt: fila.signedAt,
      items,
    }
  }

  async existeConvenio(
    exhibitionId: number,
    externalMuseumId: number,
  ): Promise<boolean> {
    const filas = await obtenerDb()
      .select({ id: loanAgreements.id })
      .from(loanAgreements)
      .where(
        and(
          eq(loanAgreements.exhibitionId, exhibitionId),
          eq(loanAgreements.externalMuseumId, externalMuseumId),
        ),
      )
      .limit(1)
    return filas.length > 0
  }

  async existeMuseoExterno(id: number): Promise<boolean> {
    const filas = await obtenerDb()
      .select({ id: externalMuseums.id })
      .from(externalMuseums)
      .where(eq(externalMuseums.id, id))
      .limit(1)
    return filas.length > 0
  }

  async obtenerExposicion(
    id: number,
  ): Promise<ReferenciaExposicionConvenio | null> {
    const [fila] = await obtenerDb()
      .select({
        id: exhibitions.id,
        title: exhibitions.title,
        type: exhibitions.type,
      })
      .from(exhibitions)
      .where(eq(exhibitions.id, id))
      .limit(1)
    return fila ?? null
  }

  async obtenerObras(
    artworkIds: readonly number[],
  ): Promise<ObraSolicitudPrestamo[]> {
    if (artworkIds.length === 0) return []
    return obtenerDb()
      .select({
        id: artworks.id,
        name: artworks.name,
        isOwned: artworks.isOwned,
        ownerMuseumId: artworks.ownerMuseumId,
      })
      .from(artworks)
      .where(inArray(artworks.id, [...artworkIds]))
      .orderBy(asc(artworks.id))
  }

  async crearSolicitud(
    datos: DatosSolicitudPrestamo,
  ): Promise<ConvenioPrestamo> {
    try {
      return await obtenerDb().transaction(async (tx) => {
        const [fila] = await tx
          .insert(loanAgreements)
          .values({
            externalMuseumId: datos.externalMuseumId,
            exhibitionId: datos.exhibitionId,
            status: ESTADO_CONVENIO_SOLICITADO,
            startDate: datos.startDate,
            endDate: datos.endDate,
            signedAt: null,
          })
          .returning({ id: loanAgreements.id })
        if (!fila) {
          throw new Error(
            "No se pudo registrar el convenio de préstamo en la base de datos",
          )
        }

        await tx.insert(loanItems).values(
          datos.artworkIds.map((artworkId) => ({
            loanAgreementId: fila.id,
            artworkId,
            status: ESTADO_ITEM_PRESTAMO_SOLICITADO,
            receivedAt: null,
            returnedAt: null,
          })),
        )

        return {
          id: fila.id,
          externalMuseumId: datos.externalMuseumId,
          exhibitionId: datos.exhibitionId,
          status: ESTADO_CONVENIO_SOLICITADO,
          startDate: datos.startDate,
          endDate: datos.endDate,
          signedAt: null,
        }
      })
    } catch (error) {
      const codigo = codigoErrorPostgres(error)
      if (codigo === "23505") throw new ErrorConvenioDuplicado()
      if (codigo === "23503") throw new ErrorReferenciaPrestamoNoEncontrada()
      throw error
    }
  }

  async registrarRespuesta(
    id: number,
    respuesta: RespuestaSolicitudPrestamo,
  ): Promise<ResultadoRespuestaPrestamoRepositorio> {
    const transicion = obtenerTransicionRespuestaPrestamo(respuesta)
    return obtenerDb().transaction(async (tx) => {
      const [fila] = await tx
        .select({
          id: loanAgreements.id,
          status: loanAgreements.status,
          externalMuseumId: loanAgreements.externalMuseumId,
          exhibitionId: loanAgreements.exhibitionId,
          startDate: loanAgreements.startDate,
          endDate: loanAgreements.endDate,
          signedAt: loanAgreements.signedAt,
        })
        .from(loanAgreements)
        .where(eq(loanAgreements.id, id))
        .limit(1)
        .for("update")

      if (!fila) return { estado: "no_encontrado" }

      const estadoActual = aEstadoConvenio(fila.status)
      if (!puedeResponderSolicitudPrestamo(estadoActual)) {
        return { estado: "estado_invalido", estadoActual }
      }

      const [actualizado] = await tx
        .update(loanAgreements)
        .set({ status: transicion.estadoConvenio })
        .where(
          and(
            eq(loanAgreements.id, id),
            eq(loanAgreements.status, ESTADO_CONVENIO_SOLICITADO),
          ),
        )
        .returning({ id: loanAgreements.id })

      if (!actualizado) {
        const [vigente] = await tx
          .select({ status: loanAgreements.status })
          .from(loanAgreements)
          .where(eq(loanAgreements.id, id))
          .limit(1)
        if (!vigente) return { estado: "no_encontrado" }
        return {
          estado: "estado_invalido",
          estadoActual: aEstadoConvenio(vigente.status),
        }
      }

      if (respuesta === "rejected") {
        await tx
          .update(loanItems)
          .set({ status: transicion.estadoItems })
          .where(eq(loanItems.loanAgreementId, id))
      }

      return {
        estado: "actualizado",
        convenio: {
          id: fila.id,
          externalMuseumId: fila.externalMuseumId,
          exhibitionId: fila.exhibitionId,
          status: transicion.estadoConvenio,
          startDate: fila.startDate,
          endDate: fila.endDate,
          signedAt: aFechaISO(fila.signedAt),
        },
      }
    })
  }

  async formalizarConvenio(
    id: number,
    signedAt: string,
  ): Promise<ResultadoFormalizacionConvenioRepositorio> {
    return obtenerDb().transaction(async (tx) => {
      const [fila] = await tx
        .select({
          id: loanAgreements.id,
          status: loanAgreements.status,
          externalMuseumId: loanAgreements.externalMuseumId,
          exhibitionId: loanAgreements.exhibitionId,
          startDate: loanAgreements.startDate,
          endDate: loanAgreements.endDate,
          signedAt: loanAgreements.signedAt,
        })
        .from(loanAgreements)
        .where(eq(loanAgreements.id, id))
        .limit(1)
        .for("update")

      if (!fila) return { estado: "no_encontrado" }

      const estadoActual = aEstadoConvenio(fila.status)
      if (!puedeFormalizarConvenio(estadoActual)) {
        return { estado: "estado_invalido", estadoActual }
      }

      const [actualizado] = await tx
        .update(loanAgreements)
        .set({ status: ESTADO_CONVENIO_FORMALIZADO, signedAt })
        .where(
          and(
            eq(loanAgreements.id, id),
            eq(loanAgreements.status, ESTADO_CONVENIO_APROBADO),
          ),
        )
        .returning({ id: loanAgreements.id })

      if (!actualizado) {
        const [vigente] = await tx
          .select({ status: loanAgreements.status })
          .from(loanAgreements)
          .where(eq(loanAgreements.id, id))
          .limit(1)
        if (!vigente) return { estado: "no_encontrado" }
        return {
          estado: "estado_invalido",
          estadoActual: aEstadoConvenio(vigente.status),
        }
      }

      return {
        estado: "actualizado",
        convenio: {
          id: fila.id,
          externalMuseumId: fila.externalMuseumId,
          exhibitionId: fila.exhibitionId,
          status: ESTADO_CONVENIO_FORMALIZADO,
          startDate: fila.startDate,
          endDate: fila.endDate,
          signedAt,
        },
      }
    })
  }

  async cerrarConvenio(
    id: number,
  ): Promise<ResultadoCierreConvenioRepositorio> {
    return obtenerDb().transaction(async (tx) => {
      const [fila] = await tx
        .select({
          id: loanAgreements.id,
          status: loanAgreements.status,
          externalMuseumId: loanAgreements.externalMuseumId,
          exhibitionId: loanAgreements.exhibitionId,
          startDate: loanAgreements.startDate,
          endDate: loanAgreements.endDate,
          signedAt: loanAgreements.signedAt,
        })
        .from(loanAgreements)
        .where(eq(loanAgreements.id, id))
        .limit(1)
        .for("update")

      if (!fila) return { estado: "no_encontrado" }

      const estadoActual = aEstadoConvenio(fila.status)
      if (!puedeCerrarConvenio(estadoActual)) {
        return { estado: "estado_invalido", estadoActual }
      }

      const pendientes = await tx
        .select({
          artworkId: loanItems.artworkId,
          artworkName: artworks.name,
          status: loanItems.status,
        })
        .from(loanItems)
        .innerJoin(artworks, eq(loanItems.artworkId, artworks.id))
        .where(
          and(
            eq(loanItems.loanAgreementId, id),
            ne(loanItems.status, ESTADO_ITEM_PRESTAMO_DEVUELTO),
          ),
        )
        .orderBy(asc(artworks.name), asc(loanItems.artworkId))

      if (pendientes.length > 0) {
        const items: ItemPrestamoPendienteCierre[] = pendientes.map((item) => ({
          artworkId: item.artworkId,
          artworkName: item.artworkName,
          status: aEstadoItemPrestamo(item.status),
        }))
        return { estado: "items_pendientes", items }
      }

      const [actualizado] = await tx
        .update(loanAgreements)
        .set({ status: ESTADO_CONVENIO_CERRADO })
        .where(
          and(
            eq(loanAgreements.id, id),
            eq(loanAgreements.status, ESTADO_CONVENIO_FORMALIZADO),
          ),
        )
        .returning({ id: loanAgreements.id })

      if (!actualizado) {
        const [vigente] = await tx
          .select({ status: loanAgreements.status })
          .from(loanAgreements)
          .where(eq(loanAgreements.id, id))
          .limit(1)
        if (!vigente) return { estado: "no_encontrado" }
        return {
          estado: "estado_invalido",
          estadoActual: aEstadoConvenio(vigente.status),
        }
      }

      return {
        estado: "actualizado",
        convenio: {
          id: fila.id,
          externalMuseumId: fila.externalMuseumId,
          exhibitionId: fila.exhibitionId,
          status: ESTADO_CONVENIO_CERRADO,
          startDate: fila.startDate,
          endDate: fila.endDate,
          signedAt: aFechaISO(fila.signedAt),
        },
      }
    })
  }
}
