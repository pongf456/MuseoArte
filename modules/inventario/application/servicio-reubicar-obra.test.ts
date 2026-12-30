import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_OBRA_NO_ENCONTRADA,
  MENSAJE_OBRA_NO_EN_TRANSITO,
  MENSAJE_UBICACION_OBRA_NO_EXISTE,
  MENSAJE_UBICACION_OBRA_REQUERIDA,
  type ObraInventario,
} from "../domain/obra"
import type {
  RepositorioObras,
  ResultadoReubicacionObraRepositorio,
} from "../ports/out/repositorio-obras"
import { ServicioReubicarObra } from "./servicio-reubicar-obra"

const obraReubicada: ObraInventario = {
  id: 31,
  name: "Amanecer sobre la ciénaga",
  author: "Camila Rendón",
  type: "painting",
  artisticMovement: "Impresionismo",
  creationYear: 1897,
  conservationStatus: "Excelente",
  displayDate: "2026-02-01",
  insuredValue: 900000,
  isOwned: false,
  location: { id: 2, name: "Bóveda Norte" },
  ownerMuseum: { id: 5, name: "Museo Nacional" },
}

function crearRepositorio(resultado: ResultadoReubicacionObraRepositorio) {
  const reubicarEnTransito = vi.fn(async () => resultado)
  const repositorio: RepositorioObras = {
    listar: vi.fn(async () => []),
    listarEnTransito: vi.fn(async () => []),
    obtenerPorId: vi.fn(async () => null),
    existeUbicacion: vi.fn(async () => false),
    existeMuseoExterno: vi.fn(async () => false),
    crear: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
    reubicarEnTransito,
  }
  return { repositorio, reubicarEnTransito }
}

describe("caso de uso reubicar obra", () => {
  it("reubica una obra en tránsito en una ubicación existente", async () => {
    const { repositorio, reubicarEnTransito } = crearRepositorio({
      estado: "reubicada",
      obra: obraReubicada,
    })
    const servicio = new ServicioReubicarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      artworkId: 31,
      locationId: 2,
    })

    expect(reubicarEnTransito).toHaveBeenCalledWith(31, 2)
    expect(resultado).toEqual({
      ok: true,
      obra: expect.objectContaining({
        id: 31,
        location: { id: 2, name: "Bóveda Norte" },
      }),
    })
  })

  it("rechaza la reubicación si la obra ya no está en tránsito", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_en_transito" })
    const servicio = new ServicioReubicarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      artworkId: 31,
      locationId: 2,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_en_transito",
      mensaje: MENSAJE_OBRA_NO_EN_TRANSITO,
    })
  })

  it("rechaza una ubicación inexistente o no permitida", async () => {
    const { repositorio } = crearRepositorio({
      estado: "ubicacion_no_encontrada",
    })
    const servicio = new ServicioReubicarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      artworkId: 31,
      locationId: 99,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: "Revisa los datos de la reubicación.",
      errores: { locationId: MENSAJE_UBICACION_OBRA_NO_EXISTE },
    })
  })

  it("informa obra inexistente cuando el repositorio no la encuentra", async () => {
    const { repositorio } = crearRepositorio({
      estado: "obra_no_encontrada",
    })
    const servicio = new ServicioReubicarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      artworkId: 999,
      locationId: 2,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
    })
  })

  it("rechaza ids inválidos sin consultar el repositorio", async () => {
    const { repositorio, reubicarEnTransito } = crearRepositorio({
      estado: "obra_no_encontrada",
    })
    const servicio = new ServicioReubicarObra({
      repositorioObras: repositorio,
    })

    for (const artworkId of ["abc", 0, -3, null, 1.5]) {
      const resultado = await servicio.ejecutar({ artworkId, locationId: 2 })
      expect(resultado).toEqual({
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
      })
    }

    for (const locationId of [undefined, 0, -1, "2", null]) {
      const resultado = await servicio.ejecutar({ artworkId: 31, locationId })
      expect(resultado).toEqual({
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la reubicación.",
        errores: { locationId: MENSAJE_UBICACION_OBRA_REQUERIDA },
      })
    }

    expect(reubicarEnTransito).not.toHaveBeenCalled()
  })
})
