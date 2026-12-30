import { and, asc, eq, gte, ilike, inArray, type SQL } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import {
  artworks,
  exhibitions,
  exhibitionsArtworks,
  locations,
} from "@/database/schema"
import {
  ErrorExposicionDuplicada,
  esTipoExposicion,
  esTipoObra,
  type DatosExposicion,
  type Exposicion,
  type ExposicionDetalle,
  type FiltrosExposiciones,
  type Obra,
  type ObraAsignada,
} from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"
import type {
  RepositorioGestionExposiciones,
  ResultadoEliminacionExposicionRepositorio,
} from "../ports/out/repositorio-gestion-exposiciones"
import type {
  RepositorioObrasExposicion,
  ResultadoAsignacionObrasRepositorio,
  ResultadoDesasignacionObraRepositorio,
} from "../ports/out/repositorio-obras-exposicion"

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

type FilaExposicion = {
  id: number
  title: string
  type: string
  startDate: string | null
  endDate: string | null
  ticketPrice: string
}

function mapearExposiciones(filas: FilaExposicion[]): Exposicion[] {
  return filas.map((fila) => {
    if (!esTipoExposicion(fila.type)) {
      throw new Error(
        `Tipo de exposición inválido en la base de datos: ${fila.type}`,
      )
    }
    const ticketPrice = Number(fila.ticketPrice)
    if (!Number.isFinite(ticketPrice)) {
      throw new Error(
        `Precio base inválido en la base de datos para la exposición ${fila.id}`,
      )
    }
    return {
      id: fila.id,
      title: fila.title,
      type: fila.type,
      startDate: fila.startDate,
      endDate: fila.endDate,
      ticketPrice,
    }
  })
}

type FilaObra = {
  id: number
  name: string
  author: string
  type: string
  creationYear: number
  artisticMovement: string
}

function mapearObras(filas: FilaObra[]): Obra[] {
  return filas.map((fila) => {
    if (!esTipoObra(fila.type)) {
      throw new Error(`Tipo de obra inválido en la base de datos: ${fila.type}`)
    }
    return {
      id: fila.id,
      name: fila.name,
      author: fila.author,
      type: fila.type,
      creationYear: fila.creationYear,
      artisticMovement: fila.artisticMovement,
    }
  })
}

type FilaObraAsignada = {
  id: number
  name: string
  author: string
  type: string
  locationId: number
  locationName: string
  isOwned: boolean
}

function mapearObrasAsignadas(filas: FilaObraAsignada[]): ObraAsignada[] {
  return filas.map((fila) => {
    if (!esTipoObra(fila.type)) {
      throw new Error(`Tipo de obra inválido en la base de datos: ${fila.type}`)
    }
    return {
      id: fila.id,
      name: fila.name,
      author: fila.author,
      type: fila.type,
      location: { id: fila.locationId, name: fila.locationName },
      isOwned: fila.isOwned,
    }
  })
}

function escaparPatronIlike(texto: string): string {
  return texto.replace(/[\\%_]/g, "\\$&")
}

// Los códigos vienen en el error o anidados en `cause` según el driver.
function codigoErrorPostgres(
  error: unknown,
  profundidad = 0,
): string | undefined {
  if (profundidad > 3 || typeof error !== "object" || error === null) {
    return undefined
  }
  const codigo = (error as { code?: unknown }).code
  if (typeof codigo === "string") return codigo
  return codigoErrorPostgres(
    (error as { cause?: unknown }).cause,
    profundidad + 1,
  )
}

export class RepositorioExposicionesDrizzle
  implements
    RepositorioExposiciones,
    RepositorioGestionExposiciones,
    RepositorioObrasExposicion
{
  private readonly columnas = {
    id: exhibitions.id,
    title: exhibitions.title,
    type: exhibitions.type,
    startDate: exhibitions.startDate,
    endDate: exhibitions.endDate,
    ticketPrice: exhibitions.ticketPrice,
  }

  async listarDestacadas(hoy: string): Promise<Exposicion[]> {
    const filas = await obtenerDb()
      .select(this.columnas)
      .from(exhibitions)
      .where(
        and(
          eq(exhibitions.type, "temporary"),
          gte(exhibitions.endDate, hoy),
        ),
      )
      .orderBy(asc(exhibitions.startDate), asc(exhibitions.id))

    return mapearExposiciones(filas)
  }

  async listar(filtros: FiltrosExposiciones = {}): Promise<Exposicion[]> {
    const condiciones: SQL[] = []
    if (filtros.tipo) {
      condiciones.push(eq(exhibitions.type, filtros.tipo))
    }
    if (filtros.busqueda) {
      condiciones.push(
        ilike(
          exhibitions.title,
          `%${escaparPatronIlike(filtros.busqueda)}%`,
        ),
      )
    }

    const filas = await obtenerDb()
      .select(this.columnas)
      .from(exhibitions)
      .where(and(...condiciones))
      .orderBy(asc(exhibitions.startDate), asc(exhibitions.id))

    return mapearExposiciones(filas)
  }

  async obtenerPorId(id: number): Promise<ExposicionDetalle | null> {
    const db = obtenerDb()
    const [fila] = await db
      .select(this.columnas)
      .from(exhibitions)
      .where(eq(exhibitions.id, id))
      .limit(1)

    if (!fila) return null

    const [exposicion] = mapearExposiciones([fila])

    const obras = await db
      .select({
        id: artworks.id,
        name: artworks.name,
        author: artworks.author,
        type: artworks.type,
        creationYear: artworks.creationYear,
        artisticMovement: artworks.artisticMovement,
      })
      .from(exhibitionsArtworks)
      .innerJoin(
        artworks,
        eq(exhibitionsArtworks.artworkId, artworks.id),
      )
      .where(eq(exhibitionsArtworks.exhibitionId, id))
      .orderBy(asc(artworks.id))

    return { ...exposicion, obras: mapearObras(obras) }
  }

  async obtener(id: number): Promise<Exposicion | null> {
    const [fila] = await obtenerDb()
      .select(this.columnas)
      .from(exhibitions)
      .where(eq(exhibitions.id, id))
      .limit(1)
    if (!fila) return null
    return mapearExposiciones([fila])[0] ?? null
  }

  async crear(datos: DatosExposicion): Promise<Exposicion> {
    try {
      const [fila] = await obtenerDb()
        .insert(exhibitions)
        .values({
          title: datos.title,
          type: datos.type,
          startDate: datos.startDate,
          endDate: datos.endDate,
          ticketPrice: datos.ticketPrice.toFixed(2),
        })
        .returning(this.columnas)
      if (!fila) {
        throw new Error(
          "No se pudo registrar la exposición en la base de datos",
        )
      }
      const [creada] = mapearExposiciones([fila])
      if (!creada) {
        throw new Error(
          "No se pudo interpretar la exposición registrada",
        )
      }
      return creada
    } catch (error) {
      if (codigoErrorPostgres(error) === "23505") {
        throw new ErrorExposicionDuplicada()
      }
      throw error
    }
  }

  async actualizar(
    id: number,
    datos: DatosExposicion,
  ): Promise<Exposicion | null> {
    try {
      const [fila] = await obtenerDb()
        .update(exhibitions)
        .set({
          title: datos.title,
          type: datos.type,
          startDate: datos.startDate,
          endDate: datos.endDate,
          ticketPrice: datos.ticketPrice.toFixed(2),
        })
        .where(eq(exhibitions.id, id))
        .returning(this.columnas)
      if (!fila) return null
      return mapearExposiciones([fila])[0] ?? null
    } catch (error) {
      if (codigoErrorPostgres(error) === "23505") {
        throw new ErrorExposicionDuplicada()
      }
      throw error
    }
  }

  async eliminar(
    id: number,
  ): Promise<ResultadoEliminacionExposicionRepositorio> {
    try {
      const [fila] = await obtenerDb()
        .delete(exhibitions)
        .where(eq(exhibitions.id, id))
        .returning({ id: exhibitions.id })
      return fila ? { estado: "eliminado" } : { estado: "no_encontrado" }
    } catch (error) {
      if (codigoErrorPostgres(error) === "23503") {
        return { estado: "referenciado" }
      }
      throw error
    }
  }

  async listarAsignadas(exhibitionId: number): Promise<ObraAsignada[]> {
    const filas = await obtenerDb()
      .select({
        id: artworks.id,
        name: artworks.name,
        author: artworks.author,
        type: artworks.type,
        locationId: artworks.locationId,
        locationName: locations.name,
        isOwned: artworks.isOwned,
      })
      .from(exhibitionsArtworks)
      .innerJoin(artworks, eq(exhibitionsArtworks.artworkId, artworks.id))
      .innerJoin(locations, eq(artworks.locationId, locations.id))
      .where(eq(exhibitionsArtworks.exhibitionId, exhibitionId))
      .orderBy(asc(artworks.name), asc(artworks.id))
    return mapearObrasAsignadas(filas)
  }

  async asignar(
    exhibitionId: number,
    artworkIds: number[],
  ): Promise<ResultadoAsignacionObrasRepositorio> {
    if (artworkIds.length === 0) return { estado: "asignado" }

    try {
      return await obtenerDb().transaction(
        async (tx): Promise<ResultadoAsignacionObrasRepositorio> => {
          const [exposicion] = await tx
            .select({ id: exhibitions.id })
            .from(exhibitions)
            .where(eq(exhibitions.id, exhibitionId))
            .limit(1)
          if (!exposicion) return { estado: "exposicion_no_encontrada" }

          const obras = await tx
            .select({ id: artworks.id })
            .from(artworks)
            .where(inArray(artworks.id, artworkIds))
          if (obras.length !== artworkIds.length) {
            const existentes = new Set(obras.map((obra) => obra.id))
            const obraId =
              artworkIds.find((id) => !existentes.has(id)) ?? artworkIds[0]!
            return { estado: "obra_no_encontrada", obraId }
          }

          const asignadas = await tx
            .select({ artworkId: exhibitionsArtworks.artworkId })
            .from(exhibitionsArtworks)
            .where(
              and(
                eq(exhibitionsArtworks.exhibitionId, exhibitionId),
                inArray(exhibitionsArtworks.artworkId, artworkIds),
              ),
            )
          if (asignadas.length > 0) {
            return {
              estado: "duplicado",
              obraId: asignadas[0]!.artworkId,
            }
          }

          await tx.insert(exhibitionsArtworks).values(
            artworkIds.map((artworkId) => ({ exhibitionId, artworkId })),
          )
          return { estado: "asignado" }
        },
      )
    } catch (error) {
      if (codigoErrorPostgres(error) === "23505") {
        return { estado: "duplicado", obraId: artworkIds[0]! }
      }
      throw error
    }
  }

  async desasignar(
    exhibitionId: number,
    artworkId: number,
  ): Promise<ResultadoDesasignacionObraRepositorio> {
    return obtenerDb().transaction(
      async (tx): Promise<ResultadoDesasignacionObraRepositorio> => {
        const [exposicion] = await tx
          .select({ id: exhibitions.id })
          .from(exhibitions)
          .where(eq(exhibitions.id, exhibitionId))
          .limit(1)
        if (!exposicion) return { estado: "exposicion_no_encontrada" }

        const [obra] = await tx
          .select({ id: artworks.id })
          .from(artworks)
          .where(eq(artworks.id, artworkId))
          .limit(1)
        if (!obra) return { estado: "obra_no_encontrada" }

        const [eliminada] = await tx
          .delete(exhibitionsArtworks)
          .where(
            and(
              eq(exhibitionsArtworks.exhibitionId, exhibitionId),
              eq(exhibitionsArtworks.artworkId, artworkId),
            ),
          )
          .returning({ artworkId: exhibitionsArtworks.artworkId })

        return eliminada
          ? { estado: "desasociado" }
          : { estado: "no_encontrado" }
      },
    )
  }
}
