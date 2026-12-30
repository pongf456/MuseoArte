import { describe, expect, it, vi } from "vitest"
import {
  ErrorNombreMuseoDuplicado,
  MENSAJE_MUSEO_NO_ENCONTRADO,
  MENSAJE_NOMBRE_MUSEO_DUPLICADO,
  MENSAJE_NOMBRE_MUSEO_LARGO,
  MENSAJE_NOMBRE_MUSEO_REQUERIDO,
} from "../domain/museo-externo"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import { ServicioActualizarMuseoExterno } from "./servicio-actualizar-museo-externo"

function crearRepositorio(existente: { id: number; name: string } | null) {
  const existeNombre = vi.fn(async () => false)
  const actualizar = vi.fn(
    async (id: number, datos: { name: string }) => ({ id, name: datos.name }),
  )
  const repositorio: RepositorioMuseosExternos = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => existente),
    existeNombre,
    crear: vi.fn(async () => ({ id: 1, name: "Museo" })),
    actualizar,
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
  }
  return { repositorio, existeNombre, actualizar }
}

describe("caso de uso actualizar museo externo", () => {
  it("actualiza el nombre válido de un museo existente", async () => {
    const { repositorio, existeNombre, actualizar } = crearRepositorio({
      id: 4,
      name: "Museo Antiguo",
    })
    const servicio = new ServicioActualizarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "  Museo Nuevo  ",
    })

    expect(existeNombre).toHaveBeenCalledWith("Museo Nuevo", 4)
    expect(actualizar).toHaveBeenCalledWith(4, { name: "Museo Nuevo" })
    expect(resultado).toEqual({
      ok: true,
      museo: { id: 4, name: "Museo Nuevo" },
    })
  })

  it("permite guardar sin cambios cuando el nombre es el mismo", async () => {
    const { repositorio, existeNombre, actualizar } = crearRepositorio({
      id: 4,
      name: "Museo Nacional",
    })
    const servicio = new ServicioActualizarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Museo Nacional",
    })

    expect(existeNombre).not.toHaveBeenCalled()
    expect(actualizar).toHaveBeenCalledWith(4, { name: "Museo Nacional" })
    expect(resultado).toEqual({
      ok: true,
      museo: { id: 4, name: "Museo Nacional" },
    })
  })

  it("rechaza un nombre duplicado de otro registro", async () => {
    const { repositorio, existeNombre, actualizar } = crearRepositorio({
      id: 4,
      name: "Museo Antiguo",
    })
    existeNombre.mockResolvedValue(true)
    const servicio = new ServicioActualizarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Museo Nacional",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_MUSEO_DUPLICADO,
    })
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("traduce la violación de unicidad de la base de datos a duplicado", async () => {
    const { repositorio, actualizar } = crearRepositorio({
      id: 4,
      name: "Museo Antiguo",
    })
    actualizar.mockRejectedValue(new ErrorNombreMuseoDuplicado())
    const servicio = new ServicioActualizarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Museo Nacional",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_MUSEO_DUPLICADO,
    })
  })

  it("informa si el museo ya no existe", async () => {
    const { repositorio, actualizar } = crearRepositorio(null)
    const servicio = new ServicioActualizarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 99,
      name: "Museo Nuevo",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
    })
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("informa no encontrado si el id es inválido", async () => {
    const { repositorio, actualizar } = crearRepositorio({
      id: 4,
      name: "Museo Antiguo",
    })
    const servicio = new ServicioActualizarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 0,
      name: "Museo Nuevo",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
    })
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("valida nombre vacío y longitud máxima", async () => {
    const { repositorio, actualizar } = crearRepositorio({
      id: 4,
      name: "Museo Antiguo",
    })
    const servicio = new ServicioActualizarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const vacio = await servicio.ejecutar({ id: 4, name: "   " })
    const largo = await servicio.ejecutar({
      id: 4,
      name: "a".repeat(151),
    })

    expect(vacio.ok).toBe(false)
    if (!vacio.ok && vacio.codigo === "validacion") {
      expect(vacio.errores.name).toBe(MENSAJE_NOMBRE_MUSEO_REQUERIDO)
    }
    expect(largo.ok).toBe(false)
    if (!largo.ok && largo.codigo === "validacion") {
      expect(largo.errores.name).toBe(MENSAJE_NOMBRE_MUSEO_LARGO)
    }
    expect(actualizar).not.toHaveBeenCalled()
  })
})
