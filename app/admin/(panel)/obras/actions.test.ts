// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const registrarObraMock = vi.fn()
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
}))

vi.mock("@/modules/convenios", () => ({
  registrarTransitoItemPrestamo: (...args: unknown[]) =>
    registrarTransitoMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import { registrarObraAction, registrarTransitoItemAction } from "./actions"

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
    registrarTransitoMock.mockReset()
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
