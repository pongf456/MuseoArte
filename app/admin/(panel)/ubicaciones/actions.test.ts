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

vi.mock("@/modules/inventario", () => ({
  registrarUbicacion: (...args: unknown[]) => registrarMock(...args),
  actualizarUbicacion: (...args: unknown[]) => actualizarMock(...args),
  eliminarUbicacion: (...args: unknown[]) => eliminarMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import {
  actualizarUbicacionAction,
  eliminarUbicacionAction,
  registrarUbicacionAction,
} from "./actions"

const ubicacion = { id: 4, name: "Sala central", type: "room" as const }

describe("acciones de gestión de ubicaciones", () => {
  beforeEach(() => {
    registrarMock.mockReset()
    actualizarMock.mockReset()
    eliminarMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador registrar, actualizar y eliminar revalidando la página", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["curator"] })
    registrarMock.mockResolvedValue({ ok: true, ubicacion })
    actualizarMock.mockResolvedValue({
      ok: true,
      ubicacion: { id: 4, name: "Bóveda central", type: "vault" },
    })
    eliminarMock.mockResolvedValue({ ok: true, id: 4 })

    const registro = await registrarUbicacionAction({
      name: "Sala central",
      type: "room",
    })
    const actualizacion = await actualizarUbicacionAction({
      id: 4,
      name: "Bóveda central",
      type: "vault",
    })
    const eliminacion = await eliminarUbicacionAction(4)

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(registrarMock).toHaveBeenCalledWith({
      name: "Sala central",
      type: "room",
    })
    expect(actualizarMock).toHaveBeenCalledWith({
      id: 4,
      name: "Bóveda central",
      type: "vault",
    })
    expect(eliminarMock).toHaveBeenCalledWith({ id: 4 })
    expect(revalidatePathMock).toHaveBeenCalledTimes(3)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/ubicaciones")
    expect(registro.ok).toBe(true)
    expect(actualizacion.ok).toBe(true)
    expect(eliminacion).toEqual({ ok: true, id: 4 })
  })

  it("rechaza al encargado de inventario y a roles sin permiso en las mutaciones", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const registro = await registrarUbicacionAction({ name: "Sala" })
    const actualizacion = await actualizarUbicacionAction({
      id: 4,
      name: "Sala",
    })
    const eliminacion = await eliminarUbicacionAction(4)

    const esperado = {
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar las ubicaciones.",
    }
    expect(registro).toEqual(esperado)
    expect(actualizacion).toEqual(esperado)
    expect(eliminacion).toEqual(esperado)
    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(registrarMock).not.toHaveBeenCalled()
    expect(actualizarMock).not.toHaveBeenCalled()
    expect(eliminarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await registrarUbicacionAction({ name: "Sala" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar las ubicaciones.",
    })
    expect(registrarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["curator"] })
    registrarMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la ubicación.",
      errores: { type: "Selecciona un tipo de ubicación válido (Sala o Bóveda)." },
    })
    actualizarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe una ubicación con ese nombre.",
    })
    eliminarMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje: "No se puede eliminar la ubicación porque tiene obras asignadas.",
    })

    const registro = await registrarUbicacionAction({
      name: "Sala",
      type: "deposito",
    })
    const actualizacion = await actualizarUbicacionAction({
      id: 4,
      name: "Sala central",
    })
    const eliminacion = await eliminarUbicacionAction(4)

    expect(registro.ok).toBe(false)
    expect(actualizacion.ok).toBe(false)
    expect(eliminacion.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["curator"] })
    actualizarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    registrarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    eliminarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const registro = await registrarUbicacionAction({
      name: "Sala",
      type: "room",
    })
    const actualizacion = await actualizarUbicacionAction({
      id: 4,
      name: "Sala",
      type: "room",
    })
    const eliminacion = await eliminarUbicacionAction(4)

    expect(registro).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar la ubicación. Inténtalo de nuevo.",
    })
    expect(actualizacion).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar la ubicación. Inténtalo de nuevo.",
    })
    expect(eliminacion).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo eliminar la ubicación. Inténtalo de nuevo.",
    })
    if (!actualizacion.ok) {
      expect(actualizacion.mensaje).not.toContain("DATABASE_URL")
    }
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
