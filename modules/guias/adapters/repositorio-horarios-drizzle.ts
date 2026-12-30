import { and, asc, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import { schedules } from "@/database/schema"
import {
  esDiaValido,
  normalizarHora,
  type Horario,
  type HorarioSinId,
} from "../domain/horario"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"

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
  id: schedules.id,
  day: schedules.day,
  startTime: schedules.startTime,
  endTime: schedules.endTime,
}

type FilaHorario = {
  id: number
  day: number
  startTime: string
  endTime: string
}

function aHorario(fila: FilaHorario): Horario {
  if (!esDiaValido(fila.day)) {
    throw new Error(
      `Día de horario inválido en la base de datos: ${fila.day}`,
    )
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

export class RepositorioHorariosDrizzle implements RepositorioHorarios {
  async listar(): Promise<Horario[]> {
    const filas = await obtenerDb()
      .select(columnas)
      .from(schedules)
      .orderBy(
        asc(schedules.day),
        asc(schedules.startTime),
        asc(schedules.endTime),
        asc(schedules.id),
      )
    return filas.map(aHorario)
  }

  async existeDuplicado(horario: HorarioSinId): Promise<boolean> {
    const fila = await obtenerDb()
      .select({ id: schedules.id })
      .from(schedules)
      .where(
        and(
          eq(schedules.day, horario.day),
          eq(schedules.startTime, horario.startTime),
          eq(schedules.endTime, horario.endTime),
        ),
      )
      .limit(1)
    return fila.length > 0
  }

  async crear(horario: HorarioSinId): Promise<Horario> {
    const [fila] = await obtenerDb()
      .insert(schedules)
      .values({
        day: horario.day,
        startTime: horario.startTime,
        endTime: horario.endTime,
      })
      .returning(columnas)
    if (!fila) {
      throw new Error("No se pudo registrar el horario en la base de datos")
    }
    return aHorario(fila)
  }
}
