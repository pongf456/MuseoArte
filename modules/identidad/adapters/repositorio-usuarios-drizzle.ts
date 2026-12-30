import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres"
import {
  roles,
  users,
  usersRoles,
} from "@/database/schema"
import {
  filtrarRolesValidos,
  type Usuario,
} from "../domain/usuario"
import type { RepositorioUsuarios } from "../ports/out/repositorio-usuarios"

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

export class RepositorioUsuariosDrizzle implements RepositorioUsuarios {
  async buscarPorEmail(email: string): Promise<Usuario | null> {
    const filas = await obtenerDb()
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
        fullName: users.fullName,
        isActive: users.isActive,
        rol: roles.code,
      })
      .from(users)
      .leftJoin(usersRoles, eq(usersRoles.userId, users.id))
      .leftJoin(roles, eq(roles.id, usersRoles.roleId))
      .where(eq(users.email, email))

    const primera = filas[0]
    if (!primera) return null

    return {
      id: primera.id,
      email: primera.email,
      passwordHash: primera.passwordHash,
      fullName: primera.fullName,
      isActive: primera.isActive,
      roles: filtrarRolesValidos(filas.map((fila) => fila.rol)),
    }
  }

  async actualizarUltimoAcceso(id: number, fecha: Date): Promise<void> {
    await obtenerDb()
      .update(users)
      .set({ lastLoginAt: fecha })
      .where(eq(users.id, id))
  }
}
