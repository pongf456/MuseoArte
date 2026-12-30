import { describe, expect, it, vi } from "vitest"
import {
  ETIQUETAS_ESTADO_CONVENIO,
  MENSAJE_CONVENIO_INVALIDO,
  MENSAJE_CONVENIO_NO_APROBADO,
  MENSAJE_CONVENIO_NO_ENCONTRADO,
  MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA,
  MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA,
  type EstadoConvenio,
} from "../domain/prestamo"
import type {
  RepositorioConvenios,
  ResultadoFormalizacionConvenioRepositorio,
} from "../ports/out/repositorio-convenios"
import { ServicioFormalizarConvenio } from "./servicio-formalizar-convenio"

function crearRepositorio(
  resultado: ResultadoFormalizacionConvenioRepositorio = {
    estado: "actualizado",
    convenio: {
      id: 7,
      externalMuseumId: 5,
      exhibitionId: 3,
      status: "formalized",
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: "2026-02-20",
    },
  },
) {
  const formalizarConvenio = vi.fn(async () => resultado)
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
    formalizarConvenio,
    cerrarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
  }
  return { repositorio, formalizarConvenio }
}

function crearServicio(repositorio: RepositorioConvenios) {
  return new ServicioFormalizarConvenio({ repositorioConvenios: repositorio })
}

describe("caso de uso formalizar convenio", () => {
  it("formaliza un convenio aprobado registrando la fecha de firma", async () => {
    const { repositorio, formalizarConvenio } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })

    expect(formalizarConvenio).toHaveBeenCalledWith(7, "2026-02-20")
    expect(resultado).toEqual({
      ok: true,
      convenioId: 7,
      estado: "formalized",
      signedAt: "2026-02-20",
    })
  })

  it.each<EstadoConvenio>([
    "requested",
    "rejected",
    "formalized",
    "closed",
  ])("rechaza formalizar un convenio en estado %s", async (estadoActual) => {
    const { repositorio, formalizarConvenio } = crearRepositorio({
      estado: "estado_invalido",
      estadoActual,
    })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      signedAt: "2026-02-20",
    })

    expect(formalizarConvenio).toHaveBeenCalledWith(7, "2026-02-20")
    expect(resultado).toEqual({
      ok: false,
      codigo: "estado_invalido",
      mensaje: expect.stringContaining(MENSAJE_CONVENIO_NO_APROBADO),
    })
    if (!resultado.ok) {
      expect(resultado.mensaje).toContain(
        ETIQUETAS_ESTADO_CONVENIO[estadoActual],
      )
    }
  })

  it("rechaza un convenio inexistente", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 999,
      signedAt: "2026-02-20",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_CONVENIO_NO_ENCONTRADO,
    })
  })

  it("rechaza una fecha de firma faltante sin consultar el repositorio", async () => {
    const { repositorio, formalizarConvenio } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar({
      loanAgreementId: 7,
      signedAt: "",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la formalización del convenio.",
      errores: { signedAt: MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA },
    })
    expect(formalizarConvenio).not.toHaveBeenCalled()
  })

  it("rechaza una fecha de firma inválida sin consultar el repositorio", async () => {
    const { repositorio, formalizarConvenio } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    for (const signedAt of ["2026-02-30", "20/02/2026"]) {
      const resultado = await servicio.ejecutar({
        loanAgreementId: 7,
        signedAt,
      })

      expect(resultado).toEqual({
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la formalización del convenio.",
        errores: { signedAt: MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA },
      })
    }
    expect(formalizarConvenio).not.toHaveBeenCalled()
  })

  it("rechaza identificadores inválidos sin consultar el repositorio", async () => {
    const { repositorio, formalizarConvenio } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    for (const loanAgreementId of [0, -1, 1.5, "7", null]) {
      const resultado = await servicio.ejecutar({
        loanAgreementId,
        signedAt: "2026-02-20",
      })

      expect(resultado).toEqual({
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la formalización del convenio.",
        errores: { loanAgreementId: MENSAJE_CONVENIO_INVALIDO },
      })
    }
    expect(formalizarConvenio).not.toHaveBeenCalled()
  })

  it("propaga errores inesperados del repositorio", async () => {
    const { repositorio, formalizarConvenio } = crearRepositorio()
    formalizarConvenio.mockRejectedValue(new Error("Falla de conexión"))
    const servicio = crearServicio(repositorio)

    await expect(
      servicio.ejecutar({ loanAgreementId: 7, signedAt: "2026-02-20" }),
    ).rejects.toThrow("Falla de conexión")
  })
})
