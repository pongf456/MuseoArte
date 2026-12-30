import { describe, expect, it } from "vitest"
import {
  claveDuplicadoVisitaGuiada,
  compararVisitasGuiadas,
  esVisitaGuiadaValida,
  MENSAJE_CUPO_INVALIDO,
  MENSAJE_GUIA_REQUERIDO,
  MENSAJE_HORARIO_REQUERIDO,
  normalizarDatosVisitaGuiada,
  parsearIdVisitaGuiada,
  type VisitaGuiadaDetalle,
} from "./visita-guiada"

describe("dominio de visitas guiadas", () => {
  it("normaliza una visita válida y exige ids positivos", () => {
    expect(
      normalizarDatosVisitaGuiada({
        guideId: 4,
        scheduleId: 7,
        maxCapacity: 15,
      }),
    ).toEqual({ guideId: 4, scheduleId: 7, maxCapacity: 15 })

    expect(() =>
      normalizarDatosVisitaGuiada({
        guideId: 0,
        scheduleId: 7,
        maxCapacity: 15,
      }),
    ).toThrow(MENSAJE_GUIA_REQUERIDO)
    expect(() =>
      normalizarDatosVisitaGuiada({
        guideId: 4,
        scheduleId: -1,
        maxCapacity: 15,
      }),
    ).toThrow(MENSAJE_HORARIO_REQUERIDO)
  })

  it("rechaza cupo cero, negativo o no entero", () => {
    for (const maxCapacity of [0, -3, 1.5, Number.NaN]) {
      expect(() =>
        normalizarDatosVisitaGuiada({
          guideId: 4,
          scheduleId: 7,
          maxCapacity,
        }),
      ).toThrow(MENSAJE_CUPO_INVALIDO)
    }
  })

  it("construye la clave de duplicado por guía y horario", () => {
    expect(
      claveDuplicadoVisitaGuiada({ guideId: 4, scheduleId: 7 }),
    ).toBe("4|7")
    expect(
      claveDuplicadoVisitaGuiada({ guideId: 4, scheduleId: 7 }),
    ).not.toBe(claveDuplicadoVisitaGuiada({ guideId: 5, scheduleId: 7 }))
  })

  it("valida día y rango horario además del cupo", () => {
    expect(
      esVisitaGuiadaValida({
        maxCapacity: 10,
        horario: {
          id: 7,
          day: 2,
          startTime: "09:00:00",
          endTime: "11:00:00",
        },
      }),
    ).toBe(true)
    expect(
      esVisitaGuiadaValida({
        maxCapacity: 0,
        horario: {
          id: 7,
          day: 2,
          startTime: "09:00:00",
          endTime: "11:00:00",
        },
      }),
    ).toBe(false)
    expect(
      esVisitaGuiadaValida({
        maxCapacity: 10,
        horario: {
          id: 7,
          day: 2,
          startTime: "11:00:00",
          endTime: "09:00:00",
        },
      }),
    ).toBe(false)
  })

  it("convierte un id de tour válido y rechaza inválidos", () => {
    expect(parsearIdVisitaGuiada("12")).toBe(12)
    expect(parsearIdVisitaGuiada("0")).toBeNull()
    expect(parsearIdVisitaGuiada("01")).toBeNull()
    expect(parsearIdVisitaGuiada("abc")).toBeNull()
    expect(parsearIdVisitaGuiada("1.5")).toBeNull()
    expect(parsearIdVisitaGuiada(12)).toBeNull()
  })

  it("ordena por día, hora de inicio, guía e id", () => {
    const base = {
      guideId: 1,
      scheduleId: 1,
      maxCapacity: 10,
    }
    const visitas: VisitaGuiadaDetalle[] = [
      {
        ...base,
        id: 4,
        guia: { id: 2, names: "Ana", surnames: "Zapata" },
        horario: {
          id: 4,
          day: 3,
          startTime: "09:00:00",
          endTime: "10:00:00",
        },
      },
      {
        ...base,
        id: 2,
        guia: { id: 1, names: "Luis", surnames: "Álvarez" },
        horario: {
          id: 2,
          day: 1,
          startTime: "14:00:00",
          endTime: "15:00:00",
        },
      },
      {
        ...base,
        id: 3,
        guia: { id: 3, names: "Beto", surnames: "Álvarez" },
        horario: {
          id: 3,
          day: 1,
          startTime: "09:00:00",
          endTime: "10:00:00",
        },
      },
      {
        ...base,
        id: 1,
        guia: { id: 1, names: "Luis", surnames: "Álvarez" },
        horario: {
          id: 1,
          day: 1,
          startTime: "09:00:00",
          endTime: "10:00:00",
        },
      },
    ]

    expect([...visitas].sort(compararVisitasGuiadas).map((v) => v.id)).toEqual(
      [3, 1, 2, 4],
    )
  })
})
