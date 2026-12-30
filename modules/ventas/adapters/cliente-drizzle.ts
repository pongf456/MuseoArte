import { drizzle } from "drizzle-orm/postgres";

function crearDb() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error(
      "Falta la variable de entorno DATABASE_URL: no se puede consultar la base de datos",
    );
  }
  return drizzle(databaseUrl);
}

type ClienteDb = ReturnType<typeof crearDb>;

let cliente: ClienteDb | null = null;

export function obtenerDb(): ClienteDb {
  if (!cliente) cliente = crearDb();
  return cliente;
}
