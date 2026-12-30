import argon2 from "argon2";
import { describe, expect, it } from "vitest";
import {
  sembrarUsuariosDemo,
  USUARIOS_DEMO,
  type AsignacionRolDemoInsertable,
  type RepositorioUsuariosDemo,
  type UsuarioDemoInsertable,
} from "./seed-usuarios-demo";

type UsuarioEnMemoria = Omit<UsuarioDemoInsertable, "isActive"> & {
  id: number;
  isActive: boolean;
};

class RepositorioUsuariosEnMemoria implements RepositorioUsuariosDemo {
  readonly roles = new Map<string, number>([
    ["operator", 1],
    ["curator", 2],
    ["inventory_manager", 3],
    ["guide", 4],
  ]);
  readonly usuarios = new Map<string, UsuarioEnMemoria>();
  readonly asignaciones = new Set<string>();
  readonly usuariosInsertados: UsuarioDemoInsertable[] = [];
  private siguienteId = 1;

  constructor(rolesDisponibles?: string[]) {
    if (rolesDisponibles) {
      this.roles.clear();
      rolesDisponibles.forEach((code, indice) =>
        this.roles.set(code, indice + 1),
      );
    }
  }

  async listarUsuariosPorEmail(emails: string[]) {
    const mapa = new Map<string, number>();
    for (const email of emails) {
      const usuario = this.usuarios.get(email);
      if (usuario) mapa.set(email, usuario.id);
    }
    return mapa;
  }

  async listarRolesPorCodigo(codigos: string[]) {
    const mapa = new Map<string, number>();
    for (const codigo of codigos) {
      const id = this.roles.get(codigo);
      if (id !== undefined) mapa.set(codigo, id);
    }
    return mapa;
  }

  async listarAsignacionesDeRoles(userIds: number[]) {
    const permitidos = new Set(userIds);
    const resultado = new Set<string>();
    for (const asignacion of this.asignaciones) {
      const [userId] = asignacion.split(":").map(Number);
      if (permitidos.has(userId)) resultado.add(asignacion);
    }
    return resultado;
  }

  async insertarUsuarios(usuarios: UsuarioDemoInsertable[]) {
    for (const usuario of usuarios) {
      if (this.usuarios.has(usuario.email)) continue;
      this.usuarios.set(usuario.email, {
        ...usuario,
        id: this.siguienteId++,
      });
      this.usuariosInsertados.push(usuario);
    }
  }

  async insertarAsignaciones(asignaciones: AsignacionRolDemoInsertable[]) {
    for (const asignacion of asignaciones) {
      this.asignaciones.add(`${asignacion.userId}:${asignacion.roleId}`);
    }
  }

  agregarUsuarioAjeno(
    email: string,
    fullName: string,
    passwordHash: string,
  ): number {
    const id = 900 + this.usuarios.size;
    this.usuarios.set(email, {
      id,
      email,
      fullName,
      passwordHash,
      isActive: true,
    });
    return id;
  }
}

const PASSWORD = "clave-demo-segura";

describe("datos demo de usuarios", () => {
  it("define cuatro usuarios deterministas con roles únicos y correos normalizados", () => {
    expect(USUARIOS_DEMO.map((usuario) => usuario.email)).toEqual([
      "operador@museoarte.local",
      "curador@museoarte.local",
      "inventario@museoarte.local",
      "guia@museoarte.local",
    ]);
    expect(USUARIOS_DEMO.map((usuario) => usuario.roleCode)).toEqual([
      "operator",
      "curator",
      "inventory_manager",
      "guide",
    ]);
    expect(new Set(USUARIOS_DEMO.map((usuario) => usuario.email)).size).toBe(4);
    for (const usuario of USUARIOS_DEMO) {
      expect(usuario.email).toBe(usuario.email.toLowerCase());
      expect(usuario.fullName.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("sembrarUsuariosDemo", () => {
  it("crea los cuatro usuarios activos con su rol y es idempotente al repetir", async () => {
    const repositorio = new RepositorioUsuariosEnMemoria();

    const primera = await sembrarUsuariosDemo(
      repositorio,
      USUARIOS_DEMO,
      PASSWORD,
    );
    expect(primera).toEqual({ usuarios: 4, asignaciones: 4 });
    expect(repositorio.usuarios.size).toBe(4);
    expect(repositorio.asignaciones.size).toBe(4);

    const hashes = new Map<string, string>();
    for (const demo of USUARIOS_DEMO) {
      const usuario = repositorio.usuarios.get(demo.email);
      expect(usuario).toBeDefined();
      expect(usuario!.isActive).toBe(true);
      expect(usuario!.fullName).toBe(demo.fullName);
      expect(usuario!.passwordHash).not.toBe(PASSWORD);
      expect(await argon2.verify(usuario!.passwordHash, PASSWORD)).toBe(true);
      expect(
        repositorio.asignaciones.has(
          `${usuario!.id}:${repositorio.roles.get(demo.roleCode)}`,
        ),
      ).toBe(true);
      hashes.set(demo.email, usuario!.passwordHash);
    }

    const segunda = await sembrarUsuariosDemo(
      repositorio,
      USUARIOS_DEMO,
      "otra-clave-distinta",
    );
    expect(segunda).toEqual({ usuarios: 0, asignaciones: 0 });
    expect(repositorio.usuarios.size).toBe(4);
    expect(repositorio.asignaciones.size).toBe(4);
    for (const [email, hash] of hashes) {
      expect(repositorio.usuarios.get(email)!.passwordHash).toBe(hash);
    }
  });

  it("conserva usuarios ajenos y existentes sin modificarlos ni eliminarlos", async () => {
    const repositorio = new RepositorioUsuariosEnMemoria();
    const adminId = repositorio.agregarUsuarioAjeno(
      "admin@museoarte.local",
      "Administrador",
      "hash-admin",
    );
    repositorio.asignaciones.add(`${adminId}:1`);
    repositorio.usuarios.set("operador@museoarte.local", {
      id: 500,
      email: "operador@museoarte.local",
      fullName: "Operador Previo",
      passwordHash: "hash-previo",
      isActive: false,
    });
    repositorio.asignaciones.add("500:1");

    const resultado = await sembrarUsuariosDemo(
      repositorio,
      USUARIOS_DEMO,
      PASSWORD,
    );

    expect(resultado).toEqual({ usuarios: 3, asignaciones: 3 });
    expect(repositorio.usuarios.size).toBe(5);
    expect(repositorio.asignaciones.size).toBe(5);
    expect(repositorio.usuarios.get("admin@museoarte.local")).toEqual({
      id: adminId,
      email: "admin@museoarte.local",
      fullName: "Administrador",
      passwordHash: "hash-admin",
      isActive: true,
    });
    expect(repositorio.usuarios.get("operador@museoarte.local")).toEqual({
      id: 500,
      email: "operador@museoarte.local",
      fullName: "Operador Previo",
      passwordHash: "hash-previo",
      isActive: false,
    });
  });

  it("agrega asignaciones de rol faltantes de usuarios demo existentes sin duplicar", async () => {
    const repositorio = new RepositorioUsuariosEnMemoria();
    repositorio.usuarios.set("guia@museoarte.local", {
      id: 700,
      email: "guia@museoarte.local",
      fullName: "Guía Existente",
      passwordHash: "hash-existente",
      isActive: true,
    });

    const primera = await sembrarUsuariosDemo(
      repositorio,
      USUARIOS_DEMO,
      PASSWORD,
    );
    expect(primera).toEqual({ usuarios: 3, asignaciones: 4 });
    expect(repositorio.asignaciones.has("700:4")).toBe(true);
    expect(repositorio.usuarios.get("guia@museoarte.local")).toEqual({
      id: 700,
      email: "guia@museoarte.local",
      fullName: "Guía Existente",
      passwordHash: "hash-existente",
      isActive: true,
    });

    const segunda = await sembrarUsuariosDemo(
      repositorio,
      USUARIOS_DEMO,
      PASSWORD,
    );
    expect(segunda).toEqual({ usuarios: 0, asignaciones: 0 });
    expect(repositorio.asignaciones.size).toBe(4);
  });

  it("falla sin insertar usuarios si falta un rol del catálogo", async () => {
    const repositorio = new RepositorioUsuariosEnMemoria([
      "operator",
      "curator",
      "inventory_manager",
    ]);

    await expect(
      sembrarUsuariosDemo(repositorio, USUARIOS_DEMO, PASSWORD),
    ).rejects.toThrow(/Rol inexistente en el seed demo de usuarios: guide/);
    expect(repositorio.usuarios.size).toBe(0);
    expect(repositorio.asignaciones.size).toBe(0);
  });
});
