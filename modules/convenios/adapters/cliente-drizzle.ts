import { drizzle } from "drizzle-orm/postgres"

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

export function obtenerDb(): ClienteDb {
  if (!cliente) cliente = crearDb()
  return cliente
}

// Los códigos vienen en el error o anidados en `cause` según el driver.
export function codigoErrorPostgres(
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
