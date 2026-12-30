import { describe, expect, it, vi } from "vitest"
import {
  ErrorConvenioDuplicado,
  ErrorReferenciaPrestamoNoEncontrada,
  MENSAJE_CONVENIO_YA_EXISTE,
  MENSAJE_EXPOSICION_PRESTAMO_NO_EXISTE,
  MENSAJE_EXPOSICION_PRESTAMO_NO_TEMPORAL,
  MENSAJE_FECHA_PRESTAMO_INVALIDA,
  MENSAJE_MUSEO_PRESTAMO_NO_EXISTE,
  MENSAJE_PRESTAMO_OBRAS_DUPLICADAS,
  MENSAJE_PRESTAMO_OBRAS_NO_EXISTEN,
  MENSAJE_PRESTAMO_SIN_OBRAS,
  MENSAJE_RANGO_FECHAS_PRESTAMO,
  MENSAJE_REFERENCIA_PRESTAMO_NO_DISPONIBLE,
  type DatosSolicitudPrestamo,
  type ObraSolicitudPrestamo,
} from "../domain/prestamo"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import { ServicioSolicitarPrestamo } from "./servicio-solicitar-prestamo"

const obrasBase: ObraSolicitudPrestamo[] = [
  { id: 10, name: "Amanecer sobre la ciénaga", isOwned: false, ownerMuseumId: 5 },
  { id: 11, name: "Callejón sin sombra", isOwned: false, ownerMuseumId: 5 },
  { id: 12, name: "Vigía de piedra", isOwned: true, ownerMuseumId: null },
  { id: 13, name: "Retrato ajeno", isOwned: false, ownerMuseumId: 8 },
]

const comandoValido = {
  externalMuseumId: 5,
  exhibitionId: 3,
  startDate: "2026-03-01",
  endDate: "2026-06-30",
  artworkIds: [10, 11],
}

function crearRepositorio(overrides: Partial<RepositorioConvenios> = {}) {
  const existeConvenio = vi.fn(async () => false)
  const existeMuseoExterno = vi.fn(async () => true)
  const obtenerExposicion = vi.fn(async () => ({
    id: 3,
    title: "Luz y materia",
    type: "temporary",
  }))
  const obtenerObras = vi.fn(async (artworkIds: readonly number[]) =>
    obrasBase.filter((obra) => artworkIds.includes(obra.id)),
  )
  const crearSolicitud = vi.fn(
    async (datos: DatosSolicitudPrestamo) => ({
      id: 9,
      externalMuseumId: datos.externalMuseumId,
      exhibitionId: datos.exhibitionId,
      status: "requested" as const,
      startDate: datos.startDate,
      endDate: datos.endDate,
      signedAt: null,
    }),
  )
  const repositorio: RepositorioConvenios = {
    listar: vi.fn(async () => []),
    obtenerDetalle: vi.fn(async () => null),
    existeConvenio,
    existeMuseoExterno,
    obtenerExposicion,
    obtenerObras,
    crearSolicitud,
    registrarRespuesta: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    formalizarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    cerrarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    ...overrides,
  }
  return {
    repositorio,
    existeConvenio,
    existeMuseoExterno,
    obtenerExposicion,
    obtenerObras,
    crearSolicitud,
  }
}

function crearServicio(repositorio: RepositorioConvenios) {
  return new ServicioSolicitarPrestamo({ repositorioConvenios: repositorio })
}

describe("caso de uso solicitar préstamo", () => {
  it("crea la solicitud en estado solicitado con los datos validados", async () => {
    const { repositorio, crearSolicitud } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const resultado = await servicio.ejecutar(comandoValido)

    expect(crearSolicitud).toHaveBeenCalledWith({
      externalMuseumId: 5,
      exhibitionId: 3,
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      artworkIds: [10, 11],
    })
    expect(resultado).toEqual({ ok: true, convenioId: 9 })
  })

  it("rechaza fechas inválidas o rango invertido sin consultar el repositorio", async () => {
    const { repositorio, existeConvenio, crearSolicitud } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const invalida = await servicio.ejecutar({
      ...comandoValido,
      startDate: "2026-02-30",
    })
    expect(invalida.ok).toBe(false)
    if (!invalida.ok && invalida.codigo === "validacion") {
      expect(invalida.errores.startDate).toBe(MENSAJE_FECHA_PRESTAMO_INVALIDA)
    }

    const rango = await servicio.ejecutar({
      ...comandoValido,
      endDate: "2026-03-01",
    })
    expect(rango.ok).toBe(false)
    if (!rango.ok && rango.codigo === "validacion") {
      expect(rango.errores.endDate).toBe(MENSAJE_RANGO_FECHAS_PRESTAMO)
    }
    expect(existeConvenio).not.toHaveBeenCalled()
    expect(crearSolicitud).not.toHaveBeenCalled()
  })

  it("rechaza solicitud sin obras o con obras duplicadas", async () => {
    const { repositorio, crearSolicitud } = crearRepositorio()
    const servicio = crearServicio(repositorio)

    const sinObras = await servicio.ejecutar({
      ...comandoValido,
      artworkIds: [],
    })
    expect(sinObras.ok).toBe(false)
    if (!sinObras.ok && sinObras.codigo === "validacion") {
      expect(sinObras.errores.artworkIds).toBe(MENSAJE_PRESTAMO_SIN_OBRAS)
    }

    const duplicadas = await servicio.ejecutar({
      ...comandoValido,
      artworkIds: [10, 10],
    })
    expect(duplicadas.ok).toBe(false)
    if (!duplicadas.ok && duplicadas.codigo === "validacion") {
      expect(duplicadas.errores.artworkIds).toBe(
        MENSAJE_PRESTAMO_OBRAS_DUPLICADAS,
      )
    }
    expect(crearSolicitud).not.toHaveBeenCalled()
  })

  it("rechaza cuando ya existe convenio para exposición y museo", async () => {
    const { repositorio, existeConvenio, crearSolicitud } = crearRepositorio()
    existeConvenio.mockResolvedValue(true)

    const resultado = await crearServicio(repositorio).ejecutar(
      comandoValido,
    )

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_CONVENIO_YA_EXISTE,
    })
    expect(existeConvenio).toHaveBeenCalledWith(3, 5)
    expect(crearSolicitud).not.toHaveBeenCalled()
  })

  it("traduce la violación de unicidad de la base a convenio duplicado", async () => {
    const { repositorio, crearSolicitud } = crearRepositorio()
    crearSolicitud.mockRejectedValue(new ErrorConvenioDuplicado())

    const resultado = await crearServicio(repositorio).ejecutar(
      comandoValido,
    )

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_CONVENIO_YA_EXISTE,
    })
  })

  it("rechaza museo externo o exposición inexistentes", async () => {
    const sinMuseo = crearRepositorio({
      existeMuseoExterno: vi.fn(async () => false),
    })
    const resultadoMuseo = await crearServicio(sinMuseo.repositorio).ejecutar(
      comandoValido,
    )
    expect(resultadoMuseo).toEqual({
      ok: false,
      codigo: "museo_no_encontrado",
      mensaje: MENSAJE_MUSEO_PRESTAMO_NO_EXISTE,
    })

    const sinExposicion = crearRepositorio({
      obtenerExposicion: vi.fn(async () => null),
    })
    const resultadoExposicion = await crearServicio(
      sinExposicion.repositorio,
    ).ejecutar(comandoValido)
    expect(resultadoExposicion).toEqual({
      ok: false,
      codigo: "exposicion_no_encontrada",
      mensaje: MENSAJE_EXPOSICION_PRESTAMO_NO_EXISTE,
    })
  })

  it("rechaza exposición permanente", async () => {
    const { repositorio, crearSolicitud } = crearRepositorio({
      obtenerExposicion: vi.fn(async () => ({
        id: 3,
        title: "Colección permanente",
        type: "permanent",
      })),
    })

    const resultado = await crearServicio(repositorio).ejecutar(
      comandoValido,
    )

    expect(resultado).toEqual({
      ok: false,
      codigo: "exposicion_no_temporal",
      mensaje: MENSAJE_EXPOSICION_PRESTAMO_NO_TEMPORAL,
    })
    expect(crearSolicitud).not.toHaveBeenCalled()
  })

  it("rechaza obras inexistentes", async () => {
    const { repositorio, crearSolicitud } = crearRepositorio()
    // El repositorio devuelve solo una de las dos obras solicitadas.
    const obtenerObras = vi.fn(async () => [obrasBase[0]!])
    repositorio.obtenerObras = obtenerObras

    const resultado = await crearServicio(repositorio).ejecutar(
      comandoValido,
    )

    expect(resultado).toEqual({
      ok: false,
      codigo: "obras_no_encontradas",
      mensaje: MENSAJE_PRESTAMO_OBRAS_NO_EXISTEN,
    })
    expect(crearSolicitud).not.toHaveBeenCalled()
  })

  it("rechaza obras propias o de otro museo indicando cuáles", async () => {
    const { repositorio, crearSolicitud } = crearRepositorio()

    const resultado = await crearServicio(repositorio).ejecutar({
      ...comandoValido,
      artworkIds: [10, 12, 13],
    })

    expect(resultado.ok).toBe(false)
    if (!resultado.ok && resultado.codigo === "obras_no_elegibles") {
      expect(resultado.mensaje).toContain("«Vigía de piedra»")
      expect(resultado.mensaje).toContain("«Retrato ajeno»")
      expect(resultado.mensaje).not.toContain("Amanecer sobre la ciénaga")
    } else {
      throw new Error("Se esperaba error de obras no elegibles")
    }
    expect(crearSolicitud).not.toHaveBeenCalled()
  })

  it("traduce la violación de llave foránea a referencia no disponible", async () => {
    const { repositorio, crearSolicitud } = crearRepositorio()
    crearSolicitud.mockRejectedValue(
      new ErrorReferenciaPrestamoNoEncontrada(),
    )

    const resultado = await crearServicio(repositorio).ejecutar(
      comandoValido,
    )

    expect(resultado).toEqual({
      ok: false,
      codigo: "referencia_no_encontrada",
      mensaje: MENSAJE_REFERENCIA_PRESTAMO_NO_DISPONIBLE,
    })
  })
})
