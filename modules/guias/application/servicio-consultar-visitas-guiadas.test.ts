import { describe, expect, it, vi } from "vitest"
import type { GuiaDetalle } from "../domain/guia"
import type { Horario } from "../domain/horario"
import type { VisitaGuiadaDetalle } from "../domain/visita-guiada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import { ServicioConsultarVisitasGuiadas } from "./servicio-consultar-visitas-guiadas"

function crearGuias(guias: GuiaDetalle[]): RepositorioGuias {
  return {
    listarDetalladas: vi.fn(async () => guias),
    listarUsuariosCandidatos: vi.fn(async () => []),
    listarIdiomas: vi.fn(async () => []),
    obtenerUsuario: vi.fn(async () => null),
    crear: vi.fn(async () => {
      throw new Error("no usado")
    }),
    obtenerDetalle: vi.fn(async () => null),
    obtenerDetallePorUsuario: vi.fn(async () => null),
    asignarIdiomas: vi.fn(async () => {}),
    quitarIdioma: vi.fn(async () => false),
  }
}

function crearHorarios(horarios: Horario[]): RepositorioHorarios {
  return {
    listar: vi.fn(async () => horarios),
    existeDuplicado: vi.fn(async () => false),
    crear: vi.fn(async () => {
      throw new Error("no usado")
    }),
  }
}

function crearTours(visitas: VisitaGuiadaDetalle[]): RepositorioTours {
  return {
    listarDetalladas: vi.fn(async () => visitas),
    obtenerDetallePorGuia: vi.fn(async () => null),
    existeDuplicado: vi.fn(async () => false),
    crear: vi.fn(async () => {
      throw new Error("no usado")
    }),
  }
}

const guiaSofia: GuiaDetalle = {
  id: 4,
  userId: 2,
  names: "Sofía",
  surnames: "Vargas",
  usuarioEmail: "guia@museoarte.local",
  usuarioNombre: "Sofía Vargas",
  idiomas: [],
}

const guiaLuis: GuiaDetalle = {
  id: 5,
  userId: 3,
  names: "Luis",
  surnames: "Álvarez",
  usuarioEmail: "luis@museoarte.local",
  usuarioNombre: "Luis Álvarez",
  idiomas: [],
}

describe("caso de uso consultar visitas guiadas", () => {
  it("lista visitas ordenadas con datos de guía y horario", async () => {
    const visitas: VisitaGuiadaDetalle[] = [
      {
        id: 3,
        guideId: 4,
        scheduleId: 2,
        maxCapacity: 12,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: {
          id: 2,
          day: 3,
          startTime: "10:00:00",
          endTime: "12:00:00",
        },
      },
      {
        id: 2,
        guideId: 5,
        scheduleId: 1,
        maxCapacity: 8,
        guia: { id: 5, names: "Luis", surnames: "Álvarez" },
        horario: {
          id: 1,
          day: 1,
          startTime: "09:00:00",
          endTime: "11:00:00",
        },
      },
      {
        id: 1,
        guideId: 4,
        scheduleId: 1,
        maxCapacity: 15,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: {
          id: 1,
          day: 1,
          startTime: "09:00:00",
          endTime: "11:00:00",
        },
      },
    ]
    const servicio = new ServicioConsultarVisitasGuiadas({
      repositorioTours: crearTours(visitas),
      repositorioGuias: crearGuias([guiaSofia, guiaLuis]),
      repositorioHorarios: crearHorarios([
        { id: 2, day: 3, startTime: "10:00:00", endTime: "12:00:00" },
        { id: 1, day: 1, startTime: "09:00:00", endTime: "11:00:00" },
      ]),
    })

    const resultado = await servicio.ejecutar()

    expect(resultado.visitas.map((visita) => visita.id)).toEqual([2, 1, 3])
    expect(resultado.visitas[0]).toEqual({
      id: 2,
      guideId: 5,
      scheduleId: 1,
      maxCapacity: 8,
      guia: { id: 5, names: "Luis", surnames: "Álvarez" },
      horario: { id: 1, day: 1, startTime: "09:00", endTime: "11:00" },
    })
    expect(resultado.guias.map((guia) => guia.id)).toEqual([5, 4])
    expect(resultado.horarios.map((horario) => horario.id)).toEqual([1, 2])
  })

  it("devuelve estados vacíos cuando no hay catálogos", async () => {
    const servicio = new ServicioConsultarVisitasGuiadas({
      repositorioTours: crearTours([]),
      repositorioGuias: crearGuias([]),
      repositorioHorarios: crearHorarios([]),
    })

    await expect(servicio.ejecutar()).resolves.toEqual({
      visitas: [],
      guias: [],
      horarios: [],
    })
  })
})
