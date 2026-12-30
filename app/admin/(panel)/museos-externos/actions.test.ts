// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const registrarMock = vi.fn()
const actualizarMock = vi.fn()
const eliminarMock = vi.fn()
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

vi.mock("@/modules/convenios", () => ({
  registrarMuseoExterno: (...args: unknown[]) => registrarMock(...args),
  actualizarMuseoExterno: (...args: unknown[]) => actualizarMock(...args),
  eliminarMuseoExterno: (...args: unknown[]) => eliminarMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import {
  actualizarMuseoExternoAction,
  eliminarMuseoExternoAction,
  registrarMuseoExternoAction,
} from "./actions"

const museo = { id: 4, name: "Museo del Prado" }

describe("acciones de gestión de museos externos", () => {
  beforeEach(() => {
    registrarMock.mockReset()
    actualizarMock.mockReset()
    eliminarMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador registrar, actualizar y eliminar revalidando la página", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["curator"] })
    registrarMock.mockResolvedValue({ ok: true, museo })
    actualizarMock.mockResolvedValue({
      ok: true,
      museo: { id: 4, name: "Museo del Prado Madrid" },
    })
    eliminarMock.mockResolvedValue({ ok: true, id: 4 })

    const registro = await registrarMuseoExternoAction({
      name: "Museo del Prado",
    })
    const actualizacion = await actualizarMuseoExternoAction({
      id: 4,
      name: "Museo del Prado Madrid",
    })
    const eliminacion = await eliminarMuseoExternoAction(4)

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(registrarMock).toHaveBeenCalledWith({ name: "Museo del Prado" })
    expect(actualizarMock).toHaveBeenCalledWith({
      id: 4,
      name: "Museo del Prado Madrid",
    })
    expect(eliminarMock).toHaveBeenCalledWith({ id: 4 })
    expect(revalidatePathMock).toHaveBeenCalledTimes(3)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/museos-externos")
    expect(registro.ok).toBe(true)
    expect(actualizacion.ok).toBe(true)
    expect(eliminacion).toEqual({ ok: true, id: 4 })
  })

  it("rechaza a un usuario sin rol Curador sin invocar casos de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const registro = await registrarMuseoExternoAction({ name: "Museo" })
    const actualizacion = await actualizarMuseoExternoAction({
      id: 4,
      name: "Museo",
    })
    const eliminacion = await eliminarMuseoExternoAction(4)

    const esperado = {
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar los museos externos.",
    }
    expect(registro).toEqual(esperado)
    expect(actualizacion).toEqual(esperado)
    expect(eliminacion).toEqual(esperado)
    expect(registrarMock).not.toHaveBeenCalled()
    expect(actualizarMock).not.toHaveBeenCalled()
    expect(eliminarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await registrarMuseoExternoAction({ name: "Museo" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar los museos externos.",
    })
    expect(registrarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["curator"] })
    registrarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe un museo externo con ese nombre.",
    })
    eliminarMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje: "Tiene obras o convenios asociados.",
    })

    const registro = await registrarMuseoExternoAction({ name: "Museo" })
    const eliminacion = await eliminarMuseoExternoAction(4)

    expect(registro.ok).toBe(false)
    expect(eliminacion.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["curator"] })
    actualizarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await actualizarMuseoExternoAction({
      id: 4,
      name: "Museo",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar el museo externo. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
