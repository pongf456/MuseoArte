// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const registrarHorarioMock = vi.fn()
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
  registrarHorario: (...args: unknown[]) => registrarHorarioMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import { registrarHorarioAction } from "./actions"

describe("acción de registrar horario", () => {
  beforeEach(() => {
    registrarHorarioMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al operador registrar y revalida la página", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    registrarHorarioMock.mockResolvedValue({
      ok: true,
      horario: { id: 5, day: 2, startTime: "09:00", endTime: "11:00" },
    })

    const resultado = await registrarHorarioAction({
      day: 2,
      startTime: "09:00",
      endTime: "11:00",
    })

    expect(requerirRolMock).toHaveBeenCalledWith("operator")
    expect(registrarHorarioMock).toHaveBeenCalledWith({
      day: 2,
      startTime: "09:00",
      endTime: "11:00",
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/horarios")
    expect(resultado).toEqual({
      ok: true,
      horario: { id: 5, day: 2, startTime: "09:00", endTime: "11:00" },
    })
  })

  it("rechaza a un usuario sin rol Operador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await registrarHorarioAction({
      day: 1,
      startTime: "09:00",
      endTime: "11:00",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar horarios.",
    })
    expect(registrarHorarioMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await registrarHorarioAction({
      day: 1,
      startTime: "09:00",
      endTime: "11:00",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar horarios.",
    })
    expect(registrarHorarioMock).not.toHaveBeenCalled()
  })

  it("propaga validación y duplicado sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    registrarHorarioMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe un horario para ese día con la misma hora de inicio y de fin",
    })

    const resultado = await registrarHorarioAction({
      day: 1,
      startTime: "09:00",
      endTime: "11:00",
    })

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    registrarHorarioMock.mockRejectedValue(
      new Error("Falta DATABASE_URL"),
    )
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await registrarHorarioAction({
      day: 1,
      startTime: "09:00",
      endTime: "11:00",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar el horario. Inténtalo de nuevo.",
    })
    expect(resultado.ok).toBe(false)
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
