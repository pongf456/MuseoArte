// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const seleccionarBloquesTrabajoMock = vi.fn()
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
  seleccionarBloquesTrabajo: (...args: unknown[]) =>
    seleccionarBloquesTrabajoMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import { seleccionarBloquesTrabajoAction } from "./actions"

const bloque = {
  horario: { id: 7, day: 2 as const, startTime: "09:00", endTime: "11:00" },
  seleccionado: true,
  maxCapacity: 20,
  tourId: 30,
}

describe("acción de seleccionar bloques de trabajo", () => {
  beforeEach(() => {
    seleccionarBloquesTrabajoMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al guía seleccionar usando el id de su sesión y revalida", async () => {
    requerirRolMock.mockResolvedValue({
      id: 2,
      email: "guia@museoarte.local",
      fullName: "Sofía Vargas",
      roles: ["guide"],
    })
    seleccionarBloquesTrabajoMock.mockResolvedValue({
      ok: true,
      bloques: [bloque],
    })

    const payload = {
      guideId: 999,
      bloques: [{ scheduleId: 7, maxCapacity: 20 }],
    }
    const resultado = await seleccionarBloquesTrabajoAction(payload)

    expect(requerirRolMock).toHaveBeenCalledWith("guide")
    expect(seleccionarBloquesTrabajoMock).toHaveBeenCalledWith(2, payload)
    expect(seleccionarBloquesTrabajoMock.mock.calls[0][0]).toBe(2)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/mi-horario")
    expect(resultado).toEqual({ ok: true, bloques: [bloque] })
  })

  it("rechaza a un rol distinto de guía sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await seleccionarBloquesTrabajoAction({
      bloques: [{ scheduleId: 7, maxCapacity: 20 }],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para seleccionar tu horario.",
    })
    expect(seleccionarBloquesTrabajoMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await seleccionarBloquesTrabajoAction({
      bloques: [{ scheduleId: 7, maxCapacity: 20 }],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para seleccionar tu horario.",
    })
    expect(seleccionarBloquesTrabajoMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({
      id: 2,
      email: "guia@museoarte.local",
      fullName: "Sofía Vargas",
      roles: ["guide"],
    })
    seleccionarBloquesTrabajoMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya seleccionaste este bloque de trabajo.",
    })

    const resultado = await seleccionarBloquesTrabajoAction({
      bloques: [{ scheduleId: 7, maxCapacity: 20 }],
    })

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({
      id: 2,
      email: "guia@museoarte.local",
      fullName: "Sofía Vargas",
      roles: ["guide"],
    })
    seleccionarBloquesTrabajoMock.mockRejectedValue(
      new Error("Falta DATABASE_URL"),
    )
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await seleccionarBloquesTrabajoAction({
      bloques: [{ scheduleId: 7, maxCapacity: 20 }],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudieron seleccionar los bloques. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
