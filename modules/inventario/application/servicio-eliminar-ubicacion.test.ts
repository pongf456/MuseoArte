import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_UBICACION_CON_OBRAS,
  MENSAJE_UBICACION_NO_ENCONTRADA,
} from "../domain/ubicacion"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import { ServicioEliminarUbicacion } from "./servicio-eliminar-ubicacion"

type EstadoEliminacion =
  | { estado: "eliminado" }
  | { estado: "no_encontrado" }
  | { estado: "referenciado" }

function crearRepositorio(estado: EstadoEliminacion) {
  const eliminar = vi.fn(async () => estado)
  const repositorio: RepositorioUbicaciones = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => null),
    existeNombre: vi.fn(async () => false),
    crear: vi.fn(async () => ({ id: 1, name: "Sala", type: "room" as const })),
    actualizar: vi.fn(async () => null),
    eliminar,
  }
  return { repositorio, eliminar }
}

describe("caso de uso eliminar ubicación", () => {
  it("elimina una ubicación sin obras asignadas", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
    })
    const servicio = new ServicioEliminarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(eliminar).toHaveBeenCalledWith(5)
    expect(resultado).toEqual({ ok: true, id: 5 })
  })

  it("bloquea la eliminación si la ubicación tiene obras asignadas", async () => {
    const { repositorio } = crearRepositorio({ estado: "referenciado" })
    const servicio = new ServicioEliminarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "referenciado",
      mensaje: MENSAJE_UBICACION_CON_OBRAS,
    })
  })

  it("informa si la ubicación ya no está disponible", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = new ServicioEliminarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
    })
  })

  it("informa no encontrado sin consultar la base si el id es inválido", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
    })
    const servicio = new ServicioEliminarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: -3 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
    })
    expect(eliminar).not.toHaveBeenCalled()
  })
})
