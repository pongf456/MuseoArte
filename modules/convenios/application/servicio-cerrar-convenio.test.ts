import { describe, expect, it, vi } from "vitest"
import {
  ETIQUETAS_ESTADO_CONVENIO,
  MENSAJE_CONVENIO_INVALIDO,
  MENSAJE_CONVENIO_ITEMS_PENDIENTES_CIERRE,
  MENSAJE_CONVENIO_NO_FORMALIZADO_CIERRE,
  MENSAJE_CONVENIO_NO_ENCONTRADO,
  type EstadoConvenio,
  type ItemPrestamoPendienteCierre,
} from "../domain/prestamo"
import type {
  RepositorioConvenios,
  ResultadoCierreConvenioRepositorio,
} from "../ports/out/repositorio-convenios"
import { ServicioCerrarConvenio } from "./servicio-cerrar-convenio"

function crearRepositorio(
  resultado: ResultadoCierreConvenioRepositorio = {
    estado: "actualizado",
    convenio: {
      id: 7,
      externalMuseumId: 5,
      exhibitionId: 3,
      status: "closed",
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: "2026-02-20",
    },
  },
) {
  const cerrarConvenio = vi.fn(async () => resultado)
  const repositorio: RepositorioConvenios = {
    listar: vi.fn(async () => []),
    obtenerDetalle: vi.fn(async () => null),
    existeConvenio: vi.fn(async () => false),
    existeMuseoExterno: vi.fn(async () => true),
    obtenerExposicion: vi.fn(async () => null),
    obtenerObras: vi.fn(async () => []),
    crearSolicitud: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    registrarRespuesta: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    formalizarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    cerrarConvenio,
  }
  return { repositorio, cerrarConvenio }
}

function crearServicio(repositorio: RepositorioConvenios) {
  return new ServicioCerrarConvenio({ repositorioConvenios: repositorio })
}

describe("caso de uso cerrar convenio temporal", () => {
  it("cierra un convenio formalizado con todas las obras devueltas", async () => {
    const { repositorio, cerrarConvenio } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({ loanAgreementId: 7 })

    expect(cerrarConvenio).toHaveBeenCalledWith(7)
    expect(resultado).toEqual({
      ok: true,
      convenioId: 7,
      estado: "closed",
    })
  })

  it.each<EstadoConvenio>([
    "requested",
    "approved",
    "rejected",
    "closed",
  ])("rechaza cerrar un convenio en estado %s", async (estadoActual) => {
    const { repositorio, cerrarConvenio } = crearRepositorio({
      estado: "estado_invalido",
      estadoActual,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({ loanAgreementId: 7 })

    expect(cerrarConvenio).toHaveBeenCalledWith(7)
    expect(resultado).toEqual({
      ok: false,
      codigo: "estado_invalido",
      mensaje: expect.stringContaining(MENSAJE_CONVENIO_NO_FORMALIZADO_CIERRE),
    })
    if (!resultado.ok) {
      expect(resultado.mensaje).toContain(
        ETIQUETAS_ESTADO_CONVENIO[estadoActual],
      )
    }
  })

  it("rechaza el cierre si hay ítems pendientes e informa las obras", async () => {
    const items: ItemPrestamoPendienteCierre[] = [
      {
        artworkId: 12,
        artworkName: "Amanecer sobre la ciénaga",
        status: "received",
      },
      {
        artworkId: 13,
        artworkName: "Vigía de piedra",
        status: "verified",
      },
      {
        artworkId: 14,
        artworkName: "Callejón sin sombra",
        status: "in_transit",
      },
    ]
    const { repositorio } = crearRepositorio({
      estado: "items_pendientes",
      items,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({ loanAgreementId: 7 })

    expect(resultado).toMatchObject({
      ok: false,
      codigo: "items_pendientes",
      itemsPendientes: items,
    })
    if (!resultado.ok && resultado.codigo === "items_pendientes") {
      expect(resultado.mensaje).toContain(
        MENSAJE_CONVENIO_ITEMS_PENDIENTES_CIERRE,
      )
      expect(resultado.mensaje).toContain("«Amanecer sobre la ciénaga» (Recibido)")
      expect(resultado.mensaje).toContain("«Vigía de piedra» (Verificado)")
      expect(resultado.mensaje).toContain("«Callejón sin sombra» (En tránsito)")
    }
  })

  it("rechaza un convenio inexistente", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({ loanAgreementId: 999 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_CONVENIO_NO_ENCONTRADO,
    })
  })

  it("rechaza identificadores inválidos sin consultar el repositorio", async () => {
    const { repositorio, cerrarConvenio } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    for (const loanAgreementId of [0, -1, 1.5, "7", null]) {
      const resultado = await servicio.ejecutar({ loanAgreementId })

      expect(resultado).toEqual({
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos del cierre del convenio.",
        errores: { loanAgreementId: MENSAJE_CONVENIO_INVALIDO },
      })
    }
    expect(cerrarConvenio).not.toHaveBeenCalled()
  })

  it("propaga errores inesperados del repositorio", async () => {
    const { repositorio, cerrarConvenio } = crearRepositorio()
    cerrarConvenio.mockRejectedValue(new Error("Falla de conexión"))
    const servicio = crearServicio(repositorio)

    await expect(servicio.ejecutar({ loanAgreementId: 7 })).rejects.toThrow(
      "Falla de conexión",
    )
  })
})
