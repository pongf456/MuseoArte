import { describe, expect, it, vi } from "vitest"
import {
  ErrorNombreUbicacionDuplicado,
  MENSAJE_NOMBRE_UBICACION_DUPLICADO,
  MENSAJE_TIPO_UBICACION_INVALIDO,
  MENSAJE_UBICACION_NO_ENCONTRADA,
} from "../domain/ubicacion"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import { ServicioActualizarUbicacion } from "./servicio-actualizar-ubicacion"

type UbicacionBase = {
  id: number
  name: string
  type: "room" | "vault"
}

function crearRepositorio(existente: UbicacionBase | null) {
  const existeNombre = vi.fn(async () => false)
  const actualizar = vi.fn(
    async (id: number, datos: { name: string; type: "room" | "vault" }) => ({
      id,
      ...datos,
    }),
  )
  const repositorio: RepositorioUbicaciones = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => existente),
    existeNombre,
    crear: vi.fn(async () => ({ id: 1, name: "Sala", type: "room" as const })),
    actualizar,
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
  }
  return { repositorio, existeNombre, actualizar }
}

describe("caso de uso actualizar ubicación", () => {
  it("actualiza nombre y tipo de una ubicación existente", async () => {
    const { repositorio, existeNombre, actualizar } = crearRepositorio({
      id: 4,
      name: "Sala antigua",
      type: "room",
    })
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "  Bóveda nueva  ",
      type: "vault",
    })

    expect(existeNombre).toHaveBeenCalledWith("Bóveda nueva", 4)
    expect(actualizar).toHaveBeenCalledWith(4, {
      name: "Bóveda nueva",
      type: "vault",
    })
    expect(resultado).toEqual({
      ok: true,
      ubicacion: { id: 4, name: "Bóveda nueva", type: "vault" },
    })
  })

  it("permite guardar sin cambios", async () => {
    const { repositorio, existeNombre, actualizar } = crearRepositorio({
      id: 4,
      name: "Sala central",
      type: "room",
    })
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Sala central",
      type: "room",
    })

    expect(existeNombre).not.toHaveBeenCalled()
    expect(actualizar).toHaveBeenCalledWith(4, {
      name: "Sala central",
      type: "room",
    })
    expect(resultado.ok).toBe(true)
  })

  it("permite cambiar solo el tipo sin comprobar duplicado", async () => {
    const { repositorio, existeNombre, actualizar } = crearRepositorio({
      id: 4,
      name: "Sala central",
      type: "room",
    })
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Sala central",
      type: "vault",
    })

    expect(existeNombre).not.toHaveBeenCalled()
    expect(actualizar).toHaveBeenCalledWith(4, {
      name: "Sala central",
      type: "vault",
    })
    expect(resultado).toEqual({
      ok: true,
      ubicacion: { id: 4, name: "Sala central", type: "vault" },
    })
  })

  it("rechaza un nombre duplicado de otro registro", async () => {
    const { repositorio, existeNombre, actualizar } = crearRepositorio({
      id: 4,
      name: "Sala antigua",
      type: "room",
    })
    existeNombre.mockResolvedValue(true)
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Sala central",
      type: "room",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_UBICACION_DUPLICADO,
    })
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("informa no encontrado si la ubicación no existe", async () => {
    const { repositorio, actualizar } = crearRepositorio(null)
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Sala central",
      type: "room",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
    })
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("informa no encontrado sin consultar la base si el id es inválido", async () => {
    const { repositorio, actualizar } = crearRepositorio(null)
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 0,
      name: "Sala central",
      type: "room",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
    })
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("rechaza un tipo inválido al actualizar", async () => {
    const { repositorio, actualizar } = crearRepositorio({
      id: 4,
      name: "Sala antigua",
      type: "room",
    })
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Sala antigua",
      type: "almacen",
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.type).toBe(MENSAJE_TIPO_UBICACION_INVALIDO)
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("traduce la violación de unicidad de la base de datos a duplicado", async () => {
    const { repositorio, actualizar } = crearRepositorio({
      id: 4,
      name: "Sala antigua",
      type: "room",
    })
    actualizar.mockRejectedValue(new ErrorNombreUbicacionDuplicado())
    const servicio = new ServicioActualizarUbicacion({
      repositorioUbicaciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 4,
      name: "Sala nueva",
      type: "room",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_NOMBRE_UBICACION_DUPLICADO,
    })
  })
})
