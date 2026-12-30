import { describe, expect, it, vi } from "vitest"
import {
  ErrorNombreMuseoDuplicado,
  MENSAJE_NOMBRE_MUSEO_DUPLICADO,
  MENSAJE_NOMBRE_MUSEO_LARGO,
  MENSAJE_NOMBRE_MUSEO_REQUERIDO,
} from "../domain/museo-externo"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import { ServicioRegistrarMuseoExterno } from "./servicio-registrar-museo-externo"

function crearRepositorio() {
  const crear = vi.fn(async (datos: { name: string }) => ({
    id: 7,
    name: datos.name,
  }))
  const existeNombre = vi.fn(async () => false)
  const repositorio: RepositorioMuseosExternos = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => null),
    existeNombre,
    crear,
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
  }
  return { repositorio, crear, existeNombre }
}

describe("caso de uso registrar museo externo", () => {
  it("registra un nombre válido y recorta espacios", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    const servicio = new ServicioRegistrarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ name: "  Museo del Prado  " })

    expect(existeNombre).toHaveBeenCalledWith("Museo del Prado")
    expect(crear).toHaveBeenCalledWith({ name: "Museo del Prado" })
    expect(resultado).toEqual({
      ok: true,
      museo: { id: 7, name: "Museo del Prado" },
    })
  })

  it("acepta nombres de hasta 150 caracteres", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })
    const nombre = "a".repeat(150)

    const resultado = await servicio.ejecutar({ name: nombre })

    expect(resultado.ok).toBe(true)
    expect(crear).toHaveBeenCalledWith({ name: nombre })
  })

  it("rechaza un nombre duplicado sin crear el registro", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    existeNombre.mockResolvedValue(true)
    const servicio = new ServicioRegistrarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ name: "Museo Nacional" })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_MUSEO_DUPLICADO,
    })
    expect(crear).not.toHaveBeenCalled()
  })

  it("traduce la violación de unicidad de la base de datos a duplicado", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    crear.mockRejectedValue(new ErrorNombreMuseoDuplicado())
    const servicio = new ServicioRegistrarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ name: "Museo Nacional" })

    expect(existeNombre).toHaveBeenCalledOnce()
    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_MUSEO_DUPLICADO,
    })
  })

  it("rechaza nombre vacío o solo espacios con error en el campo", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    const servicio = new ServicioRegistrarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ name: "   " })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.name).toBe(MENSAJE_NOMBRE_MUSEO_REQUERIDO)
    expect(existeNombre).not.toHaveBeenCalled()
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza nombres de más de 150 caracteres", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarMuseoExterno({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar({ name: "a".repeat(151) })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.name).toBe(MENSAJE_NOMBRE_MUSEO_LARGO)
    expect(crear).not.toHaveBeenCalled()
  })
})
