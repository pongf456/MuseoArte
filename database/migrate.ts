import "dotenv/config";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres";
import { migrate } from "drizzle-orm/postgres/migrator";
import {
  validarSecreto,
  validarVariableRequerida,
} from "../lib/seguridad/secretos";

async function runMigrations() {
  const databaseUrl = validarVariableRequerida(
    process.env.DATABASE_URL,
    "DATABASE_URL",
  ).trim();
  validarSecreto(process.env.POSTGRES_PASSWORD, "POSTGRES_PASSWORD", 12);

  const db = drizzle(databaseUrl);
  try {
    await migrate(db, {
      migrationsFolder: path.join(process.cwd(), "database/migrations"),
    });
    console.log("Migraciones aplicadas correctamente");
  } finally {
    await db.$client.end();
  }
}

runMigrations().catch((error: unknown) => {
  console.error(
    `Error al aplicar las migraciones: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
