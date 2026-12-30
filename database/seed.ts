import "dotenv/config";
import argon2 from "argon2";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres";
import { languages, roles, ticketTypes, users, usersRoles } from "./schema";
import { LANGUAGES, ROLES, parseSeedEnv } from "./seed-data";

async function seed() {
  const config = parseSeedEnv(process.env);
  const db = drizzle(config.databaseUrl);

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(roles)
        .values([...ROLES])
        .onConflictDoNothing({ target: roles.code });

      await tx
        .insert(ticketTypes)
        .values(
          config.ticketTypes.map((type) => ({
            tag: type.tag,
            discountPercentage: String(type.discountPercentage),
          })),
        )
        .onConflictDoNothing({ target: ticketTypes.tag });

      await tx
        .insert(languages)
        .values([...LANGUAGES])
        .onConflictDoNothing({ target: languages.tag });

      const existing = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, config.admin.email));

      if (existing.length === 0) {
        const passwordHash = await argon2.hash(config.admin.password, {
          type: argon2.argon2id,
        });
        await tx
          .insert(users)
          .values({
            email: config.admin.email,
            passwordHash,
            fullName: config.admin.fullName,
            isActive: true,
          })
          .onConflictDoNothing({ target: users.email });
      }

      const [admin] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, config.admin.email));
      if (!admin) {
        throw new Error("No se pudo crear ni encontrar el usuario inicial");
      }

      const roleRows = await tx
        .select({ id: roles.id })
        .from(roles)
        .where(inArray(roles.code, ROLES.map((role) => role.code)));

      await tx
        .insert(usersRoles)
        .values(roleRows.map((role) => ({ userId: admin.id, roleId: role.id })))
        .onConflictDoNothing();
    });

    console.log("Seed aplicado correctamente");
  } finally {
    await db.$client.end();
  }
}

seed().catch((error: unknown) => {
  console.error(
    `Error al aplicar el seed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
