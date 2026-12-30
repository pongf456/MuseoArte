import { asc, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import { guides, schedules, tours } from "@/database/schema"
import {
  esDiaValido,
  normalizarHora,
  type Horario,
} from "../domain/horario"
import {
  ErrorVisitaGuiadaDuplicada,
  type DatosVisitaGuiada,
  type VisitaGuiada,
} from "../domain/visita-guiada"
import type { RepositorioBloquesTrabajo } from "../ports/out/repositorio-bloques-trabajo"
import { esViolacionClaveUnica } from "./repositorio-tours-drizzle"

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

const columnasHorario = {
  id: schedules.id,
  day: schedules.day,
  startTime: schedules.startTime,
  endTime: schedules.endTime,
}

const columnasTour = {
  id: tours.id,
  guideId: tours.guideId,
  scheduleId: tours.scheduleId,
  maxCapacity: tours.maxCapacity,
}

type FilaHorario = {
  id: number
  day: number
  startTime: string
  endTime: string
}

function aHorario(fila: FilaHorario): Horario {
  if (!esDiaValido(fila.day)) {
    throw new Error(`Día de horario inválido en la base de datos: ${fila.day}`)
  }
  const startTime = normalizarHora(fila.startTime)
  const endTime = normalizarHora(fila.endTime)
  if (!startTime || !endTime) {
    throw new Error(
      `Hora inválida en la base de datos para el horario ${fila.id}`,
    )
  }
  return { id: fila.id, day: fila.day, startTime, endTime }
}

export class RepositorioBloquesTrabajoDrizzle
  implements RepositorioBloquesTrabajo
{
  async obtenerGuiaPorUsuario(userId: number) {
    const [fila] = await obtenerDb()
      .select({
        id: guides.id,
        userId: guides.userId,
        names: guides.names,
        surnames: guides.surnames,
      })
      .from(guides)
      .where(eq(guides.userId, userId))
      .limit(1)
    return fila ?? null
  }

  async listarHorarios(): Promise<Horario[]> {
    const filas = await obtenerDb()
      .select(columnasHorario)
      .from(schedules)
      .orderBy(
        asc(schedules.day),
        asc(schedules.startTime),
        asc(schedules.endTime),
        asc(schedules.id),
      )
    return filas.map(aHorario)
  }

  async listarToursPorGuia(guideId: number): Promise<VisitaGuiada[]> {
    return obtenerDb()
      .select(columnasTour)
      .from(tours)
      .where(eq(tours.guideId, guideId))
      .orderBy(asc(tours.id))
  }

  async crearTours(datos: DatosVisitaGuiada[]): Promise<VisitaGuiada[]> {
    if (datos.length === 0) return []
    try {
      return await obtenerDb().transaction(async (tx) => {
        const filas = await tx
          .insert(tours)
          .values(
            datos.map((tour) => ({
              guideId: tour.guideId,
              scheduleId: tour.scheduleId,
              maxCapacity: tour.maxCapacity,
            })),
          )
          .returning(columnasTour)
        if (filas.length !== datos.length) {
          throw new Error(
            "No se pudieron registrar los bloques de trabajo en la base de datos",
          )
        }
        return filas
      })
    } catch (error) {
      if (esViolacionClaveUnica(error)) {
        throw new ErrorVisitaGuiadaDuplicada()
      }
      throw error
    }
  }
}
