// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const agregarIdiomaGuiaMock = vi.fn()
const eliminarIdiomaGuiaMock = vi.fn()
const requerirRolMock = vi.fn()
const revalidatePathMock = vi.fn()

vi.mock("next/cache", () => ({
  revalidatePath: (ruta: string) => revalidatePathMock(ruta),
}))

vi.mock("@/modules/identidad", () => {
  class ErrorAutorizacion extends Error {
    readonly motivo: string
    constructor(motivo: string, mensaje: string) {
      super(mensaje)
      this.name = "ErrorAutorizacion"
      this.motivo = motivo
    }
  }
  return {
    ErrorAutorizacion,
    requerirRol: (...args: unknown[]) => requerirRolMock(...args),
  }
})

vi.mock("@/modules/guias", () => ({
  agregarIdiomaGuia: (...args: unknown[]) => agregarIdiomaGuiaMock(...args),
  eliminarIdiomaGuia: (...args: unknown[]) => eliminarIdiomaGuiaMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import { agregarIdiomaAction, eliminarIdiomaAction } from "./actions"

const sesionGuia = {
  id: 10,
  email: "guia@museoarte.local",
  fullName: "Sofía Vargas",
  roles: ["guide"],
}

describe("acciones de mis idiomas", () => {
  beforeEach(() => {
    agregarIdiomaGuiaMock.mockReset()
    eliminarIdiomaGuiaMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al guía agregar un idioma usando el id de su sesión y revalida", async () => {
    requerirRolMock.mockResolvedValue(sesionGuia)
    agregarIdiomaGuiaMock.mockResolvedValue({
      ok: true,
      idioma: { id: 1, tag: "en" },
    })

    const payload = { guideId: 999, languageId: 1 }
    const resultado = await agregarIdiomaAction(payload)

    expect(requerirRolMock).toHaveBeenCalledWith("guide")
    expect(agregarIdiomaGuiaMock).toHaveBeenCalledWith(10, payload)
    expect(agregarIdiomaGuiaMock.mock.calls[0][0]).toBe(10)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/mis-idiomas")
    expect(resultado).toEqual({ ok: true, idioma: { id: 1, tag: "en" } })
  })

  it("permite al guía eliminar un idioma usando el id de su sesión y revalida", async () => {
    requerirRolMock.mockResolvedValue(sesionGuia)
    eliminarIdiomaGuiaMock.mockResolvedValue({ ok: true, languageId: 2 })

    const resultado = await eliminarIdiomaAction({ languageId: 2 })

    expect(requerirRolMock).toHaveBeenCalledWith("guide")
    expect(eliminarIdiomaGuiaMock).toHaveBeenCalledWith(10, { languageId: 2 })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/mis-idiomas")
    expect(resultado).toEqual({ ok: true, languageId: 2 })
  })

  it("rechaza a un rol distinto de guía sin invocar los casos de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const agregar = await agregarIdiomaAction({ languageId: 1 })
    const eliminar = await eliminarIdiomaAction({ languageId: 2 })

    const esperado = {
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar tus idiomas.",
    }
    expect(agregar).toEqual(esperado)
    expect(eliminar).toEqual(esperado)
    expect(agregarIdiomaGuiaMock).not.toHaveBeenCalled()
    expect(eliminarIdiomaGuiaMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const agregar = await agregarIdiomaAction({ languageId: 1 })
    const eliminar = await eliminarIdiomaAction({ languageId: 2 })

    const esperado = {
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar tus idiomas.",
    }
    expect(agregar).toEqual(esperado)
    expect(eliminar).toEqual(esperado)
    expect(agregarIdiomaGuiaMock).not.toHaveBeenCalled()
    expect(eliminarIdiomaGuiaMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue(sesionGuia)
    agregarIdiomaGuiaMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Este idioma ya está asignado a tu perfil.",
    })
    eliminarIdiomaGuiaMock.mockResolvedValue({
      ok: false,
      codigo: "no_asignado",
      mensaje:
        "Este idioma no está asignado en tu lista de idiomas de trabajo.",
    })

    const agregar = await agregarIdiomaAction({ languageId: 1 })
    const eliminar = await eliminarIdiomaAction({ languageId: 2 })

    expect(agregar.ok).toBe(false)
    expect(eliminar.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si los casos de uso fallan", async () => {
    requerirRolMock.mockResolvedValue(sesionGuia)
    agregarIdiomaGuiaMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    eliminarIdiomaGuiaMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const agregar = await agregarIdiomaAction({ languageId: 1 })
    const eliminar = await eliminarIdiomaAction({ languageId: 2 })

    expect(agregar).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo agregar el idioma. Inténtalo de nuevo.",
    })
    expect(eliminar).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo eliminar el idioma. Inténtalo de nuevo.",
    })
    if (!agregar.ok) expect(agregar.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
