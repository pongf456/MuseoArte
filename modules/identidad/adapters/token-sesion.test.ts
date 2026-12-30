// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "../domain/usuario"
import {
  DURACION_SESION_SEGUNDOS,
  firmarTokenSesion,
  revocarTokenSesion,
  validarSecretoSesion,
  verificarTokenSesion,
} from "./token-sesion"

const usuario: UsuarioSesion = {
  id: 1,
  email: "admin@museoarte.local",
  fullName: "Administrador",
  roles: ["operator", "guide"],
}

const secretoOriginal = process.env.SESSION_SECRET

describe("token de sesión JWT", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET =
      "Xk9vQ2mR7pL4tW8zB3nH6cJ1fD5sA0eG7uY2iO9rM4xP"
  })

  afterEach(() => {
    vi.useRealTimers()
    if (secretoOriginal === undefined) {
      delete process.env.SESSION_SECRET
    } else {
      process.env.SESSION_SECRET = secretoOriginal
    }
  })

  it("firma un token y lo verifica devolviendo la identidad y roles", async () => {
    const token = await firmarTokenSesion(usuario)
    const verificado = await verificarTokenSesion(token)

    expect(verificado).toEqual(usuario)
  })

  it("rechaza un token manipulado", async () => {
    const token = await firmarTokenSesion(usuario)
    const manipulado = `${token.slice(0, -2)}xx`

    expect(await verificarTokenSesion(manipulado)).toBeNull()
  })

  it("rechaza un token expirado tras 8 horas", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-29T00:00:00.000Z"))
    const token = await firmarTokenSesion(usuario)

    vi.setSystemTime(
      new Date(
        Date.UTC(2026, 11, 29, 0, 0, DURACION_SESION_SEGUNDOS + 1),
      ),
    )

    expect(await verificarTokenSesion(token)).toBeNull()
  })

  it("lanza un error claro si falta SESSION_SECRET", async () => {
    delete process.env.SESSION_SECRET

    await expect(firmarTokenSesion(usuario)).rejects.toThrow(/SESSION_SECRET/)
    expect(() => validarSecretoSesion()).toThrow(/SESSION_SECRET/)
  })

  it("rechaza un token revocado y mantiene válido otro token no revocado", async () => {
    const revocado = await firmarTokenSesion(usuario)
    const vigente = await firmarTokenSesion(usuario)

    await revocarTokenSesion(revocado)

    expect(await verificarTokenSesion(revocado)).toBeNull()
    expect(await verificarTokenSesion(vigente)).toEqual(usuario)
  })
})
