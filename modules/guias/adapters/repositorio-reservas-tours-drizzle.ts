import { asc, count, eq, inArray } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import { tickets } from "@/database/schema"
import type { ReservaTour } from "../domain/visita-guiada"
import type { RepositorioReservasTours } from "../ports/out/repositorio-reservas-tours"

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

export class RepositorioReservasToursDrizzle implements RepositorioReservasTours {
  async contarPorTour(tourIds: number[]): Promise<Record<number, number>> {
    const ids = tourIds.filter(
      (id) => Number.isInteger(id) && id > 0,
    )
    if (ids.length === 0) return {}

    const filas = await obtenerDb()
      .select({ tourId: tickets.tourId, total: count() })
      .from(tickets)
      .where(inArray(tickets.tourId, ids))
      .groupBy(tickets.tourId)

    const conteo: Record<number, number> = {}
    for (const fila of filas) {
      if (fila.tourId !== null) conteo[fila.tourId] = Number(fila.total)
    }
    return conteo
  }

  async listarPorTour(tourId: number): Promise<ReservaTour[]> {
    if (!Number.isInteger(tourId) || tourId <= 0) return []
    return obtenerDb()
      .select({
        id: tickets.id,
        names: tickets.names,
        surnames: tickets.surnames,
        visitDate: tickets.visitDate,
      })
      .from(tickets)
      .where(eq(tickets.tourId, tourId))
      .orderBy(
        asc(tickets.visitDate),
        asc(tickets.names),
        asc(tickets.surnames),
        asc(tickets.id),
      )
  }
}
