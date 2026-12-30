import { and, asc, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import { guides, schedules, tours } from "@/database/schema"
import { esDiaValido, normalizarHora } from "../domain/horario"
import {
  ErrorVisitaGuiadaDuplicada,
  type DatosVisitaGuiada,
  type VisitaGuiada,
  type VisitaGuiadaDetalle,
} from "../domain/visita-guiada"
import type { RepositorioTours } from "../ports/out/repositorio-tours"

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

const columnas = {
  id: tours.id,
  guideId: tours.guideId,
  scheduleId: tours.scheduleId,
  maxCapacity: tours.maxCapacity,
}

type FilaTourDetalle = {
  id: number
  guideId: number
  scheduleId: number
  maxCapacity: number
  guiaNames: string
  guiaSurnames: string
  day: number
  startTime: string
  endTime: string
}

function aVisitaGuiadaDetalle(fila: FilaTourDetalle): VisitaGuiadaDetalle {
  if (!esDiaValido(fila.day)) {
    throw new Error(`Día de horario inválido en la base de datos: ${fila.day}`)
  }
  const startTime = normalizarHora(fila.startTime)
  const endTime = normalizarHora(fila.endTime)
  if (!startTime || !endTime) {
    throw new Error(
      `Hora inválida en la base de datos para el horario ${fila.scheduleId}`,
    )
  }
  return {
    id: fila.id,
    guideId: fila.guideId,
    scheduleId: fila.scheduleId,
    maxCapacity: fila.maxCapacity,
    guia: {
      id: fila.guideId,
      names: fila.guiaNames,
      surnames: fila.guiaSurnames,
    },
    horario: { id: fila.scheduleId, day: fila.day, startTime, endTime },
  }
}

export function esViolacionClaveUnica(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false
  const conCodigo = error as {
    code?: unknown
    cause?: { code?: unknown } | null
  }
  return (
    conCodigo.code === "23505" || conCodigo.cause?.code === "23505"
  )
}

export class RepositorioToursDrizzle implements RepositorioTours {
  async listarDetalladas(): Promise<VisitaGuiadaDetalle[]> {
    const filas = await obtenerDb()
      .select({
        ...columnas,
        guiaNames: guides.names,
        guiaSurnames: guides.surnames,
        day: schedules.day,
        startTime: schedules.startTime,
        endTime: schedules.endTime,
      })
      .from(tours)
      .innerJoin(guides, eq(tours.guideId, guides.id))
      .innerJoin(schedules, eq(tours.scheduleId, schedules.id))
      .orderBy(
        asc(schedules.day),
        asc(schedules.startTime),
        asc(guides.surnames),
        asc(guides.names),
        asc(tours.id),
      )
    return filas.map(aVisitaGuiadaDetalle)
  }

  async obtenerDetallePorGuia(
    id: number,
    guideId: number,
  ): Promise<VisitaGuiadaDetalle | null> {
    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !Number.isInteger(guideId) ||
      guideId <= 0
    ) {
      return null
    }
    const [fila] = await obtenerDb()
      .select({
        ...columnas,
        guiaNames: guides.names,
        guiaSurnames: guides.surnames,
        day: schedules.day,
        startTime: schedules.startTime,
        endTime: schedules.endTime,
      })
      .from(tours)
      .innerJoin(guides, eq(tours.guideId, guides.id))
      .innerJoin(schedules, eq(tours.scheduleId, schedules.id))
      .where(and(eq(tours.id, id), eq(tours.guideId, guideId)))
      .limit(1)
    return fila ? aVisitaGuiadaDetalle(fila) : null
  }

  async existeDuplicado(
    guideId: number,
    scheduleId: number,
  ): Promise<boolean> {
    const fila = await obtenerDb()
      .select({ id: tours.id })
      .from(tours)
      .where(
        and(eq(tours.guideId, guideId), eq(tours.scheduleId, scheduleId)),
      )
      .limit(1)
    return fila.length > 0
  }

  async crear(datos: DatosVisitaGuiada): Promise<VisitaGuiada> {
    try {
      const [fila] = await obtenerDb()
        .insert(tours)
        .values({
          guideId: datos.guideId,
          scheduleId: datos.scheduleId,
          maxCapacity: datos.maxCapacity,
        })
        .returning(columnas)
      if (!fila) {
        throw new Error("No se pudo programar la visita guiada en la base de datos")
      }
      return fila
    } catch (error) {
      if (esViolacionClaveUnica(error)) {
        throw new ErrorVisitaGuiadaDuplicada()
      }
      throw error
    }
  }
}
