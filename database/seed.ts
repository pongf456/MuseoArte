import "dotenv/config";
import argon2 from "argon2";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres";
import {
  artworks,
  exhibitions,
  exhibitionsArtworks,
  externalMuseums,
  languages,
  locations,
  roles,
  ticketTypes,
  users,
  usersRoles,
} from "./schema";
import { LANGUAGES, ROLES, parseSeedEnv } from "./seed-data";
import {
  sembrarCatalogoDemo,
  type RepositorioCatalogoSeed,
} from "./seed-catalogo";
import { claveObra, generarCatalogoDemo } from "./seed-demo-data";
import {
  sembrarUsuariosDemo,
  USUARIOS_DEMO,
  type RepositorioUsuariosDemo,
} from "./seed-usuarios-demo";

async function seed() {
  const config = parseSeedEnv(process.env);
  const db = drizzle(config.databaseUrl);
  const demoCatalogo = generarCatalogoDemo();

  try {
    const resumen = await db.transaction(async (tx) => {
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

      const repositorioUsuarios: RepositorioUsuariosDemo = {
        async listarUsuariosPorEmail(emails) {
          const filas = await tx
            .select({ id: users.id, email: users.email })
            .from(users)
            .where(inArray(users.email, emails));
          return new Map(filas.map((fila) => [fila.email, fila.id]));
        },
        async listarRolesPorCodigo(codigos) {
          const filas = await tx
            .select({ id: roles.id, code: roles.code })
            .from(roles)
            .where(inArray(roles.code, codigos));
          return new Map(filas.map((fila) => [fila.code, fila.id]));
        },
        async listarAsignacionesDeRoles(userIds) {
          const filas = await tx
            .select({
              userId: usersRoles.userId,
              roleId: usersRoles.roleId,
            })
            .from(usersRoles)
            .where(inArray(usersRoles.userId, userIds));
          return new Set(
            filas.map((fila) => `${fila.userId}:${fila.roleId}`),
          );
        },
        async insertarUsuarios(usuariosNuevos) {
          await tx
            .insert(users)
            .values(usuariosNuevos)
            .onConflictDoNothing({ target: users.email });
        },
        async insertarAsignaciones(asignacionesNuevas) {
          if (asignacionesNuevas.length === 0) return;
          await tx
            .insert(usersRoles)
            .values(asignacionesNuevas)
            .onConflictDoNothing();
        },
      };

      const resumenUsuariosDemo = await sembrarUsuariosDemo(
        repositorioUsuarios,
        USUARIOS_DEMO,
        config.demoPassword,
      );

      const repositorioCatalogo: RepositorioCatalogoSeed = {
        async listarUbicaciones() {
          const filas = await tx
            .select({ id: locations.id, name: locations.name })
            .from(locations);
          return new Map(filas.map((fila) => [fila.name, fila.id]));
        },
        async insertarUbicaciones(ubicacionesNuevas) {
          await tx
            .insert(locations)
            .values(ubicacionesNuevas)
            .onConflictDoNothing({ target: locations.name });
        },
        async listarMuseosExternos() {
          const filas = await tx
            .select({ id: externalMuseums.id, name: externalMuseums.name })
            .from(externalMuseums);
          return new Map(filas.map((fila) => [fila.name, fila.id]));
        },
        async insertarMuseosExternos(museosNuevos) {
          await tx
            .insert(externalMuseums)
            .values(museosNuevos)
            .onConflictDoNothing({ target: externalMuseums.name });
        },
        async listarObras() {
          const filas = await tx
            .select({
              id: artworks.id,
              name: artworks.name,
              author: artworks.author,
            })
            .from(artworks);
          return new Map(filas.map((fila) => [claveObra(fila), fila.id]));
        },
        async insertarObras(obrasNuevas) {
          await tx.insert(artworks).values(
            obrasNuevas.map((obra) => ({
              locationId: obra.locationId,
              ownerMuseumId: obra.ownerMuseumId,
              name: obra.name,
              type: obra.type,
              author: obra.author,
              conservationStatus: obra.conservationStatus,
              creationYear: obra.creationYear,
              displayDate: obra.displayDate,
              isOwned: obra.isOwned,
              insuredValue: String(obra.insuredValue),
              artisticMovement: obra.artisticMovement,
            })),
          );
        },
        async listarExposiciones() {
          const filas = await tx
            .select({ id: exhibitions.id, title: exhibitions.title })
            .from(exhibitions);
          return new Map(filas.map((fila) => [fila.title, fila.id]));
        },
        async insertarExposiciones(exposicionesNuevas) {
          await tx.insert(exhibitions).values(
            exposicionesNuevas.map((exposicion) => ({
              title: exposicion.title,
              type: exposicion.type,
              startDate: exposicion.startDate,
              endDate: exposicion.endDate,
              ticketPrice: String(exposicion.ticketPrice),
            })),
          );
        },
        async insertarAsociaciones(asociacionesNuevas) {
          if (asociacionesNuevas.length === 0) return;
          await tx
            .insert(exhibitionsArtworks)
            .values(asociacionesNuevas)
            .onConflictDoNothing();
        },
      };

      const resumenDemo = await sembrarCatalogoDemo(
        repositorioCatalogo,
        demoCatalogo,
      );
      return { resumenDemo, resumenUsuariosDemo };
    });

    console.log("Seed aplicado correctamente");
    console.log(
      `Usuarios demo: ${resumen.resumenUsuariosDemo.usuarios} usuarios nuevos y ${resumen.resumenUsuariosDemo.asignaciones} asignaciones de rol nuevas`,
    );
    console.log(
      `Catálogo demo: ${resumen.resumenDemo.ubicaciones} ubicaciones, ${resumen.resumenDemo.museosExternos} museos externos, ${resumen.resumenDemo.obras} obras y ${resumen.resumenDemo.exposiciones} exposiciones nuevas`,
    );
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
