import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_ASIGNACION_SIN_OBRAS,
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
  MENSAJE_OBRA_INEXISTENTE,
  MENSAJE_OBRA_SELECCION_INVALIDA,
  MENSAJE_OBRA_YA_ASIGNADA,
} from "../domain/exposicion"
import type {
  RepositorioObrasExposicion,
  ResultadoAsignacionObrasRepositorio,
} from "../ports/out/repositorio-obras-exposicion"
import { ServicioAsignarObrasExposicion } from "./servicio-asignar-obras-exposicion"

function crearRepositorio(
  resultado: ResultadoAsignacionObrasRepositorio = { estado: "asignado" },
) {
  const asignar = vi.fn(async () => resultado)
  const repositorio: RepositorioObrasExposicion = {
    listarAsignadas: vi.fn(async () => []),
    asignar,
    desasignar: vi.fn(async () => ({ estado: "desasociado" as const })),
  }
  return { repositorio, asignar }
}

describe("caso de uso asignar obras a exposición", () => {
  it("asigna una obra existente", async () => {
    const { repositorio, asignar } = crearRepositorio()
    const servicio = new ServicioAsignarObrasExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 4,
      artworkIds: [10],
    })

    expect(asignar).toHaveBeenCalledWith(4, [10])
    expect(resultado).toEqual({
      ok: true,
      exhibitionId: 4,
      artworkIds: [10],
    })
  })

  it("asigna varias obras en una sola operación", async () => {
    const { repositorio, asignar } = crearRepositorio()
    const servicio = new ServicioAsignarObrasExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 4,
      artworkIds: [10, 11, 12],
    })

    expect(asignar).toHaveBeenCalledWith(4, [10, 11, 12])
    expect(resultado).toEqual({
      ok: true,
      exhibitionId: 4,
      artworkIds: [10, 11, 12],
    })
  })

  it("rechaza una obra ya asignada a la misma exposición", async () => {
    const { repositorio } = crearRepositorio({
      estado: "duplicado",
      obraId: 10,
    })
    const servicio = new ServicioAsignarObrasExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 4,
      artworkIds: [10],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_OBRA_YA_ASIGNADA,
    })
  })

  it("rechaza ids repetidos en la misma solicitud sin escribir", async () => {
    const { repositorio, asignar } = crearRepositorio()
    const servicio = new ServicioAsignarObrasExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 4,
      artworkIds: [10, 10],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_OBRA_YA_ASIGNADA,
    })
    expect(asignar).not.toHaveBeenCalled()
  })

  it("rechaza la asignación si la exposición no existe", async () => {
    const { repositorio } = crearRepositorio({
      estado: "exposicion_no_encontrada",
    })
    const servicio = new ServicioAsignarObrasExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 999,
      artworkIds: [10],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
  })

  it("rechaza la asignación si alguna obra no existe", async () => {
    const { repositorio } = crearRepositorio({
      estado: "obra_no_encontrada",
      obraId: 999,
    })
    const servicio = new ServicioAsignarObrasExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 4,
      artworkIds: [10, 999],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "obra_no_encontrada",
      mensaje: MENSAJE_OBRA_INEXISTENTE,
    })
  })

  it("valida el comando sin consultar el repositorio", async () => {
    const { repositorio, asignar } = crearRepositorio()
    const servicio = new ServicioAsignarObrasExposicion({
      repositorioObrasExposicion: repositorio,
    })

    expect(
      await servicio.ejecutar({ exhibitionId: 4, artworkIds: [] }),
    ).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_ASIGNACION_SIN_OBRAS,
    })
    expect(
      await servicio.ejecutar({ exhibitionId: 4, artworkIds: [0] }),
    ).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_OBRA_SELECCION_INVALIDA,
    })
    expect(
      await servicio.ejecutar({ exhibitionId: -1, artworkIds: [10] }),
    ).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
    expect(await servicio.ejecutar(null)).toMatchObject({
      ok: false,
      codigo: "no_encontrado",
    })
    expect(asignar).not.toHaveBeenCalled()
  })
})
