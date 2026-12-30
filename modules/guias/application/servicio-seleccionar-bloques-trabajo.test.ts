import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_BLOQUE_DUPLICADO,
  MENSAJE_BLOQUE_REQUERIDO,
  MENSAJE_BLOQUES_REPETIDOS,
  MENSAJE_GUIA_NO_VINCULADO,
} from "../domain/bloque-trabajo"
import type { Guia } from "../domain/guia"
import type { Horario } from "../domain/horario"
import {
  ErrorVisitaGuiadaDuplicada,
  MENSAJE_CUPO_INVALIDO,
  MENSAJE_HORARIO_NO_EXISTE,
  type DatosVisitaGuiada,
  type VisitaGuiada,
} from "../domain/visita-guiada"
import type { RepositorioBloquesTrabajo } from "../ports/out/repositorio-bloques-trabajo"
import { ServicioSeleccionarBloquesTrabajo } from "./servicio-seleccionar-bloques-trabajo"

const guia: Guia = {
  id: 4,
  userId: 2,
  names: "Sofía",
  surnames: "Vargas",
}

const horarios: Horario[] = [
  { id: 7, day: 2, startTime: "09:00:00", endTime: "11:00:00" },
  { id: 8, day: 1, startTime: "14:00:00", endTime: "16:00:00" },
]

function crearDependencias(opciones: {
  guia?: Guia | null
  horarios?: Horario[]
  tours?: VisitaGuiada[]
  falloCrear?: Error
} = {}) {
  const creados: DatosVisitaGuiada[] = []
  let siguienteId = 20

  const repositorio: RepositorioBloquesTrabajo = {
    obtenerGuiaPorUsuario: vi.fn(async () =>
      opciones.guia === undefined ? guia : opciones.guia,
    ),
    listarHorarios: vi.fn(async () => opciones.horarios ?? horarios),
    listarToursPorGuia: vi.fn(async () => opciones.tours ?? []),
    crearTours: vi.fn(
      async (datos: DatosVisitaGuiada[]): Promise<VisitaGuiada[]> => {
        if (opciones.falloCrear) throw opciones.falloCrear
        const resultado = datos.map((dato) => ({
          ...dato,
          id: siguienteId++,
        }))
        creados.push(...datos)
        return resultado
      },
    ),
  }

  return { repositorio, creados }
}

describe("caso de uso seleccionar bloques de trabajo", () => {
  it("crea un tour con el guide_id derivado del usuario autenticado", async () => {
    const { repositorio, creados } = crearDependencias()
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2, {
      guideId: 999,
      bloques: [{ scheduleId: 7, maxCapacity: 15 }],
    })

    expect(repositorio.obtenerGuiaPorUsuario).toHaveBeenCalledWith(2)
    expect(creados).toEqual([
      { guideId: 4, scheduleId: 7, maxCapacity: 15 },
    ])
    expect(resultado).toEqual({
      ok: true,
      bloques: [
        {
          horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
          seleccionado: true,
          maxCapacity: 15,
          tourId: 20,
        },
      ],
    })
  })

  it("crea varios bloques en una sola llamada atómica", async () => {
    const { repositorio, creados } = crearDependencias()
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2, {
      bloques: [
        { scheduleId: 7, maxCapacity: 10 },
        { scheduleId: 8, maxCapacity: 12 },
      ],
    })

    expect(repositorio.crearTours).toHaveBeenCalledTimes(1)
    expect(creados).toEqual([
      { guideId: 4, scheduleId: 7, maxCapacity: 10 },
      { guideId: 4, scheduleId: 8, maxCapacity: 12 },
    ])
    expect(resultado.ok).toBe(true)
    if (resultado.ok) expect(resultado.bloques).toHaveLength(2)
  })

  it("rechaza cupo cero, negativo, decimal o no numérico por campo", async () => {
    const { repositorio, creados } = crearDependencias()
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    for (const maxCapacity of [0, -5, 1.5, Number.NaN]) {
      const resultado = await servicio.ejecutar(2, {
        bloques: [{ scheduleId: 7, maxCapacity }],
      })
      expect(resultado.ok).toBe(false)
      if (!resultado.ok && resultado.codigo === "validacion") {
        expect(resultado.errores.cupos?.["7"]).toBe(MENSAJE_CUPO_INVALIDO)
      } else {
        throw new Error("Debió devolver error de validación de cupo")
      }
    }
    expect(repositorio.crearTours).not.toHaveBeenCalled()
    expect(creados).toEqual([])
  })

  it("rechaza selección vacía y bloques repetidos sin crear", async () => {
    const { repositorio } = crearDependencias()
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const vacio = await servicio.ejecutar(2, { bloques: [] })
    expect(vacio.ok).toBe(false)
    if (!vacio.ok && vacio.codigo === "validacion") {
      expect(vacio.errores.bloques).toBe(MENSAJE_BLOQUE_REQUERIDO)
    }

    const repetido = await servicio.ejecutar(2, {
      bloques: [
        { scheduleId: 7, maxCapacity: 10 },
        { scheduleId: 7, maxCapacity: 12 },
      ],
    })
    expect(repetido.ok).toBe(false)
    if (!repetido.ok && repetido.codigo === "validacion") {
      expect(repetido.errores.bloques).toBe(MENSAJE_BLOQUES_REPETIDOS)
    }
    expect(repositorio.crearTours).not.toHaveBeenCalled()
  })

  it("rechaza bloque ya seleccionado sin duplicar (guide_id, schedule_id)", async () => {
    const { repositorio } = crearDependencias({
      tours: [{ id: 12, guideId: 4, scheduleId: 7, maxCapacity: 10 }],
    })
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2, {
      bloques: [{ scheduleId: 7, maxCapacity: 20 }],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_BLOQUE_DUPLICADO,
    })
    expect(repositorio.crearTours).not.toHaveBeenCalled()
  })

  it("traduce la violación única 23505 a duplicado sin parciales", async () => {
    const { repositorio, creados } = crearDependencias({
      falloCrear: new ErrorVisitaGuiadaDuplicada(),
    })
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2, {
      bloques: [
        { scheduleId: 7, maxCapacity: 10 },
        { scheduleId: 8, maxCapacity: 20 },
      ],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_BLOQUE_DUPLICADO,
    })
    expect(creados).toEqual([])
  })

  it("rechaza horario inexistente sin crear ninguno", async () => {
    const { repositorio } = crearDependencias()
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2, {
      bloques: [
        { scheduleId: 7, maxCapacity: 10 },
        { scheduleId: 99, maxCapacity: 20 },
      ],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "horario_no_existe",
      mensaje: MENSAJE_HORARIO_NO_EXISTE,
    })
    expect(repositorio.crearTours).not.toHaveBeenCalled()
  })

  it("rechaza usuario guía sin registro vinculado", async () => {
    const { repositorio } = crearDependencias({ guia: null })
    const servicio = new ServicioSeleccionarBloquesTrabajo({
      repositorioBloquesTrabajo: repositorio,
    })

    const resultado = await servicio.ejecutar(2, {
      bloques: [{ scheduleId: 7, maxCapacity: 10 }],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "guia_no_vinculado",
      mensaje: MENSAJE_GUIA_NO_VINCULADO,
    })
    expect(repositorio.crearTours).not.toHaveBeenCalled()
  })
})
