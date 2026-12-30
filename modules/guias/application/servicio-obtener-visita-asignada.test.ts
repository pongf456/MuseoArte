import { describe, expect, it, vi } from "vitest"
import type { GuiaDetalle } from "../domain/guia"
import type { ReservaTour, VisitaGuiadaDetalle } from "../domain/visita-guiada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioReservasTours } from "../ports/out/repositorio-reservas-tours"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import { ServicioObtenerVisitaAsignada } from "./servicio-obtener-visita-asignada"

const guias: GuiaDetalle[] = [
  {
    id: 4,
    userId: 10,
    names: "Sofía",
    surnames: "Vargas",
    usuarioEmail: "sofia@museoarte.local",
    usuarioNombre: "Sofía Vargas",
    idiomas: [],
  },
  {
    id: 5,
    userId: 11,
    names: "Mateo",
    surnames: "Ruiz",
    usuarioEmail: "mateo@museoarte.local",
    usuarioNombre: "Mateo Ruiz",
    idiomas: [],
  },
]

const visitaPropia: VisitaGuiadaDetalle = {
  id: 20,
  guideId: 4,
  scheduleId: 7,
  maxCapacity: 10,
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  horario: { id: 7, day: 2, startTime: "09:00:00", endTime: "11:00:00" },
}

const visitaAjena: VisitaGuiadaDetalle = {
  id: 21,
  guideId: 5,
  scheduleId: 8,
  maxCapacity: 5,
  guia: { id: 5, names: "Mateo", surnames: "Ruiz" },
  horario: { id: 8, day: 1, startTime: "14:00:00", endTime: "15:30:00" },
}

const reservas: ReservaTour[] = [
  {
    id: 101,
    names: "Ana",
    surnames: "Pérez",
    visitDate: "2026-04-14",
  },
  {
    id: 102,
    names: "Luis",
    surnames: "Gómez",
    visitDate: "2026-04-21",
  },
]

function crearServicio(opciones: {
  visita?: VisitaGuiadaDetalle | null
  guiasMock?: GuiaDetalle[]
  reservasMock?: ReservaTour[]
} = {}) {
  const repositorioGuias = {
    listarDetalladas: vi.fn(async () => opciones.guiasMock ?? guias),
  } as unknown as RepositorioGuias
  const repositorioTours = {
    obtenerDetallePorGuia: vi.fn(async () => opciones.visita ?? null),
  } as unknown as RepositorioTours
  const repositorioReservasTours = {
    contarPorTour: vi.fn(async () => ({})),
    listarPorTour: vi.fn(async () => opciones.reservasMock ?? reservas),
  } as unknown as RepositorioReservasTours
  return {
    servicio: new ServicioObtenerVisitaAsignada({
      repositorioGuias,
      repositorioTours,
      repositorioReservasTours,
    }),
    repositorioTours,
    repositorioReservasTours,
  }
}

describe("ServicioObtenerVisitaAsignada", () => {
  it("devuelve el detalle con sus reservas cuando el tour pertenece al guía", async () => {
    const { servicio, repositorioTours, repositorioReservasTours } =
      crearServicio({ visita: visitaPropia })

    const detalle = await servicio.ejecutar(10, 20)

    expect(repositorioTours.obtenerDetallePorGuia).toHaveBeenCalledWith(20, 4)
    expect(repositorioReservasTours.listarPorTour).toHaveBeenCalledWith(20)
    expect(detalle).toMatchObject({
      id: 20,
      guideId: 4,
      maxCapacity: 10,
      boletosReservados: 2,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { day: 2, startTime: "09:00", endTime: "11:00" },
      reservas: [
        {
          id: 101,
          names: "Ana",
          surnames: "Pérez",
          visitDate: "2026-04-14",
        },
        {
          id: 102,
          names: "Luis",
          surnames: "Gómez",
          visitDate: "2026-04-21",
        },
      ],
    })
  })

  it("devuelve null si el tour pertenece a otro guía", async () => {
    const { servicio, repositorioReservasTours } = crearServicio({
      visita: visitaAjena,
    })

    expect(await servicio.ejecutar(10, 21)).toBeNull()
    expect(repositorioReservasTours.listarPorTour).not.toHaveBeenCalled()
  })

  it("devuelve null si el tour no existe", async () => {
    const { servicio } = crearServicio({ visita: null })

    expect(await servicio.ejecutar(10, 999)).toBeNull()
  })

  it("devuelve null si el usuario no tiene guía vinculado", async () => {
    const { servicio, repositorioTours } = crearServicio({ visita: visitaPropia })

    expect(await servicio.ejecutar(99, 20)).toBeNull()
    expect(repositorioTours.obtenerDetallePorGuia).not.toHaveBeenCalled()
  })

  it("devuelve null con identificadores inválidos", async () => {
    const { servicio, repositorioTours } = crearServicio({ visita: visitaPropia })

    expect(await servicio.ejecutar(10, 0)).toBeNull()
    expect(await servicio.ejecutar(0, 20)).toBeNull()
    expect(repositorioTours.obtenerDetallePorGuia).not.toHaveBeenCalled()
  })
})
