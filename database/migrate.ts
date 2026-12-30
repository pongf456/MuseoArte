import "dotenv/config";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres";
import { migrate } from "drizzle-orm/postgres/migrator";

async function runMigrations() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("Falta variable de entorno obligatoria: DATABASE_URL");
  }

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
