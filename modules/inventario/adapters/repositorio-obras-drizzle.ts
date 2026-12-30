import { and, asc, eq, inArray } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import {
  artworks,
  exhibitions,
  exhibitionsArtworks,
  externalMuseums,
  loanAgreements,
  loanItems,
  locations,
} from "@/database/schema"
import {
  ESTADOS_ITEM_PRESTAMO_OBRA_EN_TRANSITO,
  esTipoObra,
  type DatosNuevaObra,
  type EstadoConvenio,
  type EstadoItemPrestamo,
  type ExposicionObra,
  type ObraDetalle,
  type ObraEnTransito,
  type ObraInventario,
  type PrestamoObra,
  type TipoExposicionObra,
} from "../domain/obra"
import { esTipoUbicacion } from "../domain/ubicacion"
import type {
  RepositorioObras,
  ResultadoEliminacionObraRepositorio,
  ResultadoReubicacionObraRepositorio,
} from "../ports/out/repositorio-obras"
import { codigoErrorPostgres } from "./errores-postgres"

function crearDb() {
  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (!databaseUrl) {
    throw new Error(
      "Falta la variable de entorno DATABASE_URL: no se puede consultar la base de datos",
    )
  }
  return drizzle(databaseUrl)
}

type ClienteDb = ReturnType<typeof crearDb>

let cliente: ClienteDb | null = null

function obtenerDb(): ClienteDb {
  if (!cliente) cliente = crearDb()
  return cliente
}

const columnasObra = {
  id: artworks.id,
  name: artworks.name,
  author: artworks.author,
  type: artworks.type,
  artisticMovement: artworks.artisticMovement,
  creationYear: artworks.creationYear,
  conservationStatus: artworks.conservationStatus,
  displayDate: artworks.displayDate,
  insuredValue: artworks.insuredValue,
  isOwned: artworks.isOwned,
  locationId: artworks.locationId,
  locationName: locations.name,
  ownerMuseumId: artworks.ownerMuseumId,
  ownerMuseumName: externalMuseums.name,
}

type FilaObra = {
  id: number
  name: string
  author: string
  type: string
  artisticMovement: string
  creationYear: number
  conservationStatus: string
  displayDate: string | null
  insuredValue: string
  isOwned: boolean
  locationId: number
  locationName: string
  ownerMuseumId: number | null
  ownerMuseumName: string | null
}

function aObraInventario(fila: FilaObra): ObraInventario {
  if (!esTipoObra(fila.type)) {
    throw new Error(`Tipo de obra inválido en la base de datos: ${fila.type}`)
  }
  const insuredValue = Number(fila.insuredValue)
  if (!Number.isFinite(insuredValue)) {
    throw new Error(
      `Valor asegurado inválido en la base de datos para la obra ${fila.id}`,
    )
  }
  return {
    id: fila.id,
    name: fila.name,
    author: fila.author,
    type: fila.type,
    artisticMovement: fila.artisticMovement,
    creationYear: fila.creationYear,
    conservationStatus: fila.conservationStatus,
    displayDate: fila.displayDate,
    insuredValue,
    isOwned: fila.isOwned,
    location: { id: fila.locationId, name: fila.locationName },
    ownerMuseum:
      fila.ownerMuseumId !== null && fila.ownerMuseumName !== null
        ? { id: fila.ownerMuseumId, name: fila.ownerMuseumName }
        : null,
  }
}

function esTipoExposicionObra(valor: unknown): valor is TipoExposicionObra {
  return valor === "permanent" || valor === "temporary"
}

function aExposicionObra(fila: {
  id: number
  title: string
  type: string
  startDate: string | null
  endDate: string | null
}): ExposicionObra {
  if (!esTipoExposicionObra(fila.type)) {
    throw new Error(
      `Tipo de exposición inválido en la base de datos: ${fila.type}`,
    )
  }
  return {
    id: fila.id,
    title: fila.title,
    type: fila.type,
    startDate: fila.startDate,
    endDate: fila.endDate,
  }
}

function aFechaISO(valor: Date | string | null): string | null {
  if (valor === null) return null
  return valor instanceof Date ? valor.toISOString() : valor
}

export class RepositorioObrasDrizzle implements RepositorioObras {
  async listar(): Promise<ObraInventario[]> {
    const filas = await obtenerDb()
      .select(columnasObra)
      .from(artworks)
      .innerJoin(locations, eq(artworks.locationId, locations.id))
      .leftJoin(
        externalMuseums,
        eq(artworks.ownerMuseumId, externalMuseums.id),
      )
      .orderBy(asc(artworks.name), asc(artworks.id))
    return filas.map(aObraInventario)
  }

  async listarEnTransito(): Promise<ObraEnTransito[]> {
    const filas = await obtenerDb()
      .selectDistinct({
        id: artworks.id,
        name: artworks.name,
        author: artworks.author,
        locationId: locations.id,
        locationName: locations.name,
      })
      .from(loanItems)
      .innerJoin(artworks, eq(loanItems.artworkId, artworks.id))
      .innerJoin(locations, eq(artworks.locationId, locations.id))
      .where(
        inArray(loanItems.status, [...ESTADOS_ITEM_PRESTAMO_OBRA_EN_TRANSITO]),
      )
      .orderBy(asc(artworks.name), asc(artworks.id))
    return filas.map((fila) => ({
      id: fila.id,
      name: fila.name,
      author: fila.author,
      location: { id: fila.locationId, name: fila.locationName },
    }))
  }

  async existeUbicacion(id: number): Promise<boolean> {
    const filas = await obtenerDb()
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.id, id))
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

  async crear(datos: DatosNuevaObra): Promise<ObraInventario> {
    const db = obtenerDb()
    return db.transaction(async (tx) => {
      const [insercion] = await tx
        .insert(artworks)
        .values({
          locationId: datos.locationId,
          ownerMuseumId: datos.ownerMuseumId,
          name: datos.name,
          type: datos.type,
          author: datos.author,
          conservationStatus: datos.conservationStatus,
          creationYear: datos.creationYear,
          displayDate: datos.displayDate,
          isOwned: datos.isOwned,
          insuredValue: datos.insuredValue.toFixed(2),
          artisticMovement: datos.artisticMovement,
        })
        .returning({ id: artworks.id })
      if (!insercion) {
        throw new Error("No se pudo registrar la obra en la base de datos")
      }

      const [fila] = await tx
        .select(columnasObra)
        .from(artworks)
        .innerJoin(locations, eq(artworks.locationId, locations.id))
        .leftJoin(
          externalMuseums,
          eq(artworks.ownerMuseumId, externalMuseums.id),
        )
        .where(eq(artworks.id, insercion.id))
        .limit(1)
      if (!fila) {
        throw new Error("No se pudo recuperar la obra registrada")
      }
      return aObraInventario(fila)
    })
  }

  async actualizar(
    id: number,
    datos: DatosNuevaObra,
  ): Promise<ObraInventario | null> {
    const db = obtenerDb()
    return db.transaction(async (tx) => {
      const [actualizacion] = await tx
        .update(artworks)
        .set({
          locationId: datos.locationId,
          ownerMuseumId: datos.ownerMuseumId,
          name: datos.name,
          type: datos.type,
          author: datos.author,
          conservationStatus: datos.conservationStatus,
          creationYear: datos.creationYear,
          displayDate: datos.displayDate,
          isOwned: datos.isOwned,
          insuredValue: datos.insuredValue.toFixed(2),
          artisticMovement: datos.artisticMovement,
        })
        .where(eq(artworks.id, id))
        .returning({ id: artworks.id })
      if (!actualizacion) return null

      const [fila] = await tx
        .select(columnasObra)
        .from(artworks)
        .innerJoin(locations, eq(artworks.locationId, locations.id))
        .leftJoin(
          externalMuseums,
          eq(artworks.ownerMuseumId, externalMuseums.id),
        )
        .where(eq(artworks.id, actualizacion.id))
        .limit(1)
      if (!fila) {
        throw new Error("No se pudo recuperar la obra actualizada")
      }
      return aObraInventario(fila)
    })
  }

  async eliminar(id: number): Promise<ResultadoEliminacionObraRepositorio> {
    try {
      const db = obtenerDb()
      return await db.transaction(
        async (tx): Promise<ResultadoEliminacionObraRepositorio> => {
          const filasExposiciones = await tx
            .select({ exhibitionId: exhibitionsArtworks.exhibitionId })
            .from(exhibitionsArtworks)
            .where(eq(exhibitionsArtworks.artworkId, id))
          const [fila] = await tx
            .delete(artworks)
            .where(eq(artworks.id, id))
            .returning({ id: artworks.id })
          if (!fila) return { estado: "no_encontrado" }
          return {
            estado: "eliminado",
            exposicionIds: filasExposiciones.map(
              (filaExposicion) => filaExposicion.exhibitionId,
            ),
          }
        },
      )
    } catch (error) {
      // `loan_items.artwork_id` tiene ON DELETE RESTRICT: Postgres rechaza el borrado.
      if (codigoErrorPostgres(error) === "23503") {
        return { estado: "referenciado" }
      }
      throw error
    }
  }

  async reubicarEnTransito(
    id: number,
    locationId: number,
  ): Promise<ResultadoReubicacionObraRepositorio> {
    const db = obtenerDb()
    return db.transaction(
      async (tx): Promise<ResultadoReubicacionObraRepositorio> => {
        const [obra] = await tx
          .select({ id: artworks.id })
          .from(artworks)
          .where(eq(artworks.id, id))
          .limit(1)
        if (!obra) return { estado: "obra_no_encontrada" }

        const [itemActivo] = await tx
          .select({ artworkId: loanItems.artworkId })
          .from(loanItems)
          .where(
            and(
              eq(loanItems.artworkId, id),
              inArray(loanItems.status, [
                ...ESTADOS_ITEM_PRESTAMO_OBRA_EN_TRANSITO,
              ]),
            ),
          )
          .limit(1)
        if (!itemActivo) return { estado: "no_en_transito" }

        const [ubicacion] = await tx
          .select({ id: locations.id, type: locations.type })
          .from(locations)
          .where(eq(locations.id, locationId))
          .limit(1)
        if (!ubicacion || !esTipoUbicacion(ubicacion.type)) {
          return { estado: "ubicacion_no_encontrada" }
        }

        const [actualizacion] = await tx
          .update(artworks)
          .set({ locationId })
          .where(eq(artworks.id, id))
          .returning({ id: artworks.id })
        if (!actualizacion) return { estado: "obra_no_encontrada" }

        const [fila] = await tx
          .select(columnasObra)
          .from(artworks)
          .innerJoin(locations, eq(artworks.locationId, locations.id))
          .leftJoin(
            externalMuseums,
            eq(artworks.ownerMuseumId, externalMuseums.id),
          )
          .where(eq(artworks.id, id))
          .limit(1)
        if (!fila) {
          throw new Error("No se pudo recuperar la obra reubicada")
        }
        return { estado: "reubicada", obra: aObraInventario(fila) }
      },
    )
  }

  async obtenerPorId(id: number): Promise<ObraDetalle | null> {
    const db = obtenerDb()
    const [fila] = await db
      .select(columnasObra)
      .from(artworks)
      .innerJoin(locations, eq(artworks.locationId, locations.id))
      .leftJoin(
        externalMuseums,
        eq(artworks.ownerMuseumId, externalMuseums.id),
      )
      .where(eq(artworks.id, id))
      .limit(1)

    if (!fila) return null
    const obra = aObraInventario(fila)

    const filasExposiciones = await db
      .select({
        id: exhibitions.id,
        title: exhibitions.title,
        type: exhibitions.type,
        startDate: exhibitions.startDate,
        endDate: exhibitions.endDate,
      })
      .from(exhibitionsArtworks)
      .innerJoin(
        exhibitions,
        eq(exhibitionsArtworks.exhibitionId, exhibitions.id),
      )
      .where(eq(exhibitionsArtworks.artworkId, id))
      .orderBy(asc(exhibitions.title), asc(exhibitions.id))

    const filasPrestamos = await db
      .select({
        agreementId: loanAgreements.id,
        agreementStatus: loanAgreements.status,
        startDate: loanAgreements.startDate,
        endDate: loanAgreements.endDate,
        signedAt: loanAgreements.signedAt,
        itemStatus: loanItems.status,
        receivedAt: loanItems.receivedAt,
        returnedAt: loanItems.returnedAt,
        externalMuseumId: externalMuseums.id,
        externalMuseumName: externalMuseums.name,
        exhibitionId: exhibitions.id,
        exhibitionTitle: exhibitions.title,
      })
      .from(loanItems)
      .innerJoin(
        loanAgreements,
        eq(loanItems.loanAgreementId, loanAgreements.id),
      )
      .innerJoin(
        externalMuseums,
        eq(loanAgreements.externalMuseumId, externalMuseums.id),
      )
      .innerJoin(
        exhibitions,
        eq(loanAgreements.exhibitionId, exhibitions.id),
      )
      .where(eq(loanItems.artworkId, id))
      .orderBy(asc(loanAgreements.id))

    const prestamos: PrestamoObra[] = filasPrestamos.map((filaPrestamo) => ({
      agreementId: filaPrestamo.agreementId,
      agreementStatus: filaPrestamo.agreementStatus as EstadoConvenio,
      startDate: filaPrestamo.startDate,
      endDate: filaPrestamo.endDate,
      signedAt: filaPrestamo.signedAt,
      itemStatus: filaPrestamo.itemStatus as EstadoItemPrestamo,
      receivedAt: aFechaISO(filaPrestamo.receivedAt),
      returnedAt: aFechaISO(filaPrestamo.returnedAt),
      externalMuseum: {
        id: filaPrestamo.externalMuseumId,
        name: filaPrestamo.externalMuseumName,
      },
      exhibition: {
        id: filaPrestamo.exhibitionId,
        title: filaPrestamo.exhibitionTitle,
      },
    }))

    return {
      ...obra,
      exposiciones: filasExposiciones.map(aExposicionObra),
      prestamos,
    }
  }
}
