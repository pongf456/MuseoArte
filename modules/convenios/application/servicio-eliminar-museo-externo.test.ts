import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_MUSEO_CON_REFERENCIAS,
  MENSAJE_MUSEO_NO_ENCONTRADO,
} from "../domain/museo-externo"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import { ServicioEliminarMuseoExterno } from "./servicio-eliminar-museo-externo"

type EstadoEliminacion =
  | { estado: "eliminado" }
  | { estado: "no_encontrado" }
  | { estado: "referenciado" }

function crearRepositorio(estado: EstadoEliminacion) {
  const eliminar = vi.fn(async () => estado)
  const repositorio: RepositorioMuseosExternos = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => null),
    existeNombre: vi.fn(async () => false),
    crear: vi.fn(async () => ({ id: 1, name: "Museo" })),
    actualizar: vi.fn(async () => null),
    eliminar,
  }
  return { repositorio, eliminar }
}

describe("caso de uso eliminar museo externo", () => {
  it("elimina un museo sin referencias", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
    })
    const servicio = new ServicioEliminarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(eliminar).toHaveBeenCalledWith(5)
    expect(resultado).toEqual({ ok: true, id: 5 })
  })

  it("bloquea la eliminación si el museo está referenciado", async () => {
    const { repositorio } = crearRepositorio({ estado: "referenciado" })
    const servicio = new ServicioEliminarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "referenciado",
      mensaje: MENSAJE_MUSEO_CON_REFERENCIAS,
    })
  })

  it("informa si el museo ya no está disponible", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = new ServicioEliminarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
    })
  })

  it("informa no encontrado sin consultar la base si el id es inválido", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
    })
    const servicio = new ServicioEliminarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: -3 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
    })
    expect(eliminar).not.toHaveBeenCalled()
  })
})
