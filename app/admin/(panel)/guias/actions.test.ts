// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const registrarGuiaMock = vi.fn()
const asignarIdiomasGuiaMock = vi.fn()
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
  registrarGuia: (...args: unknown[]) => registrarGuiaMock(...args),
  asignarIdiomasGuia: (...args: unknown[]) => asignarIdiomasGuiaMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import {
  asignarIdiomasGuiaAction,
  registrarGuiaAction,
} from "./actions"

const guia = {
  id: 4,
  userId: 2,
  names: "Sofía",
  surnames: "Vargas",
  usuarioEmail: "guia@museoarte.local",
  usuarioNombre: "Sofía Vargas Mendoza",
  idiomas: [],
}

describe("acciones de gestión de guías", () => {
  beforeEach(() => {
    registrarGuiaMock.mockReset()
    asignarIdiomasGuiaMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al operador registrar un guía y revalida la página", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    registrarGuiaMock.mockResolvedValue({ ok: true, guia })

    const resultado = await registrarGuiaAction({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas",
    })

    expect(requerirRolMock).toHaveBeenCalledWith("operator")
    expect(registrarGuiaMock).toHaveBeenCalledWith({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas",
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/guias")
    expect(resultado).toEqual({ ok: true, guia })
  })

  it("permite al operador asignar idiomas y revalida la página", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    asignarIdiomasGuiaMock.mockResolvedValue({
      ok: true,
      guia: { ...guia, idiomas: [{ id: 1, tag: "en" }] },
    })

    const resultado = await asignarIdiomasGuiaAction({
      guideId: 4,
      languageIds: [1],
    })

    expect(requerirRolMock).toHaveBeenCalledWith("operator")
    expect(asignarIdiomasGuiaMock).toHaveBeenCalledWith({
      guideId: 4,
      languageIds: [1],
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/guias")
    expect(resultado.ok).toBe(true)
  })

  it("rechaza a un usuario sin rol Operador sin invocar casos de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const registro = await registrarGuiaAction({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas",
    })
    const asignacion = await asignarIdiomasGuiaAction({
      guideId: 4,
      languageIds: [1],
    })

    expect(registro).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar guías.",
    })
    expect(asignacion).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar guías.",
    })
    expect(registrarGuiaMock).not.toHaveBeenCalled()
    expect(asignarIdiomasGuiaMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await registrarGuiaAction({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar guías.",
    })
    expect(registrarGuiaMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    registrarGuiaMock.mockResolvedValue({
      ok: false,
      codigo: "usuario_ya_es_guia",
      mensaje: "El usuario seleccionado ya está registrado como guía.",
    })

    const resultado = await registrarGuiaAction({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas",
    })

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] })
    asignarIdiomasGuiaMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await asignarIdiomasGuiaAction({
      guideId: 4,
      languageIds: [1],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudieron asignar los idiomas. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
