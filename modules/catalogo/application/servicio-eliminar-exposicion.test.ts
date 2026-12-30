import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_EXPOSICION_CON_REFERENCIAS,
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
} from "../domain/exposicion"
import type {
  RepositorioGestionExposiciones,
  ResultadoEliminacionExposicionRepositorio,
} from "../ports/out/repositorio-gestion-exposiciones"
import { ServicioEliminarExposicion } from "./servicio-eliminar-exposicion"

function crearRepositorio(estado: ResultadoEliminacionExposicionRepositorio) {
  const eliminar = vi.fn(async () => estado)
  const repositorio: RepositorioGestionExposiciones = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => null),
    crear: vi.fn(async () => {
      throw new Error("no usado")
    }),
    actualizar: vi.fn(async () => null),
    eliminar,
  }
  return { repositorio, eliminar }
}

describe("caso de uso eliminar exposición", () => {
  it("elimina una exposición sin boletos ni convenios", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
    })
    const servicio = new ServicioEliminarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(eliminar).toHaveBeenCalledWith(5)
    expect(resultado).toEqual({ ok: true, id: 5 })
  })

  it("bloquea la cancelación si tiene boletos o convenios", async () => {
    const { repositorio } = crearRepositorio({ estado: "referenciado" })
    const servicio = new ServicioEliminarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "referenciado",
      mensaje: MENSAJE_EXPOSICION_CON_REFERENCIAS,
    })
  })

  it("informa si la exposición ya no está disponible", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = new ServicioEliminarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
  })

  it("no consulta la base si el id es inválido", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
    })
    const servicio = new ServicioEliminarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: -3 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
    expect(eliminar).not.toHaveBeenCalled()
  })
})
