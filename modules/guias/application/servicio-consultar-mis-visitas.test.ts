import { describe, expect, it, vi } from "vitest"
import type { GuiaDetalle } from "../domain/guia"
import type { VisitaGuiadaDetalle } from "../domain/visita-guiada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioReservasTours } from "../ports/out/repositorio-reservas-tours"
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

function crearServicio(
  visitasMock = visitas,
  reservas: Record<number, number> = { 20: 3, 22: 1 },
  guiasMock = guias,
) {
  const repositorioGuias = {
    listarDetalladas: vi.fn(async () => guiasMock),
  } as unknown as RepositorioGuias
  const repositorioTours = {
    listarDetalladas: vi.fn(async () => visitasMock),
  } as unknown as RepositorioTours
  const repositorioReservasTours = {
    contarPorTour: vi.fn(async () => reservas),
    listarPorTour: vi.fn(async () => []),
  } as unknown as RepositorioReservasTours
  return {
    servicio: new ServicioConsultarMisVisitas({
      repositorioGuias,
      repositorioTours,
      repositorioReservasTours,
    }),
    repositorioReservasTours,
  }
}

describe("ServicioConsultarMisVisitas", () => {
  it("lista solo las visitas del guía del usuario, ordenadas por día y hora", async () => {
    const { servicio } = crearServicio()

    const resultado = await servicio.ejecutar(10)

    expect(resultado.guia).toEqual({
      id: 4,
      names: "Sofía",
      surnames: "Vargas",
    })
    expect(resultado.visitas.map((visita) => visita.id)).toEqual([20, 22])
    expect(resultado.visitas[0]).toMatchObject({
      id: 20,
      guideId: 4,
      maxCapacity: 10,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { day: 2, startTime: "09:00", endTime: "11:00" },
    })
  })

  it("incluye el conteo de reservas de operador y visitante por tour", async () => {
    const { servicio, repositorioReservasTours } = crearServicio(visitas, {
      20: 3,
      22: 1,
    })

    const resultado = await servicio.ejecutar(10)

    expect(repositorioReservasTours.contarPorTour).toHaveBeenCalledWith([
      20, 22,
    ])
    expect(resultado.visitas.map((visita) => visita.boletosReservados)).toEqual(
      [3, 1],
    )
  })

  it("usa cero reservas para tours sin boletos en el mapa", async () => {
    const { servicio } = crearServicio(visitas, {})

    const resultado = await servicio.ejecutar(10)

    expect(resultado.visitas.map((visita) => visita.boletosReservados)).toEqual(
      [0, 0],
    )
  })

  it("devuelve guía nulo y lista vacía cuando el usuario no tiene guía vinculado", async () => {
    const { servicio } = crearServicio()

    expect(await servicio.ejecutar(99)).toEqual({ guia: null, visitas: [] })
  })

  it("devuelve guía nulo para un identificador inválido", async () => {
    const { servicio } = crearServicio()

    expect(await servicio.ejecutar(0)).toEqual({ guia: null, visitas: [] })
    expect(await servicio.ejecutar(-3)).toEqual({ guia: null, visitas: [] })
  })

  it("devuelve guía con lista vacía cuando el guía no tiene tours asignados", async () => {
    const { servicio } = crearServicio(visitas.filter((v) => v.guideId !== 4))

    const resultado = await servicio.ejecutar(10)

    expect(resultado.guia).toMatchObject({ id: 4 })
    expect(resultado.visitas).toEqual([])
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

    const { servicio } = crearServicio(conVisitaInvalida)

    const resultado = await servicio.ejecutar(10)

    expect(resultado.visitas.map((visita) => visita.id)).toEqual([20, 22])
  })
})
