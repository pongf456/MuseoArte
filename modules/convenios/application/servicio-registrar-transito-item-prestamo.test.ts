import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_CONVENIO_NO_FORMALIZADO,
  MENSAJE_ITEM_NO_SOLICITADO,
  MENSAJE_ITEM_PRESTAMO_INVALIDO,
  MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
} from "../domain/prestamo"
import type {
  RepositorioPrestamos,
  ResultadoTransitoItemPrestamoRepositorio,
} from "../ports/out/repositorio-prestamos"
import { ServicioRegistrarTransitoItemPrestamo } from "./servicio-registrar-transito-item-prestamo"

function crearRepositorio(
  resultado: ResultadoTransitoItemPrestamoRepositorio = {
    estado: "actualizado",
  },
) {
  const marcarItemEnTransito = vi.fn(async () => resultado)
  const repositorio: RepositorioPrestamos = {
    listarItemsPendientesTransito: vi.fn(async () => []),
    marcarItemEnTransito,
    gestionarItemPrestamo: vi.fn(async () => ({
      estado: "actualizado" as const,
      receivedAt: "2026-03-02T10:00:00.000Z",
      returnedAt: null,
    })),
  }
  return { repositorio, marcarItemEnTransito }
}

describe("caso de uso registrar tránsito de ítem de préstamo", () => {
  it("cambia a en tránsito un ítem solicitado de un convenio formalizado", async () => {
    const { repositorio, marcarItemEnTransito } = crearRepositorio()
    const servicio = new ServicioRegistrarTransitoItemPrestamo({
      repositorioPrestamos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
    })

    expect(marcarItemEnTransito).toHaveBeenCalledWith(7, 12)
    expect(resultado).toEqual({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
    })
  })

  it("rechaza convenio no formalizado", async () => {
    const { repositorio } = crearRepositorio({
      estado: "convenio_no_formalizado",
    })
    const servicio = new ServicioRegistrarTransitoItemPrestamo({
      repositorioPrestamos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "convenio_no_formalizado",
      mensaje: MENSAJE_CONVENIO_NO_FORMALIZADO,
    })
  })

  it("rechaza ítem que no está solicitado", async () => {
    const { repositorio } = crearRepositorio({ estado: "item_no_solicitado" })
    const servicio = new ServicioRegistrarTransitoItemPrestamo({
      repositorioPrestamos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 12,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "item_no_solicitado",
      mensaje: MENSAJE_ITEM_NO_SOLICITADO,
    })
  })

  it("rechaza ítem u obra inexistente", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = new ServicioRegistrarTransitoItemPrestamo({
      repositorioPrestamos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      artworkId: 999,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
    })
  })

  it("rechaza identificadores inválidos sin consultar el repositorio", async () => {
    const { repositorio, marcarItemEnTransito } = crearRepositorio()
    const servicio = new ServicioRegistrarTransitoItemPrestamo({
      repositorioPrestamos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      loanAgreementId: 0,
      artworkId: "12",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_ITEM_PRESTAMO_INVALIDO,
    })
    expect(marcarItemEnTransito).not.toHaveBeenCalled()
  })
})
