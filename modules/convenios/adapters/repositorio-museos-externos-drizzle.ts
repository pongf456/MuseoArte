import { and, asc, eq, ne } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import { externalMuseums } from "@/database/schema"
import {
  ErrorNombreMuseoDuplicado,
  type DatosMuseoExterno,
  type MuseoExterno,
} from "../domain/museo-externo"
import type {
  RepositorioMuseosExternos,
  ResultadoEliminacionMuseoExternoRepositorio,
} from "../ports/out/repositorio-museos-externos"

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
  id: externalMuseums.id,
  name: externalMuseums.name,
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

export class RepositorioMuseosExternosDrizzle
  implements RepositorioMuseosExternos
{
  async listar(): Promise<MuseoExterno[]> {
    return obtenerDb()
      .select(columnas)
      .from(externalMuseums)
      .orderBy(asc(externalMuseums.name), asc(externalMuseums.id))
  }

  async obtener(id: number): Promise<MuseoExterno | null> {
    const [fila] = await obtenerDb()
      .select(columnas)
      .from(externalMuseums)
      .where(eq(externalMuseums.id, id))
      .limit(1)
    return fila ?? null
  }

  async existeNombre(name: string, excluirId?: number): Promise<boolean> {
    const condicion =
      excluirId === undefined
        ? eq(externalMuseums.name, name)
        : and(eq(externalMuseums.name, name), ne(externalMuseums.id, excluirId))
    const filas = await obtenerDb()
      .select({ id: externalMuseums.id })
      .from(externalMuseums)
      .where(condicion)
      .limit(1)
    return filas.length > 0
  }

  async crear(datos: DatosMuseoExterno): Promise<MuseoExterno> {
    try {
      const [fila] = await obtenerDb()
        .insert(externalMuseums)
        .values({ name: datos.name })
        .returning(columnas)
      if (!fila) {
        throw new Error(
          "No se pudo registrar el museo externo en la base de datos",
        )
      }
      return fila
    } catch (error) {
      if (codigoErrorPostgres(error) === "23505") {
        throw new ErrorNombreMuseoDuplicado()
      }
      throw error
    }
  }

  async actualizar(
    id: number,
    datos: DatosMuseoExterno,
  ): Promise<MuseoExterno | null> {
    try {
      const [fila] = await obtenerDb()
        .update(externalMuseums)
        .set({ name: datos.name })
        .where(eq(externalMuseums.id, id))
        .returning(columnas)
      return fila ?? null
    } catch (error) {
      if (codigoErrorPostgres(error) === "23505") {
        throw new ErrorNombreMuseoDuplicado()
      }
      throw error
    }
  }

  async eliminar(
    id: number,
  ): Promise<ResultadoEliminacionMuseoExternoRepositorio> {
    try {
      const [fila] = await obtenerDb()
        .delete(externalMuseums)
        .where(eq(externalMuseums.id, id))
        .returning({ id: externalMuseums.id })
      return fila ? { estado: "eliminado" } : { estado: "no_encontrado" }
    } catch (error) {
      if (codigoErrorPostgres(error) === "23503") {
        return { estado: "referenciado" }
      }
      throw error
    }
  }
}
