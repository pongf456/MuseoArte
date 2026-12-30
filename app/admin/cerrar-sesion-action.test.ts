// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const cerrarSesionMock = vi.fn()
const requerirSesionMock = vi.fn()
const redirectMock = vi.fn()

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}))

vi.mock("@/modules/identidad", () => ({
  cerrarSesion: () => cerrarSesionMock(),
  requerirSesion: () => requerirSesionMock(),
}))

import { cerrarSesionAction } from "./cerrar-sesion-action"

describe("acción de cerrar sesión", () => {
  beforeEach(() => {
    cerrarSesionMock.mockReset()
    requerirSesionMock.mockReset()
    redirectMock.mockReset()
  })

  it("elimina la cookie y redirige al login", async () => {
    requerirSesionMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    cerrarSesionMock.mockResolvedValue(undefined)

    await cerrarSesionAction()

    expect(cerrarSesionMock).toHaveBeenCalledTimes(1)
    expect(redirectMock).toHaveBeenCalledWith("/admin/login")
  })

  it("sin sesión igual limpia la cookie y redirige al login", async () => {
    requerirSesionMock.mockRejectedValue(new Error("sin sesión"))
    cerrarSesionMock.mockResolvedValue(undefined)

    await cerrarSesionAction()

    expect(cerrarSesionMock).toHaveBeenCalledTimes(1)
    expect(redirectMock).toHaveBeenCalledWith("/admin/login")
  })
})
