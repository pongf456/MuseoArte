import { and, asc, eq, gte, ilike, type SQL } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import { artworks, exhibitions, exhibitionsArtworks } from "@/database/schema"
import {
  esTipoExposicion,
  esTipoObra,
  type Exposicion,
  type ExposicionDetalle,
  type FiltrosExposiciones,
  type Obra,
} from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"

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

function escaparPatronIlike(texto: string): string {
  return texto.replace(/[\\%_]/g, "\\$&")
}

export class RepositorioExposicionesDrizzle implements RepositorioExposiciones {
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
}
