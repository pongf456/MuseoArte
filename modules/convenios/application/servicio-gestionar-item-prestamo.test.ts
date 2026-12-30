import { describe, expect, it, vi } from "vitest"
import {
  ETIQUETAS_ESTADO_CONVENIO,
  ETIQUETAS_ESTADO_ITEM_PRESTAMO,
  MENSAJE_ACCION_ITEM_PRESTAMO_INVALIDA,
  MENSAJE_CONVENIO_NO_FORMALIZADO_DEVOLUCION,
  MENSAJE_CONVENIO_NO_FORMALIZADO_ITEM,
  MENSAJE_DEVOLUCION_FECHA_INVALIDA,
  MENSAJE_ITEM_NO_DEVOLUBLE,
  MENSAJE_ITEM_NO_RECEPCIONABLE,
  MENSAJE_ITEM_NO_VERIFICABLE,
  MENSAJE_ITEM_PRESTAMO_INVALIDO,
  MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
  MENSAJE_ITEM_SIN_RECEPCION,
  type EstadoConvenio,
  type EstadoItemPrestamo,
} from "../domain/prestamo"
import type {
  RepositorioPrestamos,
  ResultadoGestionItemPrestamoRepositorio,
} from "../ports/out/repositorio-prestamos"
import { ServicioGestionarItemPrestamo } from "./servicio-gestionar-item-prestamo"

function crearRepositorio(
  resultado: ResultadoGestionItemPrestamoRepositorio = {
    estado: "actualizado",
    receivedAt: "2026-03-02T10:00:00.000Z",
    returnedAt: null,
  },
) {
  const gestionarItemPrestamo = vi.fn(async () => resultado)
  const repositorio: RepositorioPrestamos = {
    listarItemsPendientesTransito: vi.fn(async () => []),
    marcarItemEnTransito: vi.fn(async () => ({
      estado: "no_encontrado" as const,
    })),
    gestionarItemPrestamo,
  }
  return { repositorio, gestionarItemPrestamo }
}

function crearServicio(repositorio: RepositorioPrestamos) {
  return new ServicioGestionarItemPrestamo({
    repositorioPrestamos: repositorio,
  })
}

describe("caso de uso gestionar ítem de préstamo", () => {
  it("registra la recepción de un ítem y devuelve estado y fecha", async () => {
    const { repositorio, gestionarItemPrestamo } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
    })

    expect(gestionarItemPrestamo).toHaveBeenCalledWith(7, 12, "recepcion")
    expect(resultado).toEqual({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
      estado: "received",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: null,
    })
  })

  it("registra la verificación de un ítem recibido conservando la fecha", async () => {
    const { repositorio, gestionarItemPrestamo } = crearRepositorio({
      estado: "actualizado",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: null,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "verificacion",
    })

    expect(gestionarItemPrestamo).toHaveBeenCalledWith(7, 12, "verificacion")
    expect(resultado).toEqual({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
      accion: "verificacion",
      estado: "verified",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: null,
    })
  })

  it.each<EstadoConvenio>([
    "requested",
    "approved",
    "rejected",
    "closed",
  ])("rechaza ítems de convenio en estado %s", async (estadoConvenio) => {
    const { repositorio } = crearRepositorio({
      estado: "convenio_no_formalizado",
      estadoConvenio,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
    })

    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.codigo).toBe("estado_convenio_invalido")
      expect(resultado.mensaje).toContain(
        ETIQUETAS_ESTADO_CONVENIO[estadoConvenio],
      )
      expect(resultado.mensaje).toContain(MENSAJE_CONVENIO_NO_FORMALIZADO_ITEM)
    }
  })

  it.each<EstadoItemPrestamo>([
    "received",
    "verified",
    "returned",
    "rejected",
  ])("rechaza recepcionar un ítem en estado %s", async (estadoItem) => {
    const { repositorio } = crearRepositorio({
      estado: "item_estado_invalido",
      estadoItem,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "recepcion",
    })

    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.codigo).toBe("estado_item_invalido")
      expect(resultado.mensaje).toContain(
        ETIQUETAS_ESTADO_ITEM_PRESTAMO[estadoItem],
      )
      expect(resultado.mensaje).toContain(MENSAJE_ITEM_NO_RECEPCIONABLE)
    }
  })

  it.each<EstadoItemPrestamo>([
    "requested",
    "in_transit",
    "verified",
    "returned",
    "rejected",
  ])("rechaza verificar un ítem en estado %s", async (estadoItem) => {
    const { repositorio } = crearRepositorio({
      estado: "item_estado_invalido",
      estadoItem,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "verificacion",
    })

    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.codigo).toBe("estado_item_invalido")
      expect(resultado.mensaje).toContain(
        ETIQUETAS_ESTADO_ITEM_PRESTAMO[estadoItem],
      )
      expect(resultado.mensaje).toContain(MENSAJE_ITEM_NO_VERIFICABLE)
    }
  })

  it("rechaza un ítem inexistente o que no pertenece al convenio", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 999,
      accion: "recepcion",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
    })
  })

  it("rechaza identificadores inválidos sin consultar el repositorio", async () => {
    const { repositorio, gestionarItemPrestamo } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    for (const comando of [
      { loanAgreementId: 0, artworkId: 12, accion: "recepcion" },
      { loanAgreementId: 7, artworkId: -1, accion: "recepcion" },
      { loanAgreementId: "7", artworkId: 12, accion: "recepcion" },
      { loanAgreementId: 7, artworkId: 1.5, accion: "verificacion" },
    ]) {
      const resultado = await servicio.ejecutar(comando)

      expect(resultado).toEqual({
        ok: false,
        codigo: "validacion",
        mensaje: MENSAJE_ITEM_PRESTAMO_INVALIDO,
      })
    }
    expect(gestionarItemPrestamo).not.toHaveBeenCalled()
  })

  it("rechaza una acción inválida sin consultar el repositorio", async () => {
    const { repositorio, gestionarItemPrestamo } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "cancelacion",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_ACCION_ITEM_PRESTAMO_INVALIDA,
    })
    expect(gestionarItemPrestamo).not.toHaveBeenCalled()
  })

  it("registra la devolución de un ítem conservando la recepción y asigna la devolución", async () => {
    const { repositorio, gestionarItemPrestamo } = crearRepositorio({
      estado: "actualizado",
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: "2026-06-29T15:30:00.000Z",
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
    })

    expect(gestionarItemPrestamo).toHaveBeenCalledWith(7, 12, "devolucion")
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

  it.each<EstadoConvenio>([
    "requested",
    "approved",
    "rejected",
    "closed",
  ])(
    "rechaza devolver un ítem de convenio en estado %s",
    async (estadoConvenio) => {
      const { repositorio } = crearRepositorio({
        estado: "convenio_no_formalizado",
        estadoConvenio,
      })
      const servicio = crearServicio(repositorio)

      const resultado = await servicio.ejecutar({
        loanAgreementId: 7,
        artworkId: 12,
        accion: "devolucion",
      })

      expect(resultado.ok).toBe(false)
      if (!resultado.ok) {
        expect(resultado.codigo).toBe("estado_convenio_invalido")
        expect(resultado.mensaje).toContain(
          ETIQUETAS_ESTADO_CONVENIO[estadoConvenio],
        )
        expect(resultado.mensaje).toContain(
          MENSAJE_CONVENIO_NO_FORMALIZADO_DEVOLUCION,
        )
      }
    },
  )

  it.each<EstadoItemPrestamo>([
    "requested",
    "in_transit",
    "returned",
    "rejected",
  ])("rechaza devolver un ítem en estado %s", async (estadoItem) => {
    const { repositorio } = crearRepositorio({
      estado: "item_estado_invalido",
      estadoItem,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
    })

    expect(resultado.ok).toBe(false)
    if (!resultado.ok) {
      expect(resultado.codigo).toBe("estado_item_invalido")
      expect(resultado.mensaje).toContain(
        ETIQUETAS_ESTADO_ITEM_PRESTAMO[estadoItem],
      )
      expect(resultado.mensaje).toContain(MENSAJE_ITEM_NO_DEVOLUBLE)
    }
  })

  it("rechaza devolver un ítem sin fecha de recepción", async () => {
    const { repositorio } = crearRepositorio({
      estado: "item_sin_recepcion",
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "estado_item_invalido",
      mensaje: MENSAJE_ITEM_SIN_RECEPCION,
    })
  })

  it("rechaza una devolución con fecha anterior a la recepción", async () => {
    const { repositorio } = crearRepositorio({
      estado: "fechas_invalidas",
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
      accion: "devolucion",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "fechas_invalidas",
      mensaje: MENSAJE_DEVOLUCION_FECHA_INVALIDA,
    })
  })

  it("propaga errores inesperados del repositorio", async () => {
    const { repositorio, gestionarItemPrestamo } = crearRepositorio()
    gestionarItemPrestamo.mockRejectedValue(new Error("Falla de conexión"))
    const servicio = crearServicio(repositorio)

    await expect(
      servicio.ejecutar({
        loanAgreementId: 7,
        artworkId: 12,
        accion: "recepcion",
      }),
    ).rejects.toThrow("Falla de conexión")
    await expect(
      servicio.ejecutar({
        loanAgreementId: 7,
        artworkId: 12,
        accion: "devolucion",
      }),
    ).rejects.toThrow("Falla de conexión")
  })
})
