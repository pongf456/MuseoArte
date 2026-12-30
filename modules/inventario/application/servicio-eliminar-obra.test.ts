import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_OBRA_CON_PRESTAMO,
  MENSAJE_OBRA_NO_ENCONTRADA,
} from "../domain/obra"
import type {
  RepositorioObras,
  ResultadoEliminacionObraRepositorio,
} from "../ports/out/repositorio-obras"
import { ServicioEliminarObra } from "./servicio-eliminar-obra"

function crearRepositorio(resultado: ResultadoEliminacionObraRepositorio) {
  const eliminar = vi.fn(async () => resultado)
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
    eliminar,
    reubicarEnTransito: vi.fn(async () => ({
      estado: "obra_no_encontrada" as const,
    })),
  }
  return { repositorio, eliminar }
}

describe("caso de uso eliminar obra", () => {
  it("elimina una obra sin préstamos e informa las exposiciones afectadas", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
      exposicionIds: [3, 8],
    })
    const servicio = new ServicioEliminarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(eliminar).toHaveBeenCalledWith(5)
    expect(resultado).toEqual({ ok: true, id: 5, exposicionIds: [3, 8] })
  })

  it("bloquea la eliminación si la obra pertenece a un préstamo", async () => {
    const { repositorio } = crearRepositorio({ estado: "referenciado" })
    const servicio = new ServicioEliminarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "referenciado",
      mensaje: MENSAJE_OBRA_CON_PRESTAMO,
    })
  })

  it("informa si la obra ya no está disponible", async () => {
    const { repositorio } = crearRepositorio({ estado: "no_encontrado" })
    const servicio = new ServicioEliminarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({ id: 5 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
    })
  })

  it("informa no encontrado sin consultar la base si el id es inválido", async () => {
    const { repositorio, eliminar } = crearRepositorio({
      estado: "eliminado",
      exposicionIds: [],
    })
    const servicio = new ServicioEliminarObra({
      repositorioObras: repositorio,
    })

    for (const id of ["abc", 0, -3, null, 1.5]) {
      const resultado = await servicio.ejecutar({ id })
      expect(resultado).toEqual({
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
      })
    }
    expect(eliminar).not.toHaveBeenCalled()
  })
})
