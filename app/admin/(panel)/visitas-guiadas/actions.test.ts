// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const programarVisitaGuiadaMock = vi.fn()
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
  programarVisitaGuiada: (...args: unknown[]) =>
    programarVisitaGuiadaMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import { programarVisitaGuiadaAction } from "./actions"

const visita = {
  id: 20,
  guideId: 4,
  scheduleId: 7,
  maxCapacity: 20,
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
}

describe("acción de programar visita guiada", () => {
  beforeEach(() => {
    programarVisitaGuiadaMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al operador programar una visita y revalida la página", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    programarVisitaGuiadaMock.mockResolvedValue({ ok: true, visita })

    const resultado = await programarVisitaGuiadaAction({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(requerirRolMock).toHaveBeenCalledWith("operator")
    expect(programarVisitaGuiadaMock).toHaveBeenCalledWith({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/visitas-guiadas")
    expect(resultado).toEqual({ ok: true, visita })
  })

  it("rechaza a un usuario sin rol Operador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await programarVisitaGuiadaAction({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para programar visitas guiadas.",
    })
    expect(programarVisitaGuiadaMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await programarVisitaGuiadaAction({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para programar visitas guiadas.",
    })
    expect(programarVisitaGuiadaMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    programarVisitaGuiadaMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje:
        "El guía ya tiene una visita programada en ese horario. Elige otro horario o guía.",
    })

    const resultado = await programarVisitaGuiadaAction({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    programarVisitaGuiadaMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await programarVisitaGuiadaAction({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo programar la visita guiada. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
