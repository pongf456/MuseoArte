import { describe, expect, it, vi } from "vitest"
import {
  ETIQUETAS_ESTADO_CONVENIO,
  MENSAJE_CONVENIO_INVALIDO,
  MENSAJE_CONVENIO_NO_ENCONTRADO,
  MENSAJE_CONVENIO_NO_SOLICITADO,
  MENSAJE_RESPUESTA_PRESTAMO_INVALIDA,
  type EstadoConvenio,
  type RespuestaSolicitudPrestamo,
} from "../domain/prestamo"
import type {
  RepositorioConvenios,
  ResultadoRespuestaPrestamoRepositorio,
} from "../ports/out/repositorio-convenios"
import { ServicioRegistrarRespuestaSolicitudPrestamo } from "./servicio-registrar-respuesta-solicitud-prestamo"

function crearRepositorio(
  resultado: ResultadoRespuestaPrestamoRepositorio = {
    estado: "actualizado",
    convenio: {
      id: 7,
      externalMuseumId: 5,
      exhibitionId: 3,
      status: "approved",
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: null,
    },
  },
) {
  const registrarRespuesta = vi.fn(async () => resultado)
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
    registrarRespuesta,
    formalizarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    cerrarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
  }
  return { repositorio, registrarRespuesta }
}

function crearServicio(repositorio: RepositorioConvenios) {
  return new ServicioRegistrarRespuestaSolicitudPrestamo({
    repositorioConvenios: repositorio,
  })
}

describe("caso de uso registrar respuesta de solicitud de préstamo", () => {
  it("aprueba la solicitud y mantiene los ítems solicitados", async () => {
    const { repositorio, registrarRespuesta } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      respuesta: "approved",
    })

    expect(registrarRespuesta).toHaveBeenCalledWith(7, "approved")
    expect(resultado).toEqual({
      ok: true,
      convenioId: 7,
      estado: "approved",
      estadoItems: "requested",
    })
  })

  it("rechaza la solicitud y rechaza sus ítems", async () => {
    const { repositorio, registrarRespuesta } = crearRepositorio({
      estado: "actualizado",
      convenio: {
        id: 7,
        externalMuseumId: 5,
        exhibitionId: 3,
        status: "rejected",
        startDate: "2026-03-01",
        endDate: "2026-06-30",
        signedAt: null,
      },
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      respuesta: "rejected",
    })

    expect(registrarRespuesta).toHaveBeenCalledWith(7, "rejected")
    expect(resultado).toEqual({
      ok: true,
      convenioId: 7,
      estado: "rejected",
      estadoItems: "rejected",
    })
  })

  it.each<EstadoConvenio>([
    "approved",
    "rejected",
    "formalized",
    "closed",
  ])("rechaza responder un convenio en estado %s", async (estadoActual) => {
    const { repositorio, registrarRespuesta } = crearRepositorio({
      estado: "estado_invalido",
      estadoActual,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      respuesta: "approved" as RespuestaSolicitudPrestamo,
    })

    expect(registrarRespuesta).toHaveBeenCalledWith(7, "approved")
    expect(resultado).toEqual({
      ok: false,
      codigo: "estado_invalido",
      mensaje: expect.stringContaining(MENSAJE_CONVENIO_NO_SOLICITADO),
    })
    if (!resultado.ok) {
      expect(resultado.mensaje).toContain(ETIQUETAS_ESTADO_CONVENIO[estadoActual])
    }
  })

  it("rechaza un convenio inexistente", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 999,
      respuesta: "rejected",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_CONVENIO_NO_ENCONTRADO,
    })
  })

  it("rechaza identificadores inválidos sin consultar el repositorio", async () => {
    const { repositorio, registrarRespuesta } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    for (const loanAgreementId of [0, -1, 1.5, "7", null]) {
      const resultado = await servicio.ejecutar({
        loanAgreementId,
        respuesta: "approved",
      })

      expect(resultado).toEqual({
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la respuesta de la solicitud de préstamo.",
        errores: { loanAgreementId: MENSAJE_CONVENIO_INVALIDO },
      })
    }
    expect(registrarRespuesta).not.toHaveBeenCalled()
  })

  it("rechaza respuestas inválidas sin consultar el repositorio", async () => {
    const { repositorio, registrarRespuesta } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      respuesta: "formalized",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la respuesta de la solicitud de préstamo.",
      errores: { respuesta: MENSAJE_RESPUESTA_PRESTAMO_INVALIDA },
    })
    expect(registrarRespuesta).not.toHaveBeenCalled()
  })

  it("propaga errores inesperados del repositorio", async () => {
    const { repositorio, registrarRespuesta } = crearRepositorio()
    registrarRespuesta.mockRejectedValue(new Error("Falla de conexión"))
    const servicio = crearServicio(repositorio)

    await expect(
      servicio.ejecutar({ loanAgreementId: 7, respuesta: "approved" }),
    ).rejects.toThrow("Falla de conexión")
  })
})
