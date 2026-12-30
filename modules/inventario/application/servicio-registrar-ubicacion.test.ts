import { describe, expect, it, vi } from "vitest"
import {
  ErrorNombreUbicacionDuplicado,
  MENSAJE_NOMBRE_UBICACION_DUPLICADO,
  MENSAJE_NOMBRE_UBICACION_LARGO,
  MENSAJE_NOMBRE_UBICACION_REQUERIDO,
  MENSAJE_TIPO_UBICACION_INVALIDO,
} from "../domain/ubicacion"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import { ServicioRegistrarUbicacion } from "./servicio-registrar-ubicacion"

function crearRepositorio() {
  const crear = vi.fn(
    async (datos: { name: string; type: "room" | "vault" }) => ({
      id: 7,
      ...datos,
    }),
  )
  const existeNombre = vi.fn(async () => false)
  const repositorio: RepositorioUbicaciones = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => null),
    existeNombre,
    crear,
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
  }
  return { repositorio, crear, existeNombre }
}

describe("caso de uso registrar ubicación", () => {
  it("registra una sala válida recortando espacios", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      name: "  Sala principal  ",
      type: "room",
    })

    expect(existeNombre).toHaveBeenCalledWith("Sala principal")
    expect(crear).toHaveBeenCalledWith({
      name: "Sala principal",
      type: "room",
    })
    expect(resultado).toEqual({
      ok: true,
      ubicacion: { id: 7, name: "Sala principal", type: "room" },
    })
  })

  it("registra una bóveda válida", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      name: "Bóveda norte",
      type: "vault",
    })

    expect(resultado.ok).toBe(true)
    if (resultado.ok) expect(resultado.ubicacion.type).toBe("vault")
    expect(crear).toHaveBeenCalledWith({
      name: "Bóveda norte",
      type: "vault",
    })
  })

  it("acepta nombres de hasta 100 caracteres", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })
    const nombre = "a".repeat(100)

    const resultado = await servicio.ejecutar({ name: nombre, type: "room" })

    expect(resultado.ok).toBe(true)
    expect(crear).toHaveBeenCalledWith({ name: nombre, type: "room" })
  })

  it("rechaza nombre vacío o solo espacios con error en el campo", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ name: "   ", type: "room" })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.name).toBe(MENSAJE_NOMBRE_UBICACION_REQUERIDO)
    expect(resultado.errores.type).toBeUndefined()
    expect(existeNombre).not.toHaveBeenCalled()
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza nombres de más de 100 caracteres", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      name: "a".repeat(101),
      type: "room",
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.name).toBe(MENSAJE_NOMBRE_UBICACION_LARGO)
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza tipos distintos de room o vault", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      name: "Sala principal",
      type: "deposito",
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.type).toBe(MENSAJE_TIPO_UBICACION_INVALIDO)
    expect(existeNombre).not.toHaveBeenCalled()
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza tipo ausente", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({ name: "Sala principal" })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.type).toBe(MENSAJE_TIPO_UBICACION_INVALIDO)
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza un nombre duplicado sin crear el registro", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    existeNombre.mockResolvedValue(true)
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      name: "Sala principal",
      type: "room",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_UBICACION_DUPLICADO,
    })
    expect(crear).not.toHaveBeenCalled()
  })

  it("traduce la violación de unicidad de la base de datos a duplicado", async () => {
    const { repositorio, crear, existeNombre } = crearRepositorio()
    crear.mockRejectedValue(new ErrorNombreUbicacionDuplicado())
    const servicio = new ServicioRegistrarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      name: "Sala principal",
      type: "room",
    })

    expect(existeNombre).toHaveBeenCalledOnce()
    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_UBICACION_DUPLICADO,
    })
  })
})
