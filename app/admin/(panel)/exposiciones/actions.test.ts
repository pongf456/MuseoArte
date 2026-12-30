// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const registrarMock = vi.fn()
const actualizarMock = vi.fn()
const eliminarMock = vi.fn()
const asignarMock = vi.fn()
const desasignarMock = vi.fn()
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

vi.mock("@/modules/catalogo", () => ({
  registrarExposicion: (...args: unknown[]) => registrarMock(...args),
  actualizarExposicion: (...args: unknown[]) => actualizarMock(...args),
  eliminarExposicion: (...args: unknown[]) => eliminarMock(...args),
  asignarObrasExposicion: (...args: unknown[]) => asignarMock(...args),
  desasignarObraExposicion: (...args: unknown[]) => desasignarMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import {
  actualizarExposicionAction,
  asignarObrasExposicionAction,
  desasignarObraExposicionAction,
  eliminarExposicionAction,
  registrarExposicionAction,
} from "./actions"

const exposicion = {
  id: 4,
  title: "Luz y materia",
  type: "temporary" as const,
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
}

describe("acciones de gestión de exposiciones", () => {
  beforeEach(() => {
    registrarMock.mockReset()
    actualizarMock.mockReset()
    eliminarMock.mockReset()
    asignarMock.mockReset()
    desasignarMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador registrar, actualizar y cancelar revalidando la página", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    registrarMock.mockResolvedValue({ ok: true, exposicion })
    actualizarMock.mockResolvedValue({
      ok: true,
      exposicion: { ...exposicion, title: "Luz y materia II" },
    })
    eliminarMock.mockResolvedValue({ ok: true, id: 4 })

    const registro = await registrarExposicionAction({
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })
    const actualizacion = await actualizarExposicionAction({
      id: 4,
      title: "Luz y materia II",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })
    const eliminacion = await eliminarExposicionAction(4)

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(registrarMock).toHaveBeenCalledWith({
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })
    expect(actualizarMock).toHaveBeenCalledWith({
      id: 4,
      title: "Luz y materia II",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })
    expect(eliminarMock).toHaveBeenCalledWith({ id: 4 })
    expect(revalidatePathMock).toHaveBeenCalledTimes(3)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/exposiciones")
    expect(registro.ok).toBe(true)
    expect(actualizacion.ok).toBe(true)
    expect(eliminacion).toEqual({ ok: true, id: 4 })
  })

  it("rechaza a un usuario sin rol Curador sin invocar casos de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const registro = await registrarExposicionAction({ title: "Exposición" })
    const actualizacion = await actualizarExposicionAction({
      id: 4,
      title: "Exposición",
    })
    const eliminacion = await eliminarExposicionAction(4)

    const esperado = {
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar las exposiciones.",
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

    const resultado = await registrarExposicionAction({ title: "Exposición" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar las exposiciones.",
    })
    expect(registrarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    registrarMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la exposición.",
      errores: { endDate: "La fecha de fin debe ser posterior a la fecha de inicio." },
    })
    eliminarMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje:
        "No se puede cancelar la exposición porque tiene boletos o convenios de préstamo asociados.",
    })

    const registro = await registrarExposicionAction({ title: "Exposición" })
    const eliminacion = await eliminarExposicionAction(4)

    expect(registro.ok).toBe(false)
    expect(eliminacion.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    actualizarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await actualizarExposicionAction({
      id: 4,
      title: "Exposición",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar la exposición. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })

  it("asigna y desasocia obras revalidando backoffice y catálogo público", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    asignarMock.mockResolvedValue({
      ok: true,
      exhibitionId: 4,
      artworkIds: [10, 11],
    })
    desasignarMock.mockResolvedValue({
      ok: true,
      exhibitionId: 4,
      artworkId: 10,
    })

    const asignacion = await asignarObrasExposicionAction({
      exhibitionId: 4,
      artworkIds: [10, 11],
    })
    const desasignacion = await desasignarObraExposicionAction({
      exhibitionId: 4,
      artworkId: 10,
    })

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(asignarMock).toHaveBeenCalledWith({
      exhibitionId: 4,
      artworkIds: [10, 11],
    })
    expect(desasignarMock).toHaveBeenCalledWith({
      exhibitionId: 4,
      artworkId: 10,
    })
    expect(asignacion).toEqual({
      ok: true,
      exhibitionId: 4,
      artworkIds: [10, 11],
    })
    expect(desasignacion).toEqual({
      ok: true,
      exhibitionId: 4,
      artworkId: 10,
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/exposiciones/4")
    expect(revalidatePathMock).toHaveBeenCalledWith("/exposiciones/4")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/exposiciones")
  })

  it("rechaza asignar y desasociar a un usuario sin rol Curador", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const asignacion = await asignarObrasExposicionAction({
      exhibitionId: 4,
      artworkIds: [10],
    })
    const desasignacion = await desasignarObraExposicionAction({
      exhibitionId: 4,
      artworkId: 10,
    })

    const esperado = {
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar las exposiciones.",
    }
    expect(asignacion).toEqual(esperado)
    expect(desasignacion).toEqual(esperado)
    expect(asignarMock).not.toHaveBeenCalled()
    expect(desasignarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio al asignar o desasociar sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    asignarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "La obra seleccionada ya está asignada a esta exposición.",
    })
    desasignarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra no está asignada a esta exposición.",
    })

    const asignacion = await asignarObrasExposicionAction({
      exhibitionId: 4,
      artworkIds: [10],
    })
    const desasignacion = await desasignarObraExposicionAction({
      exhibitionId: 4,
      artworkId: 10,
    })

    expect(asignacion.ok).toBe(false)
    expect(desasignacion.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si falla la asignación o desasociación", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    asignarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    desasignarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const asignacion = await asignarObrasExposicionAction({
      exhibitionId: 4,
      artworkIds: [10],
    })
    const desasignacion = await desasignarObraExposicionAction({
      exhibitionId: 4,
      artworkId: 10,
    })

    expect(asignacion).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudieron asignar las obras. Inténtalo de nuevo.",
    })
    expect(desasignacion).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo desasociar la obra. Inténtalo de nuevo.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
