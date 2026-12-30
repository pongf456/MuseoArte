import { describe, expect, it, vi } from "vitest"
import type { Usuario } from "../domain/usuario"
import type { RepositorioUsuarios } from "../ports/out/repositorio-usuarios"
import { revalidarSesion } from "./revalidar-sesion"

const usuarioActivo: Usuario = {
  id: 5,
  email: "usuario@museoarte.local",
  passwordHash: "hash",
  fullName: "Usuario",
  isActive: true,
  roles: ["operator"],
}

function crearDependencias(usuario: Usuario | null) {
  const repositorio: RepositorioUsuarios = {
    buscarPorEmail: vi.fn(async () => null),
    buscarPorId: vi.fn(async (id) =>
      usuario && usuario.id === id ? usuario : null,
    ),
    actualizarUltimoAcceso: vi.fn(async () => {}),
  }
  return { repositorio, dependencias: { repositorioUsuarios: repositorio } }
}

describe("caso de uso revalidarSesion", () => {
  it("devuelve la sesión con los roles y datos vigentes de la base de datos", async () => {
    const { dependencias, repositorio } = crearDependencias({
      ...usuarioActivo,
      fullName: "Usuario actualizado",
      roles: ["operator", "guide"],
    })

    const sesion = await revalidarSesion(5, dependencias)

    expect(sesion).toEqual({
      id: 5,
      email: "usuario@museoarte.local",
      fullName: "Usuario actualizado",
      roles: ["operator", "guide"],
    })
    expect(repositorio.buscarPorId).toHaveBeenCalledWith(5)
  })

  it("invalida la sesión si el usuario fue desactivado", async () => {
    const { dependencias } = crearDependencias({
      ...usuarioActivo,
      isActive: false,
    })

    expect(await revalidarSesion(5, dependencias)).toBeNull()
  })

  it("invalida la sesión si el usuario fue eliminado", async () => {
    const { dependencias } = crearDependencias(null)

    expect(await revalidarSesion(5, dependencias)).toBeNull()
  })

  it("invalida la sesión si el usuario perdió todos sus roles", async () => {
    const { dependencias } = crearDependencias({
      ...usuarioActivo,
      roles: [],
    })

    expect(await revalidarSesion(5, dependencias)).toBeNull()
  })
})
