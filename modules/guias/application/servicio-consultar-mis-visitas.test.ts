import { describe, expect, it, vi } from "vitest"
import type { GuiaDetalle } from "../domain/guia"
import type { VisitaGuiadaDetalle } from "../domain/visita-guiada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import { ServicioConsultarMisVisitas } from "./servicio-consultar-mis-visitas"

const guias: GuiaDetalle[] = [
  {
    id: 4,
    userId: 10,
    names: "Sofía",
    surnames: "Vargas",
    usuarioEmail: "sofia@museoarte.local",
    usuarioNombre: "Sofía Vargas",
    idiomas: [{ id: 1, tag: "es" }],
  },
  {
    id: 5,
    userId: 11,
    names: "Mateo",
    surnames: "Ruiz",
    usuarioEmail: "mateo@museoarte.local",
    usuarioNombre: "Mateo Ruiz",
    idiomas: [{ id: 2, tag: "en" }],
  },
]

const visitas: VisitaGuiadaDetalle[] = [
  {
    id: 20,
    guideId: 4,
    scheduleId: 7,
    maxCapacity: 10,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00:00", endTime: "11:00:00" },
  },
  {
    id: 21,
    guideId: 5,
    scheduleId: 8,
    maxCapacity: 5,
    guia: { id: 5, names: "Mateo", surnames: "Ruiz" },
    horario: { id: 8, day: 1, startTime: "14:00:00", endTime: "15:30:00" },
  },
  {
    id: 22,
    guideId: 4,
    scheduleId: 9,
    maxCapacity: 6,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 9, day: 4, startTime: "10:00:00", endTime: "12:00:00" },
  },
]

function crearServicio(visitasMock = visitas) {
  const repositorioGuias = {
    listarDetalladas: vi.fn(async () => guias),
  } as unknown as RepositorioGuias
  const repositorioTours = {
    listarDetalladas: vi.fn(async () => visitasMock),
  } as unknown as RepositorioTours
  return new ServicioConsultarMisVisitas({ repositorioGuias, repositorioTours })
}

describe("ServicioConsultarMisVisitas", () => {
  it("lista solo las visitas del guía del usuario, ordenadas por día y hora", async () => {
    const visitasAsignadas = await crearServicio().ejecutar(10)

    expect(visitasAsignadas.map((visita) => visita.id)).toEqual([20, 22])
    expect(visitasAsignadas[0]).toMatchObject({
      id: 20,
      guideId: 4,
      maxCapacity: 10,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { day: 2, startTime: "09:00", endTime: "11:00" },
    })
  })

  it("devuelve lista vacía cuando el usuario no tiene guía vinculado", async () => {
    expect(await crearServicio().ejecutar(99)).toEqual([])
  })

  it("devuelve lista vacía para un identificador inválido", async () => {
    expect(await crearServicio().ejecutar(0)).toEqual([])
    expect(await crearServicio().ejecutar(-3)).toEqual([])
  })

  it("omite visitas con cupo máximo inválido", async () => {
    const conVisitaInvalida: VisitaGuiadaDetalle[] = [
      ...visitas,
      {
        id: 23,
        guideId: 4,
        scheduleId: 10,
        maxCapacity: 0,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: { id: 10, day: 3, startTime: "08:00:00", endTime: "09:00:00" },
      },
    ]

    const resultado = await crearServicio(conVisitaInvalida).ejecutar(10)

    expect(resultado.map((visita) => visita.id)).toEqual([20, 22])
  })
})
