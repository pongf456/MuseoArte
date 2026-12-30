import { describe, expect, it, vi } from "vitest"
import {
  claveDuplicado,
  MENSAJE_DIA_INVALIDO,
  MENSAJE_DUPLICADO,
  MENSAJE_RANGO_HORAS,
  type Horario,
  type HorarioSinId,
} from "../domain/horario"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import { ServicioRegistrarHorario } from "./servicio-registrar-horario"

function crearRepositorio(iniciales: Horario[] = []) {
  const horarios = [...iniciales]
  let siguienteId = 100

  const listar = vi.fn(async () => [...horarios])
  const existeDuplicado = vi.fn(async (horario: HorarioSinId) =>
    horarios.some(
      (existente) =>
        claveDuplicado(existente) === claveDuplicado(horario),
    ),
  )
  const crear = vi.fn(async (horario: HorarioSinId): Promise<Horario> => {
    const nuevo = { ...horario, id: siguienteId++ }
    horarios.push(nuevo)
    return nuevo
  })

  const repositorio: RepositorioHorarios = {
    listar,
    existeDuplicado,
    crear,
  }
  return { repositorio, horarios, listar, existeDuplicado, crear }
}

describe("caso de uso registrar horario", () => {
  it("registra un horario válido normalizando las horas", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarHorario({
      repositorioHorarios: repositorio,
    })

    const resultado = await servicio.ejecutar({
      day: 2,
      startTime: "09:00",
      endTime: "11:30",
    })

    expect(resultado).toEqual({
      ok: true,
      horario: { id: 100, day: 2, startTime: "09:00", endTime: "11:30" },
    })
    expect(crear).toHaveBeenCalledWith({
      day: 2,
      startTime: "09:00:00",
      endTime: "11:30:00",
    })
  })

  it("rechaza día 0 u 8 con validación por campo", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarHorario({
      repositorioHorarios: repositorio,
    })

    for (const day of [0, 8]) {
      const resultado = await servicio.ejecutar({
        day,
        startTime: "09:00",
        endTime: "10:00",
      })
      expect(resultado.ok).toBe(false)
      if (resultado.ok || resultado.codigo !== "validacion") continue
      expect(resultado.errores.day).toBe(MENSAJE_DIA_INVALIDO)
    }
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza hora de fin igual o menor que la de inicio", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarHorario({
      repositorioHorarios: repositorio,
    })

    for (const endTime of ["10:00", "09:30"]) {
      const resultado = await servicio.ejecutar({
        day: 1,
        startTime: "10:00",
        endTime,
      })
      expect(resultado.ok).toBe(false)
      if (resultado.ok || resultado.codigo !== "validacion") continue
      expect(resultado.errores.endTime).toBe(MENSAJE_RANGO_HORAS)
    }
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza horas vacías o con formato inválido", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarHorario({
      repositorioHorarios: repositorio,
    })

    const vacio = await servicio.ejecutar({
      day: 1,
      startTime: "",
      endTime: "",
    })
    expect(vacio.ok).toBe(false)
    if (!vacio.ok && vacio.codigo === "validacion") {
      expect(vacio.errores.startTime).toBe("Ingresa la hora de inicio")
      expect(vacio.errores.endTime).toBe("Ingresa la hora de fin")
    }

    const formato = await servicio.ejecutar({
      day: 1,
      startTime: "25:00",
      endTime: "10:00",
    })
    expect(formato.ok).toBe(false)
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza duplicado exacto con mensaje claro y no crea", async () => {
    const { repositorio, crear } = crearRepositorio([
      { id: 1, day: 4, startTime: "15:00:00", endTime: "17:00:00" },
    ])
    const servicio = new ServicioRegistrarHorario({
      repositorioHorarios: repositorio,
    })

    const resultado = await servicio.ejecutar({
      day: 4,
      startTime: "15:00",
      endTime: "17:00",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_DUPLICADO,
    })
    expect(crear).not.toHaveBeenCalled()
  })

  it("permite el mismo día con horario distinto", async () => {
    const { repositorio, crear } = crearRepositorio([
      { id: 1, day: 4, startTime: "15:00:00", endTime: "17:00:00" },
    ])
    const servicio = new ServicioRegistrarHorario({
      repositorioHorarios: repositorio,
    })

    const resultado = await servicio.ejecutar({
      day: 4,
      startTime: "17:00",
      endTime: "19:00",
    })

    expect(resultado.ok).toBe(true)
    expect(crear).toHaveBeenCalledTimes(1)
  })
})
