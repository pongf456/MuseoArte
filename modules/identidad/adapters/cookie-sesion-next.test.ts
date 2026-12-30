// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const getMock = vi.fn()
const setMock = vi.fn()
const deleteMock = vi.fn()

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: getMock,
    set: setMock,
    delete: deleteMock,
  }),
}))

import { CookieSesionNext } from "./cookie-sesion-next"
import { NOMBRE_COOKIE_SESION } from "./token-sesion"

describe("CookieSesionNext", () => {
  beforeEach(() => {
    getMock.mockReset()
    setMock.mockReset()
    deleteMock.mockReset()
  })

  it("escribe la cookie de sesión con opciones seguras", async () => {
    const cookie = new CookieSesionNext()
    await cookie.escribir("token")

    expect(setMock).toHaveBeenCalledWith(
      NOMBRE_COOKIE_SESION,
      "token",
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      }),
    )
  })

  it("lee la cookie de sesión", async () => {
    getMock.mockReturnValue({ value: "token" })
    const cookie = new CookieSesionNext()
    await expect(cookie.leer()).resolves.toBe("token")
  })

  it("elimina la cookie de sesión", async () => {
    const cookie = new CookieSesionNext()
    await cookie.eliminar()
    expect(deleteMock).toHaveBeenCalledWith(NOMBRE_COOKIE_SESION)
  })
})
