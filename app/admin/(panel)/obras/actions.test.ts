// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const registrarObraMock = vi.fn()
const actualizarObraMock = vi.fn()
const eliminarObraMock = vi.fn()
const reubicarObraMock = vi.fn()
const registrarTransitoMock = vi.fn()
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
  registrarObra: (...args: unknown[]) => registrarObraMock(...args),
  actualizarObra: (...args: unknown[]) => actualizarObraMock(...args),
  eliminarObra: (...args: unknown[]) => eliminarObraMock(...args),
  reubicarObra: (...args: unknown[]) => reubicarObraMock(...args),
}))

vi.mock("@/modules/convenios", () => ({
  registrarTransitoItemPrestamo: (...args: unknown[]) =>
    registrarTransitoMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import {
  actualizarObraAction,
  eliminarObraAction,
  registrarObraAction,
  registrarTransitoItemAction,
  reubicarObraAction,
} from "./actions"

const obra = {
  id: 31,
  name: "Mural del río",
  author: "Elena Ríos",
  type: "painting" as const,
  artisticMovement: "Muralismo",
  creationYear: 1984,
  conservationStatus: "Bueno",
  displayDate: null,
  insuredValue: 120000,
  isOwned: true,
  location: { id: 1, name: "Sala Principal" },
}

describe("acciones de gestión de obras", () => {
  beforeEach(() => {
    registrarObraMock.mockReset()
    actualizarObraMock.mockReset()
    eliminarObraMock.mockReset()
    registrarTransitoMock.mockReset()
    reubicarObraMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al encargado de inventario registrar obra y tránsito revalidando vistas", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    registrarObraMock.mockResolvedValue({ ok: true, obra })
    registrarTransitoMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
    })

    const registro = await registrarObraAction({ name: "Mural del río" })
    const transito = await registrarTransitoItemAction({
      loanAgreementId: 7,
      artworkId: 12,
    })

    expect(requerirRolMock).toHaveBeenCalledWith("inventory_manager")
    expect(registrarObraMock).toHaveBeenCalledWith({ name: "Mural del río" })
    expect(registrarTransitoMock).toHaveBeenCalledWith({
      loanAgreementId: 7,
      artworkId: 12,
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras/31")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras/12")
    expect(registro).toEqual({ ok: true, obra })
    expect(transito).toEqual({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
    })
  })

  it("rechaza al curador y a otros roles sin invocar casos de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const registro = await registrarObraAction({ name: "Mural del río" })
    const transito = await registrarTransitoItemAction({
      loanAgreementId: 7,
      artworkId: 12,
    })

    const esperado = {
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar el inventario de obras.",
    }
    expect(registro).toEqual(esperado)
    expect(transito).toEqual(esperado)
    expect(requerirRolMock).toHaveBeenCalledWith("inventory_manager")
    expect(registrarObraMock).not.toHaveBeenCalled()
    expect(registrarTransitoMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await registrarObraAction({ name: "Mural del río" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar el inventario de obras.",
    })
    expect(registrarObraMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    registrarObraMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la obra.",
      errores: { locationId: "La ubicación seleccionada ya no está disponible." },
    })
    registrarTransitoMock.mockResolvedValue({
      ok: false,
      codigo: "convenio_no_formalizado",
      mensaje: "El convenio de préstamo no está formalizado.",
    })

    const registro = await registrarObraAction({ name: "Mural" })
    const transito = await registrarTransitoItemAction({
      loanAgreementId: 7,
      artworkId: 12,
    })

    expect(registro.ok).toBe(false)
    expect(transito.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("permite al encargado actualizar obra revalidando listado y detalle", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    actualizarObraMock.mockResolvedValue({ ok: true, obra })

    const resultado = await actualizarObraAction({ id: 31, name: "Mural" })

    expect(requerirRolMock).toHaveBeenCalledWith("inventory_manager")
    expect(actualizarObraMock).toHaveBeenCalledWith({ id: 31, name: "Mural" })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras/31")
    expect(resultado).toEqual({ ok: true, obra })
  })

  it("rechaza actualización al curador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await actualizarObraAction({ id: 31, name: "Mural" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar el inventario de obras.",
    })
    expect(actualizarObraMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga obra no encontrada al actualizar sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    actualizarObraMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra ya no está disponible.",
    })

    const resultado = await actualizarObraAction({ id: 999, name: "Mural" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra ya no está disponible.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si falla la actualización de obra", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    actualizarObraMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await actualizarObraAction({ id: 31, name: "Mural" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar la obra. Inténtalo de nuevo.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })

  it("permite al encargado eliminar obra revalidando listado, detalle y exposiciones afectadas", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    eliminarObraMock.mockResolvedValue({
      ok: true,
      id: 31,
      exposicionIds: [3, 8],
    })

    const resultado = await eliminarObraAction(31)

    expect(requerirRolMock).toHaveBeenCalledWith("inventory_manager")
    expect(eliminarObraMock).toHaveBeenCalledWith({ id: 31 })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras/31")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/exposiciones")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/exposiciones/3")
    expect(revalidatePathMock).toHaveBeenCalledWith("/exposiciones/3")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/exposiciones/8")
    expect(revalidatePathMock).toHaveBeenCalledWith("/exposiciones/8")
    expect(resultado).toEqual({ ok: true, id: 31 })
  })

  it("rechaza la eliminación al curador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await eliminarObraAction(31)

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar el inventario de obras.",
    })
    expect(eliminarObraMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga bloqueo por préstamo y obra no encontrada al eliminar sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    eliminarObraMock.mockResolvedValue({
      ok: false,
      codigo: "referenciado",
      mensaje: "No se puede eliminar la obra porque pertenece a un préstamo.",
    })

    const bloqueada = await eliminarObraAction(31)
    expect(bloqueada).toEqual({
      ok: false,
      codigo: "referenciado",
      mensaje: "No se puede eliminar la obra porque pertenece a un préstamo.",
    })

    eliminarObraMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra ya no está disponible.",
    })
    const ausente = await eliminarObraAction(999)
    expect(ausente).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra ya no está disponible.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si falla la eliminación de obra", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    eliminarObraMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await eliminarObraAction(31)

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo eliminar la obra. Inténtalo de nuevo.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })

  it("permite al encargado reubicar obra revalidando obras, detalle, reubicación y ubicaciones", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    reubicarObraMock.mockResolvedValue({ ok: true, obra })

    const resultado = await reubicarObraAction({
      artworkId: 31,
      locationId: 2,
    })

    expect(requerirRolMock).toHaveBeenCalledWith("inventory_manager")
    expect(reubicarObraMock).toHaveBeenCalledWith({
      artworkId: 31,
      locationId: 2,
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras/31")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras/reubicar")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/ubicaciones")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/exposiciones")
    expect(revalidatePathMock).toHaveBeenCalledWith(
      "/admin/(panel)/exposiciones/[id]",
    )
    expect(resultado).toEqual({ ok: true, obra })
  })

  it("rechaza la reubicación al curador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await reubicarObraAction({
      artworkId: 31,
      locationId: 2,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar el inventario de obras.",
    })
    expect(reubicarObraMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga rechazos de reubicación sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    reubicarObraMock.mockResolvedValue({
      ok: false,
      codigo: "no_en_transito",
      mensaje:
        "Solo se pueden reubicar obras en tránsito con un préstamo activo.",
    })

    const sinTransito = await reubicarObraAction({
      artworkId: 31,
      locationId: 2,
    })
    expect(sinTransito).toEqual({
      ok: false,
      codigo: "no_en_transito",
      mensaje:
        "Solo se pueden reubicar obras en tránsito con un préstamo activo.",
    })

    reubicarObraMock.mockResolvedValue({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la reubicación.",
      errores: {
        locationId: "La ubicación seleccionada ya no está disponible.",
      },
    })
    const ubicacionInvalida = await reubicarObraAction({
      artworkId: 31,
      locationId: 99,
    })
    expect(ubicacionInvalida.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si falla la reubicación", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    reubicarObraMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await reubicarObraAction({
      artworkId: 31,
      locationId: 2,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo reubicar la obra. Inténtalo de nuevo.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })

  it("devuelve error comprensible si los casos de uso fallan", async () => {
    requerirRolMock.mockResolvedValue({
      id: 3,
      roles: ["inventory_manager"],
    })
    registrarObraMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    registrarTransitoMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const registro = await registrarObraAction({ name: "Mural" })
    const transito = await registrarTransitoItemAction({
      loanAgreementId: 7,
      artworkId: 12,
    })

    expect(registro).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar la obra. Inténtalo de nuevo.",
    })
    expect(transito).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo registrar el tránsito del ítem de préstamo. Inténtalo de nuevo.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
