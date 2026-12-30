import { describe, expect, it, vi } from "vitest"
import type { Usuario } from "../domain/usuario"
import type { FirmadorJwt } from "../ports/out/firmador-jwt"
import type { RepositorioUsuarios } from "../ports/out/repositorio-usuarios"
import type { VerificadorPassword } from "../ports/out/verificador-password"
import { iniciarSesion } from "./iniciar-sesion"

const usuarioBase: Usuario = {
  id: 7,
  email: "admin@museoarte.local",
  passwordHash: "hash",
  fullName: "Administrador",
  isActive: true,
  roles: ["operator", "curator"],
}

function crearDependencias(usuario: Usuario | null = usuarioBase) {
  const repositorio: RepositorioUsuarios = {
    buscarPorEmail: vi.fn(async (email) =>
      usuario && usuario.email === email ? usuario : null,
    ),
    actualizarUltimoAcceso: vi.fn(async () => {}),
  }
  const verificador: VerificadorPassword = {
    verificar: vi.fn(async (hash, password) => hash === password),
  }
  const firmador: FirmadorJwt = {
    firmar: vi.fn(async () => "token-firmado"),
  }
  const ahora = () => new Date("2026-12-29T10:00:00.000Z")

  return {
    repositorio,
    verificador,
    firmador,
    dependencias: {
      repositorioUsuarios: repositorio,
      verificadorPassword: verificador,
      firmadorJwt: firmador,
      ahora,
    },
  }
}

describe("caso de uso iniciarSesion", () => {
  it("inicia sesión con credenciales válidas y actualiza last_login_at en UTC", async () => {
    const { dependencias, repositorio, firmador } = crearDependencias()

    const resultado = await iniciarSesion(
      { email: "  ADMIN@MuseoArte.local ", password: "hash" },
      dependencias,
    )

    expect(resultado).toEqual({
      ok: true,
      token: "token-firmado",
      usuario: {
        id: 7,
        email: "admin@museoarte.local",
        fullName: "Administrador",
        roles: ["operator", "curator"],
      },
    })
    expect(firmador.firmar).toHaveBeenCalledTimes(1)
    expect(repositorio.actualizarUltimoAcceso).toHaveBeenCalledWith(
      7,
      new Date("2026-12-29T10:00:00.000Z"),
    )
  })

  it("devuelve credenciales inválidas si la contraseña no coincide", async () => {
    const { dependencias, repositorio } = crearDependencias()

    const resultado = await iniciarSesion(
      { email: "admin@museoarte.local", password: "otra" },
      dependencias,
    )

    expect(resultado).toEqual({ ok: false, motivo: "credenciales_invalidas" })
    expect(repositorio.actualizarUltimoAcceso).not.toHaveBeenCalled()
  })

  it("devuelve el mismo error si el correo no existe", async () => {
    const { dependencias } = crearDependencias()
    const { dependencias: depsVacio } = crearDependencias(null)

    const inexistente = await iniciarSesion(
      { email: "nadie@museoarte.local", password: "hash" },
      depsVacio,
    )
    const incorrecta = await iniciarSesion(
      { email: "admin@museoarte.local", password: "otra" },
      dependencias,
    )

    expect(inexistente).toEqual(incorrecta)
    expect(inexistente).toEqual({ ok: false, motivo: "credenciales_invalidas" })
  })

  it("rechaza usuario inactivo aunque la contraseña sea correcta", async () => {
    const { dependencias, repositorio } = crearDependencias({
      ...usuarioBase,
      isActive: false,
    })

    const resultado = await iniciarSesion(
      { email: "admin@museoarte.local", password: "hash" },
      dependencias,
    )

    expect(resultado).toEqual({ ok: false, motivo: "usuario_inactivo" })
    expect(repositorio.actualizarUltimoAcceso).not.toHaveBeenCalled()
  })

  it("rechaza usuario sin roles", async () => {
    const { dependencias } = crearDependencias({ ...usuarioBase, roles: [] })

    const resultado = await iniciarSesion(
      { email: "admin@museoarte.local", password: "hash" },
      dependencias,
    )

    expect(resultado).toEqual({ ok: false, motivo: "sin_roles" })
  })
})
