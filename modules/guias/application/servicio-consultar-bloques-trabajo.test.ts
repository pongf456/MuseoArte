import { describe, expect, it, vi } from "vitest"
import type { Guia } from "../domain/guia"
import type { Horario } from "../domain/horario"
import type { VisitaGuiada } from "../domain/visita-guiada"
import type { RepositorioBloquesTrabajo } from "../ports/out/repositorio-bloques-trabajo"
import { ServicioConsultarBloquesTrabajo } from "./servicio-consultar-bloques-trabajo"

const guia: Guia = {
  id: 4,
  userId: 2,
  names: "Sofía",
  surnames: "Vargas",
}

const horarios: Horario[] = [
  { id: 8, day: 1, startTime: "14:00:00", endTime: "16:00:00" },
  { id: 7, day: 2, startTime: "09:00:00", endTime: "11:00:00" },
]

const tours: VisitaGuiada[] = [
  { id: 12, guideId: 4, scheduleId: 8, maxCapacity: 18 },
]

function crearRepositorio(guiaActual: Guia | null = guia) {
  const repositorio: RepositorioBloquesTrabajo = {
    obtenerGuiaPorUsuario: vi.fn(async () => guiaActual),
    listarHorarios: vi.fn(async () => horarios),
    listarToursPorGuia: vi.fn(async () => tours),
    crearTours: vi.fn(async () => []),
  }
  return repositorio
}

describe("caso de uso consultar bloques de trabajo", () => {
  it("lista bloques ordenados con los seleccionados del guía marcados y su cupo", async () => {
    const repositorio = crearRepositorio()
    const servicio = new ServicioConsultarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2)

    expect(repositorio.obtenerGuiaPorUsuario).toHaveBeenCalledWith(2)
    expect(repositorio.listarToursPorGuia).toHaveBeenCalledWith(4)
    expect(resultado).toEqual({
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      bloques: [
        {
          horario: { id: 8, day: 1, startTime: "14:00", endTime: "16:00" },
          seleccionado: true,
          maxCapacity: 18,
          tourId: 12,
        },
        {
          horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
          seleccionado: false,
          maxCapacity: null,
          tourId: null,
        },
      ],
    })
  })

  it("indica guía no vinculado y devuelve los bloques sin seleccionar", async () => {
    const repositorio = crearRepositorio(null)
    const servicio = new ServicioConsultarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2)

    expect(resultado.guia).toBeNull()
    expect(resultado.bloques).toHaveLength(2)
    expect(resultado.bloques.every((bloque) => !bloque.seleccionado)).toBe(
      true,
    )
    expect(repositorio.listarToursPorGuia).not.toHaveBeenCalled()
  })

  it("devuelve todos los bloques sin seleccionar si el guía aún no tiene tours", async () => {
    const repositorio = crearRepositorio()
    vi.mocked(repositorio.listarToursPorGuia).mockResolvedValue([])
    const servicio = new ServicioConsultarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2)

    expect(resultado.bloques).toHaveLength(2)
    expect(
      resultado.bloques.every(
        (bloque) =>
          !bloque.seleccionado &&
          bloque.maxCapacity === null &&
          bloque.tourId === null,
      ),
    ).toBe(true)
  })

  it("devuelve lista vacía si no hay horarios definidos", async () => {
    const repositorio = crearRepositorio()
    vi.mocked(repositorio.listarHorarios).mockResolvedValue([])
    const servicio = new ServicioConsultarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2)

    expect(resultado.bloques).toEqual([])
  })
})
