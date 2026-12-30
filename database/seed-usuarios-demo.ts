import argon2 from "argon2";
import { normalizeEmail } from "./seed-data";

export type CodigoRolDemo =
  | "operator"
  | "curator"
  | "inventory_manager"
  | "guide";

export type UsuarioDemo = {
  email: string;
  fullName: string;
  roleCode: CodigoRolDemo;
};

export const USUARIOS_DEMO: readonly UsuarioDemo[] = [
  {
    email: "operador@museoarte.local",
    fullName: "Lucía Martínez Rojas",
    roleCode: "operator",
  },
  {
    email: "curador@museoarte.local",
    fullName: "Andrés Ramírez Salazar",
    roleCode: "curator",
  },
  {
    email: "inventario@museoarte.local",
    fullName: "Mariana López Herrera",
    roleCode: "inventory_manager",
  },
  {
    email: "guia@museoarte.local",
    fullName: "Sofía Vargas Mendoza",
    roleCode: "guide",
  },
];

export type UsuarioDemoInsertable = {
  email: string;
  passwordHash: string;
  fullName: string;
  isActive: true;
};

export type AsignacionRolDemoInsertable = {
  userId: number;
  roleId: number;
};

export type ResumenSeedUsuariosDemo = {
  usuarios: number;
  asignaciones: number;
};

export interface RepositorioUsuariosDemo {
  listarUsuariosPorEmail(emails: string[]): Promise<Map<string, number>>;
  listarRolesPorCodigo(codigos: string[]): Promise<Map<string, number>>;
  listarAsignacionesDeRoles(userIds: number[]): Promise<Set<string>>;
  insertarUsuarios(usuarios: UsuarioDemoInsertable[]): Promise<void>;
  insertarAsignaciones(
    asignaciones: AsignacionRolDemoInsertable[],
  ): Promise<void>;
}

/**
 * Inserta solo los usuarios demo ausentes según su correo normalizado y
 * las asignaciones de rol faltantes. No actualiza ni elimina registros
 * existentes.
 */
export async function sembrarUsuariosDemo(
  repositorio: RepositorioUsuariosDemo,
  usuarios: readonly UsuarioDemo[],
  password: string,
): Promise<ResumenSeedUsuariosDemo> {
  const emails = usuarios.map((usuario) => normalizeEmail(usuario.email));
  const rolesPorCodigo = await repositorio.listarRolesPorCodigo(
    usuarios.map((usuario) => usuario.roleCode),
  );
  for (const usuario of usuarios) {
    if (!rolesPorCodigo.has(usuario.roleCode)) {
      throw new Error(
        `Rol inexistente en el seed demo de usuarios: ${usuario.roleCode}`,
      );
    }
  }

  const existentes = await repositorio.listarUsuariosPorEmail(emails);
  const faltantes = usuarios.filter(
    (usuario) => !existentes.has(normalizeEmail(usuario.email)),
  );
  if (faltantes.length > 0) {
    const insertables: UsuarioDemoInsertable[] = [];
    for (const usuario of faltantes) {
      insertables.push({
        email: normalizeEmail(usuario.email),
        passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
        fullName: usuario.fullName,
        isActive: true,
      });
    }
    await repositorio.insertarUsuarios(insertables);
  }

  const usuariosPorEmail =
    await repositorio.listarUsuariosPorEmail(emails);
  const userIds = new Set<number>();
  for (const email of emails) {
    const userId = usuariosPorEmail.get(email);
    if (userId === undefined) {
      throw new Error(
        `No se pudo crear ni encontrar el usuario demo: ${email}`,
      );
    }
    userIds.add(userId);
  }

  const asignacionesExistentes =
    await repositorio.listarAsignacionesDeRoles([...userIds]);
  const asignacionesNuevas = new Map<string, AsignacionRolDemoInsertable>();
  for (const usuario of usuarios) {
    const userId = usuariosPorEmail.get(normalizeEmail(usuario.email))!;
    const roleId = rolesPorCodigo.get(usuario.roleCode)!;
    const clave = `${userId}:${roleId}`;
    if (!asignacionesExistentes.has(clave)) {
      asignacionesNuevas.set(clave, { userId, roleId });
    }
  }
  if (asignacionesNuevas.size > 0) {
    await repositorio.insertarAsignaciones([...asignacionesNuevas.values()]);
  }

  return {
    usuarios: faltantes.length,
    asignaciones: asignacionesNuevas.size,
  };
}
