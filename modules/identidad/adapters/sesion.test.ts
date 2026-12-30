// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Usuario, UsuarioSesion } from "../domain/usuario"

const mocks = vi.hoisted(() => ({
  leerCookie: vi.fn<() => Promise<string | null>>(),
  eliminarCookie: vi.fn<() => Promise<void>>(),
  buscarPorId: vi.fn<(id: number) => Promise<Usuario | null>>(),
}))

vi.mock("./cookie-sesion-next", () => ({
  CookieSesionNext: class {
    leer() {
      return mocks.leerCookie()
    }
    escribir() {
      return Promise.resolve()
    }
    eliminar() {
      return mocks.eliminarCookie()
    }
  },
}))

vi.mock("./repositorio-usuarios-drizzle", () => ({
  RepositorioUsuariosDrizzle: class {
    buscarPorEmail() {
      return Promise.resolve(null)
    }
    buscarPorId(id: number) {
      return mocks.buscarPorId(id)
    }
    actualizarUltimoAcceso() {
      return Promise.resolve()
    }
  },
}))

import {
  firmarTokenSesion,
  verificarTokenSesion,
} from "./token-sesion"
import { cerrarSesion, obtenerSesionActual } from "./sesion"

const secretoOriginal = process.env.SESSION_SECRET

const usuarioActivo: Usuario = {
  id: 5,
  email: "usuario@museoarte.local",
  passwordHash: "hash",
  fullName: "Usuario",
  isActive: true,
  roles: ["operator"],
}

const sesionToken: UsuarioSesion = {
  id: 5,
  email: "usuario@museoarte.local",
  fullName: "Usuario",
  roles: ["operator"],
}

describe("sesión de servidor", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET =
      "Xk9vQ2mR7pL4tW8zB3nH6cJ1fD5sA0eG7uY2iO9rM4xP"
    mocks.leerCookie.mockReset()
    mocks.eliminarCookie.mockReset()
    mocks.buscarPorId.mockReset()
    mocks.eliminarCookie.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (secretoOriginal === undefined) delete process.env.SESSION_SECRET
    else process.env.SESSION_SECRET = secretoOriginal
  })

  it("devuelve la sesión revalidada con los roles actuales de la base de datos", async () => {
    const token = await firmarTokenSesion(sesionToken)
    mocks.leerCookie.mockResolvedValue(token)
    mocks.buscarPorId.mockResolvedValue({
      ...usuarioActivo,
      fullName: "Usuario actualizado",
      roles: ["operator", "guide"],
    })

    await expect(obtenerSesionActual()).resolves.toEqual({
      id: 5,
      email: "usuario@museoarte.local",
      fullName: "Usuario actualizado",
      roles: ["operator", "guide"],
    })
    expect(mocks.buscarPorId).toHaveBeenCalledWith(5)
  })

  it("invalida la sesión si el usuario fue desactivado o eliminado", async () => {
    const token = await firmarTokenSesion(sesionToken)
    mocks.leerCookie.mockResolvedValue(token)

    mocks.buscarPorId.mockResolvedValue({ ...usuarioActivo, isActive: false })
    await expect(obtenerSesionActual()).resolves.toBeNull()

    mocks.buscarPorId.mockResolvedValue(null)
    await expect(obtenerSesionActual()).resolves.toBeNull()
  })

  it("invalida la sesión si falla la revalidación en base de datos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const token = await firmarTokenSesion(sesionToken)
    mocks.leerCookie.mockResolvedValue(token)
    mocks.buscarPorId.mockRejectedValue(new Error("db caída"))

    await expect(obtenerSesionActual()).resolves.toBeNull()
  })

  it("un token válido sigue funcionando antes del cierre de sesión", async () => {
    const token = await firmarTokenSesion(sesionToken)
    expect(await verificarTokenSesion(token)).toEqual(sesionToken)
  })

  it("cerrar sesión revoca el token en servidor y elimina la cookie", async () => {
    const token = await firmarTokenSesion(sesionToken)
    mocks.leerCookie.mockResolvedValue(token)

    await cerrarSesion()

    expect(mocks.eliminarCookie).toHaveBeenCalledTimes(1)
    expect(await verificarTokenSesion(token)).toBeNull()
  })
})
