import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_GUIA_NO_ENCONTRADO,
  type GuiaDetalle,
} from "../domain/guia"
import type { Horario } from "../domain/horario"
import {
  ErrorVisitaGuiadaDuplicada,
  MENSAJE_CUPO_INVALIDO,
  MENSAJE_GUIA_REQUERIDO,
  MENSAJE_HORARIO_NO_EXISTE,
  MENSAJE_HORARIO_REQUERIDO,
  MENSAJE_VISITA_DUPLICADA,
  type DatosVisitaGuiada,
  type VisitaGuiada,
  type VisitaGuiadaDetalle,
} from "../domain/visita-guiada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import { ServicioProgramarVisitaGuiada } from "./servicio-programar-visita-guiada"

const guia: GuiaDetalle = {
  id: 4,
  userId: 2,
  names: "Sofía",
  surnames: "Vargas",
  usuarioEmail: "guia@museoarte.local",
  usuarioNombre: "Sofía Vargas Mendoza",
  idiomas: [],
}

const horario: Horario = {
  id: 7,
  day: 2,
  startTime: "09:00:00",
  endTime: "11:00:00",
}

function crearDependencias(opciones: {
  guias?: GuiaDetalle[]
  horarios?: Horario[]
  visitas?: VisitaGuiadaDetalle[]
  falloCrear?: Error
  existenteDuplicado?: boolean
} = {}) {
  const tours: DatosVisitaGuiada[] = []

  const repositorioTours: RepositorioTours = {
    listarDetalladas: vi.fn(async () => opciones.visitas ?? []),
    obtenerDetallePorGuia: vi.fn(async () => null),
    existeDuplicado: vi.fn(async (guideId: number, scheduleId: number) =>
      opciones.existenteDuplicado ||
      (opciones.visitas ?? []).some(
        (visita) =>
          visita.guideId === guideId && visita.scheduleId === scheduleId,
      ),
    ),
    crear: vi.fn(async (datos: DatosVisitaGuiada): Promise<VisitaGuiada> => {
      if (opciones.falloCrear) throw opciones.falloCrear
      tours.push(datos)
      return { ...datos, id: 20 }
    }),
  }

  const repositorioGuias = {
    listarDetalladas: vi.fn(async () => opciones.guias ?? [guia]),
    listarUsuariosCandidatos: vi.fn(async () => []),
    listarIdiomas: vi.fn(async () => []),
    obtenerUsuario: vi.fn(async () => null),
    crear: vi.fn(async () => {
      throw new Error("no usado")
    }),
    obtenerDetalle: vi.fn(async (id: number) =>
      (opciones.guias ?? [guia]).find((item) => item.id === id) ?? null,
    ),
    obtenerDetallePorUsuario: vi.fn(async () => null),
    asignarIdiomas: vi.fn(async () => {}),
    quitarIdioma: vi.fn(async () => false),
  } satisfies RepositorioGuias

  const repositorioHorarios = {
    listar: vi.fn(async () => opciones.horarios ?? [horario]),
    existeDuplicado: vi.fn(async () => false),
    crear: vi.fn(async () => {
      throw new Error("no usado")
    }),
  } satisfies RepositorioHorarios

  return {
    dependencias: { repositorioTours, repositorioGuias, repositorioHorarios },
    repositorioTours,
    repositorioGuias,
    repositorioHorarios,
    tours,
  }
}

describe("caso de uso programar visita guiada", () => {
  it("programa una visita válida con guía y horario existentes", async () => {
    const { dependencias, tours } = crearDependencias()
    const servicio = new ServicioProgramarVisitaGuiada(dependencias)

    const resultado = await servicio.ejecutar({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(resultado).toEqual({
      ok: true,
      visita: {
        id: 20,
        guideId: 4,
        scheduleId: 7,
        maxCapacity: 20,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      },
    })
    expect(tours).toEqual([{ guideId: 4, scheduleId: 7, maxCapacity: 20 }])
  })

  it("rechaza duplicado (guide_id, schedule_id) con mensaje claro", async () => {
    const { dependencias, repositorioTours } = crearDependencias({
      existenteDuplicado: true,
    })
    const servicio = new ServicioProgramarVisitaGuiada(dependencias)

    const resultado = await servicio.ejecutar({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_VISITA_DUPLICADA,
    })
    expect(repositorioTours.crear).not.toHaveBeenCalled()
  })

  it("rechaza duplicado si la restricción única salta en una carrera", async () => {
    const { dependencias } = crearDependencias({
      falloCrear: new ErrorVisitaGuiadaDuplicada(),
    })
    const servicio = new ServicioProgramarVisitaGuiada(dependencias)

    const resultado = await servicio.ejecutar({
      guideId: 4,
      scheduleId: 7,
      maxCapacity: 20,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_VISITA_DUPLICADA,
    })
  })

  it("rechaza cupo menor o igual a cero, decimal o inválido", async () => {
    const { dependencias, repositorioTours } = crearDependencias()
    const servicio = new ServicioProgramarVisitaGuiada(dependencias)

    for (const maxCapacity of [0, -5, 1.5, Number.NaN]) {
      const resultado = await servicio.ejecutar({
        guideId: 4,
        scheduleId: 7,
        maxCapacity,
      })
      expect(resultado.ok).toBe(false)
      if (!resultado.ok && resultado.codigo === "validacion") {
        expect(resultado.errores.maxCapacity).toBe(MENSAJE_CUPO_INVALIDO)
      } else {
        throw new Error("Debió devolver error de validación de cupo")
      }
    }
    expect(repositorioTours.crear).not.toHaveBeenCalled()
  })

  it("exige seleccionar guía y horario", async () => {
    const { dependencias } = crearDependencias()
    const servicio = new ServicioProgramarVisitaGuiada(dependencias)

    const resultado = await servicio.ejecutar({
      maxCapacity: 10,
    })

    expect(resultado.ok).toBe(false)
    if (!resultado.ok && resultado.codigo === "validacion") {
      expect(resultado.errores.guideId).toBe(MENSAJE_GUIA_REQUERIDO)
      expect(resultado.errores.scheduleId).toBe(MENSAJE_HORARIO_REQUERIDO)
    }
  })

  it("rechaza guía inexistente sin crear", async () => {
    const { dependencias, repositorioTours } = crearDependencias()
    const servicio = new ServicioProgramarVisitaGuiada(dependencias)

    const resultado = await servicio.ejecutar({
      guideId: 99,
      scheduleId: 7,
      maxCapacity: 10,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "guia_no_encontrado",
      mensaje: MENSAJE_GUIA_NO_ENCONTRADO,
    })
    expect(repositorioTours.crear).not.toHaveBeenCalled()
  })

  it("rechaza horario inexistente sin crear", async () => {
    const { dependencias, repositorioTours } = crearDependencias()
    const servicio = new ServicioProgramarVisitaGuiada(dependencias)

    const resultado = await servicio.ejecutar({
      guideId: 4,
      scheduleId: 99,
      maxCapacity: 10,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "horario_no_encontrado",
      mensaje: MENSAJE_HORARIO_NO_EXISTE,
    })
    expect(repositorioTours.crear).not.toHaveBeenCalled()
  })
})
