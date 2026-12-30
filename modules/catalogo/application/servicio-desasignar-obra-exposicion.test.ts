import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
  MENSAJE_OBRA_INEXISTENTE,
  MENSAJE_OBRA_NO_ASIGNADA,
  MENSAJE_OBRA_SELECCION_INVALIDA,
} from "../domain/exposicion"
import type {
  RepositorioObrasExposicion,
  ResultadoDesasignacionObraRepositorio,
} from "../ports/out/repositorio-obras-exposicion"
import { ServicioDesasignarObraExposicion } from "./servicio-desasignar-obra-exposicion"

function crearRepositorio(
  resultado: ResultadoDesasignacionObraRepositorio = {
    estado: "desasociado",
  },
) {
  const desasignar = vi.fn(async () => resultado)
  const repositorio: RepositorioObrasExposicion = {
    listarAsignadas: vi.fn(async () => []),
    asignar: vi.fn(async () => ({ estado: "asignado" as const })),
    desasignar,
  }
  return { repositorio, desasignar }
}

describe("caso de uso desasignar obra de exposición", () => {
  it("desasocia una obra asignada", async () => {
    const { repositorio, desasignar } = crearRepositorio()
    const servicio = new ServicioDesasignarObraExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 4,
      artworkId: 10,
    })

    expect(desasignar).toHaveBeenCalledWith(4, 10)
    expect(resultado).toEqual({
      ok: true,
      exhibitionId: 4,
      artworkId: 10,
    })
  })

  it("informa si la asociación no existe", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = new ServicioDesasignarObraExposicion({
      repositorioObrasExposicion: repositorio,
    })

    const resultado = await servicio.ejecutar({
      exhibitionId: 4,
      artworkId: 10,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_OBRA_NO_ASIGNADA,
    })
  })

  it("informa si la exposición o la obra no existen", async () => {
    const { repositorio: repoExpo } = crearRepositorio({
      estado: "exposicion_no_encontrada",
    })
    const { repositorio: repoObra } = crearRepositorio({
      estado: "obra_no_encontrada",
    })

    expect(
      await new ServicioDesasignarObraExposicion({
        repositorioObrasExposicion: repoExpo,
      }).ejecutar({ exhibitionId: 999, artworkId: 10 }),
    ).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
    expect(
      await new ServicioDesasignarObraExposicion({
        repositorioObrasExposicion: repoObra,
      }).ejecutar({ exhibitionId: 4, artworkId: 999 }),
    ).toEqual({
      ok: false,
      codigo: "obra_no_encontrada",
      mensaje: MENSAJE_OBRA_INEXISTENTE,
    })
  })

  it("valida los ids sin consultar el repositorio", async () => {
    const { repositorio, desasignar } = crearRepositorio()
    const servicio = new ServicioDesasignarObraExposicion({
      repositorioObrasExposicion: repositorio,
    })

    expect(
      await servicio.ejecutar({ exhibitionId: 4, artworkId: 0 }),
    ).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_OBRA_SELECCION_INVALIDA,
    })
    expect(
      await servicio.ejecutar({ exhibitionId: 0, artworkId: 10 }),
    ).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
    expect(desasignar).not.toHaveBeenCalled()
  })
})
