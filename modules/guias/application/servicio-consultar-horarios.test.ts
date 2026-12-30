import { describe, expect, it, vi } from "vitest"
import type { Horario } from "../domain/horario"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import { ServicioConsultarHorarios } from "./servicio-consultar-horarios"

function crearRepositorio(horarios: Horario[]): RepositorioHorarios {
  return {
    listar: vi.fn(async () => horarios),
    existeDuplicado: vi.fn(async () => false),
    crear: vi.fn(async (horario) => ({ ...horario, id: 1 })),
  }
}

describe("caso de uso consultar horarios", () => {
  it("devuelve los horarios ordenados por día y hora con horas formateadas", async () => {
    const repositorio = crearRepositorio([
      { id: 3, day: 5, startTime: "10:00:00", endTime: "12:00:00" },
      { id: 1, day: 1, startTime: "14:00:00", endTime: "16:00:00" },
      { id: 2, day: 1, startTime: "09:00:00", endTime: "11:00:00" },
      {
        id: 4,
        day: 0 as unknown as Horario["day"],
        startTime: "09:00:00",
        endTime: "10:00:00",
      },
    ])
    const servicio = new ServicioConsultarHorarios({
      repositorioHorarios: repositorio,
    })

    const resultado = await servicio.ejecutar()

    expect(resultado).toEqual([
      { id: 2, day: 1, startTime: "09:00", endTime: "11:00" },
      { id: 1, day: 1, startTime: "14:00", endTime: "16:00" },
      { id: 3, day: 5, startTime: "10:00", endTime: "12:00" },
    ])
    expect(repositorio.listar).toHaveBeenCalledTimes(1)
  })

  it("devuelve lista vacía cuando no hay horarios", async () => {
    const servicio = new ServicioConsultarHorarios({
      repositorioHorarios: crearRepositorio([]),
    })

    await expect(servicio.ejecutar()).resolves.toEqual([])
  })
})
