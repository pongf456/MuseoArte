import { and, asc, eq, ne } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import { locations } from "@/database/schema"
import {
  ErrorNombreUbicacionDuplicado,
  type DatosUbicacion,
  type TipoUbicacion,
  type Ubicacion,
} from "../domain/ubicacion"
import type {
  RepositorioUbicaciones,
  ResultadoEliminacionUbicacionRepositorio,
} from "../ports/out/repositorio-ubicaciones"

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
  id: locations.id,
  name: locations.name,
  type: locations.type,
}

type FilaUbicacion = { id: number; name: string; type: string }

function aUbicacion(fila: FilaUbicacion): Ubicacion {
  return { id: fila.id, name: fila.name, type: fila.type as TipoUbicacion }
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

export class RepositorioUbicacionesDrizzle implements RepositorioUbicaciones {
  async listar(): Promise<Ubicacion[]> {
    const filas = await obtenerDb()
      .select(columnas)
      .from(locations)
      .orderBy(asc(locations.name), asc(locations.id))
    return filas.map(aUbicacion)
  }

  async obtener(id: number): Promise<Ubicacion | null> {
    const [fila] = await obtenerDb()
      .select(columnas)
      .from(locations)
      .where(eq(locations.id, id))
      .limit(1)
    return fila ? aUbicacion(fila) : null
  }

  async existeNombre(name: string, excluirId?: number): Promise<boolean> {
    const condicion =
      excluirId === undefined
        ? eq(locations.name, name)
        : and(eq(locations.name, name), ne(locations.id, excluirId))
    const filas = await obtenerDb()
      .select({ id: locations.id })
      .from(locations)
      .where(condicion)
      .limit(1)
    return filas.length > 0
  }

  async crear(datos: DatosUbicacion): Promise<Ubicacion> {
    try {
      const [fila] = await obtenerDb()
        .insert(locations)
        .values({ name: datos.name, type: datos.type })
        .returning(columnas)
      if (!fila) {
        throw new Error("No se pudo registrar la ubicación en la base de datos")
      }
      return aUbicacion(fila)
    } catch (error) {
      if (codigoErrorPostgres(error) === "23505") {
        throw new ErrorNombreUbicacionDuplicado()
      }
      throw error
    }
  }

  async actualizar(id: number, datos: DatosUbicacion): Promise<Ubicacion | null> {
    try {
      const [fila] = await obtenerDb()
        .update(locations)
        .set({ name: datos.name, type: datos.type })
        .where(eq(locations.id, id))
        .returning(columnas)
      return fila ? aUbicacion(fila) : null
    } catch (error) {
      if (codigoErrorPostgres(error) === "23505") {
        throw new ErrorNombreUbicacionDuplicado()
      }
      throw error
    }
  }

  async eliminar(
    id: number,
  ): Promise<ResultadoEliminacionUbicacionRepositorio> {
    try {
      const [fila] = await obtenerDb()
        .delete(locations)
        .where(eq(locations.id, id))
        .returning({ id: locations.id })
      return fila ? { estado: "eliminado" } : { estado: "no_encontrado" }
    } catch (error) {
      if (codigoErrorPostgres(error) === "23503") {
        return { estado: "referenciado" }
      }
      throw error
    }
  }
}
