// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"

const solicitarMock = vi.fn()
const registrarRespuestaMock = vi.fn()
const formalizarConvenioMock = vi.fn()
const gestionarItemPrestamoMock = vi.fn()
const cerrarConvenioMock = vi.fn()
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
  solicitarPrestamo: (...args: unknown[]) => solicitarMock(...args),
  registrarRespuestaSolicitudPrestamo: (...args: unknown[]) =>
    registrarRespuestaMock(...args),
  formalizarConvenio: (...args: unknown[]) => formalizarConvenioMock(...args),
  gestionarItemPrestamo: (...args: unknown[]) =>
    gestionarItemPrestamoMock(...args),
  cerrarConvenio: (...args: unknown[]) => cerrarConvenioMock(...args),
}))

import { ErrorAutorizacion } from "@/modules/identidad"
import {
  cerrarConvenioAction,
  formalizarConvenioAction,
  gestionarItemPrestamoAction,
  registrarRespuestaSolicitudPrestamoAction,
  solicitarPrestamoAction,
} from "./actions"

const comando = {
  externalMuseumId: 5,
  exhibitionId: 3,
  startDate: "2026-03-01",
  endDate: "2026-06-30",
  artworkIds: [10, 11],
}

describe("acción de solicitud de préstamo", () => {
  beforeEach(() => {
    solicitarMock.mockReset()
    registrarRespuestaMock.mockReset()
    formalizarConvenioMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador crear la solicitud y revalida listado y detalle", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    solicitarMock.mockResolvedValue({ ok: true, convenioId: 9 })

    const resultado = await solicitarPrestamoAction(comando)

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(solicitarMock).toHaveBeenCalledWith(comando)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios/9")
    expect(resultado).toEqual({ ok: true, convenioId: 9 })
  })

  it("rechaza roles distintos de Curador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await solicitarPrestamoAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar los convenios de préstamo.",
    })
    expect(solicitarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await solicitarPrestamoAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar los convenios de préstamo.",
    })
    expect(solicitarMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    solicitarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "Ya existe un convenio de préstamo para esta exposición y museo externo.",
    })

    const resultado = await solicitarPrestamoAction(comando)

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    solicitarMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await solicitarPrestamoAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo registrar la solicitud de préstamo. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})

describe("acción de registrar respuesta de solicitud de préstamo", () => {
  beforeEach(() => {
    solicitarMock.mockReset()
    registrarRespuestaMock.mockReset()
    formalizarConvenioMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador responder y revalida listado, detalle y obras", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    registrarRespuestaMock.mockResolvedValue({
      ok: true,
      convenioId: 7,
      estado: "approved",
      estadoItems: "requested",
    })

    const resultado = await registrarRespuestaSolicitudPrestamoAction({
      loanAgreementId: 7,
      respuesta: "approved",
    })

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(registrarRespuestaMock).toHaveBeenCalledWith({
      loanAgreementId: 7,
      respuesta: "approved",
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios/7")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(resultado).toEqual({
      ok: true,
      convenioId: 7,
      estado: "approved",
      estadoItems: "requested",
    })
  })

  it("rechaza roles distintos de Curador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await registrarRespuestaSolicitudPrestamoAction({
      loanAgreementId: 7,
      respuesta: "approved",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar los convenios de préstamo.",
    })
    expect(registrarRespuestaMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await registrarRespuestaSolicitudPrestamoAction({
      loanAgreementId: 7,
      respuesta: "rejected",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar los convenios de préstamo.",
    })
    expect(registrarRespuestaMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    registrarRespuestaMock.mockResolvedValue({
      ok: false,
      codigo: "estado_invalido",
      mensaje: "El convenio está en estado «Aprobado».",
    })

    const resultado = await registrarRespuestaSolicitudPrestamoAction({
      loanAgreementId: 7,
      respuesta: "approved",
    })

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    registrarRespuestaMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await registrarRespuestaSolicitudPrestamoAction({
      loanAgreementId: 7,
      respuesta: "approved",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo registrar la respuesta del convenio. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})

describe("acción de formalizar convenio de préstamo", () => {
  beforeEach(() => {
    solicitarMock.mockReset()
    registrarRespuestaMock.mockReset()
    formalizarConvenioMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador formalizar y revalida listado, detalle y obras", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    formalizarConvenioMock.mockResolvedValue({
      ok: true,
      convenioId: 7,
      estado: "formalized",
      signedAt: "2026-02-20",
    })

    const resultado = await formalizarConvenioAction({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(formalizarConvenioMock).toHaveBeenCalledWith({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios/7")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(resultado).toEqual({
      ok: true,
      convenioId: 7,
      estado: "formalized",
      signedAt: "2026-02-20",
    })
  })

  it("rechaza roles distintos de Curador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await formalizarConvenioAction({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar los convenios de préstamo.",
    })
    expect(formalizarConvenioMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await formalizarConvenioAction({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar los convenios de préstamo.",
    })
    expect(formalizarConvenioMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    formalizarConvenioMock.mockResolvedValue({
      ok: false,
      codigo: "estado_invalido",
      mensaje:
        "El convenio está en estado «Solicitado». Solo se puede formalizar un convenio en estado «Aprobado».",
    })

    const resultado = await formalizarConvenioAction({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    formalizarConvenioMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await formalizarConvenioAction({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo formalizar el convenio de préstamo. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})

describe("acción de gestionar ítem de préstamo", () => {
  const comando = {
    loanAgreementId: 7,
    artworkId: 12,
    accion: "recepcion",
  }

  beforeEach(() => {
    solicitarMock.mockReset()
    registrarRespuestaMock.mockReset()
    formalizarConvenioMock.mockReset()
    gestionarItemPrestamoMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador recepcionar un ítem y revalida listado, detalle y obras", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    gestionarItemPrestamoMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
      estado: "received",
      receivedAt: "2026-03-02T10:00:00.000Z",
    })

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(gestionarItemPrestamoMock).toHaveBeenCalledWith(comando)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios/7")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(resultado).toEqual({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
      estado: "received",
      receivedAt: "2026-03-02T10:00:00.000Z",
    })
  })

  it("rechaza roles distintos de Curador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    )

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para gestionar los convenios de préstamo.",
    })
    expect(gestionarItemPrestamoMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await gestionarItemPrestamoAction({
      ...comando,
      accion: "verificacion",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar los convenios de préstamo.",
    })
    expect(gestionarItemPrestamoMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    gestionarItemPrestamoMock.mockResolvedValue({
      ok: false,
      codigo: "estado_item_invalido",
      mensaje:
        "El ítem de préstamo está en estado «Verificado». Solo se puede registrar la recepción de un ítem en estado «Solicitado» o «En tránsito».",
    })

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    gestionarItemPrestamoMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo actualizar el estado de la obra del préstamo. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})

describe("acción de registrar devolución de ítem de préstamo", () => {
  const comando = {
    loanAgreementId: 7,
    artworkId: 12,
    accion: "devolucion",
  }

  beforeEach(() => {
    gestionarItemPrestamoMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador registrar la devolución y revalida listado, detalle y obras", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    gestionarItemPrestamoMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
      estado: "returned",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: "2026-06-29T15:30:00.000Z",
    })

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(gestionarItemPrestamoMock).toHaveBeenCalledWith(comando)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios/7")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(resultado).toEqual({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
      estado: "returned",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: "2026-06-29T15:30:00.000Z",
    })
  })

  it.each(["operator", "inventory_manager", "guide"])(
    "rechaza el rol %s sin invocar el caso de uso",
    async () => {
      requerirRolMock.mockRejectedValue(
        new ErrorAutorizacion("sin_rol", "sin permiso"),
      )

      const resultado = await gestionarItemPrestamoAction(comando)

      expect(resultado).toEqual({
        ok: false,
        codigo: "sin_permiso",
        mensaje: "No tienes permiso para gestionar los convenios de préstamo.",
      })
      expect(gestionarItemPrestamoMock).not.toHaveBeenCalled()
      expect(revalidatePathMock).not.toHaveBeenCalled()
    },
  )

  it("rechaza sin sesión sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar los convenios de préstamo.",
    })
    expect(gestionarItemPrestamoMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    gestionarItemPrestamoMock.mockResolvedValue({
      ok: false,
      codigo: "estado_item_invalido",
      mensaje:
        "El ítem de préstamo está en estado «Devuelto». Solo se puede registrar la devolución de un ítem en estado «Recibido» o «Verificado».",
    })

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(resultado.ok).toBe(false)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si la devolución falla de forma inesperada", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    gestionarItemPrestamoMock.mockRejectedValue(new Error("Falla DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await gestionarItemPrestamoAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo actualizar el estado de la obra del préstamo. Inténtalo de nuevo.",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})

describe("acción de cerrar convenio de préstamo", () => {
  const comando = { loanAgreementId: 7 }

  beforeEach(() => {
    cerrarConvenioMock.mockReset()
    requerirRolMock.mockReset()
    revalidatePathMock.mockReset()
  })

  it("permite al curador cerrar el convenio y revalida listado, detalle y obras", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    cerrarConvenioMock.mockResolvedValue({
      ok: true,
      convenioId: 7,
      estado: "closed",
    })

    const resultado = await cerrarConvenioAction(comando)

    expect(requerirRolMock).toHaveBeenCalledWith("curator")
    expect(cerrarConvenioMock).toHaveBeenCalledWith(comando)
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/convenios/7")
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/obras")
    expect(resultado).toEqual({
      ok: true,
      convenioId: 7,
      estado: "closed",
    })
  })

  it.each(["operator", "inventory_manager", "guide"])(
    "rechaza el rol %s sin invocar el caso de uso",
    async () => {
      requerirRolMock.mockRejectedValue(
        new ErrorAutorizacion("sin_rol", "sin permiso"),
      )

      const resultado = await cerrarConvenioAction(comando)

      expect(resultado).toEqual({
        ok: false,
        codigo: "sin_permiso",
        mensaje: "No tienes permiso para gestionar los convenios de préstamo.",
      })
      expect(cerrarConvenioMock).not.toHaveBeenCalled()
      expect(revalidatePathMock).not.toHaveBeenCalled()
    },
  )

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    )

    const resultado = await cerrarConvenioAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para gestionar los convenios de préstamo.",
    })
    expect(cerrarConvenioMock).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("propaga errores de negocio incluidos ítems pendientes sin revalidar", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    cerrarConvenioMock.mockResolvedValue({
      ok: false,
      codigo: "items_pendientes",
      mensaje:
        "No se puede cerrar el convenio porque hay obras sin devolver. Obras pendientes: «Amanecer» (Recibido).",
      itemsPendientes: [
        { artworkId: 12, artworkName: "Amanecer", status: "received" },
      ],
    })

    const resultado = await cerrarConvenioAction(comando)

    expect(resultado).toMatchObject({
      ok: false,
      codigo: "items_pendientes",
    })
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it("devuelve error comprensible si el caso de uso falla", async () => {
    requerirRolMock.mockResolvedValue({ id: 2, roles: ["curator"] })
    cerrarConvenioMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const resultado = await cerrarConvenioAction(comando)

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo cerrar el convenio de préstamo. Inténtalo de nuevo.",
    })
    if (!resultado.ok) expect(resultado.mensaje).not.toContain("DATABASE_URL")
    expect(revalidatePathMock).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
