// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "../domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()

vi.mock("./sesion", () => ({
  obtenerSesionActual: () => obtenerSesionActualMock(),
}))

import {
  ErrorAutorizacion,
  requerirRol,
  requerirSesion,
  sesionTieneRol,
} from "./autorizacion"

const sesionOperador: UsuarioSesion = {
  id: 1,
  email: "operador@museoarte.local",
  fullName: "Operador",
  roles: ["operator"],
}

const sesionMultirrol: UsuarioSesion = {
  id: 2,
  email: "multi@museoarte.local",
  fullName: "Multirrol",
  roles: ["operator", "guide"],
}

describe("autorización de sesiones", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
  })

  it("sin sesión lanza error sin_sesion", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    await expect(requerirSesion()).rejects.toMatchObject({
      motivo: "sin_sesion",
    })
    await expect(requerirRol("operator")).rejects.toMatchObject({
      motivo: "sin_sesion",
    })
  })

  it("sesión sin el rol requerido se deniega", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    await expect(requerirRol("curator")).rejects.toMatchObject({
      motivo: "sin_rol",
    })
  })

  it("sesión con el rol requerido se permite", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    await expect(requerirRol("operator")).resolves.toEqual(sesionOperador)
    await expect(requerirSesion()).resolves.toEqual(sesionOperador)
  })

  it("permite la unión de varios roles", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionMultirrol)

    await expect(requerirRol("guide")).resolves.toEqual(sesionMultirrol)
    await expect(requerirRol(["curator", "guide"])).resolves.toEqual(
      sesionMultirrol,
    )
    expect(sesionTieneRol(sesionMultirrol, ["curator", "operator"])).toBe(true)
    expect(sesionTieneRol(sesionMultirrol, "curator")).toBe(false)
  })

  it("rechaza un rol requerido inválido", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    await expect(
      requerirRol("desconocido" as unknown as "operator"),
    ).rejects.toBeInstanceOf(ErrorAutorizacion)
    await expect(
      requerirRol("desconocido" as unknown as "operator"),
    ).rejects.toMatchObject({ motivo: "rol_invalido" })
  })
})
