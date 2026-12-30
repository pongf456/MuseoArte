import { describe, expect, it } from "vitest"
import {
  MENSAJE_BLOQUE_INVALIDO,
  MENSAJE_BLOQUE_REQUERIDO,
  MENSAJE_BLOQUES_REPETIDOS,
  claveDuplicadoTour,
  construirBloquesTrabajo,
  filtrarBloquesTrabajo,
  normalizarSeleccionBloque,
  validarSeleccionBloques,
} from "./bloque-trabajo"
import type { Horario } from "./horario"
import { MENSAJE_CUPO_INVALIDO } from "./visita-guiada"

const horarios: Horario[] = [
  { id: 3, day: 5, startTime: "10:00:00", endTime: "12:00:00" },
  { id: 1, day: 1, startTime: "14:00:00", endTime: "16:00:00" },
  { id: 2, day: 1, startTime: "09:00:00", endTime: "11:00:00" },
]

describe("dominio bloques de trabajo", () => {
  it("valida un bloque con horario y cupo enteros positivos", () => {
    expect(
      normalizarSeleccionBloque({ scheduleId: 2, maxCapacity: 15 }),
    ).toEqual({ scheduleId: 2, maxCapacity: 15 })
  })

  it("rechaza cupo cero, negativo, decimal o no numérico", () => {
    for (const maxCapacity of [0, -3, 1.5, Number.NaN, "10" as unknown as number]) {
      expect(() =>
        normalizarSeleccionBloque({ scheduleId: 2, maxCapacity }),
      ).toThrow(MENSAJE_CUPO_INVALIDO)
    }
  })

  it("rechaza scheduleId inválido", () => {
    for (const scheduleId of [0, -1, 2.5, Number.NaN]) {
      expect(() =>
        normalizarSeleccionBloque({ scheduleId, maxCapacity: 10 }),
      ).toThrow(MENSAJE_BLOQUE_INVALIDO)
    }
    expect(() => normalizarSeleccionBloque(null)).toThrow(
      MENSAJE_BLOQUE_INVALIDO,
    )
  })

  it("exige al menos un bloque seleccionado", () => {
    expect(() => validarSeleccionBloques([])).toThrow(MENSAJE_BLOQUE_REQUERIDO)
    expect(() => validarSeleccionBloques(null)).toThrow(
      MENSAJE_BLOQUE_REQUERIDO,
    )
  })

  it("rechaza el mismo horario seleccionado dos veces", () => {
    expect(() =>
      validarSeleccionBloques([
        { scheduleId: 2, maxCapacity: 10 },
        { scheduleId: 2, maxCapacity: 20 },
      ]),
    ).toThrow(MENSAJE_BLOQUES_REPETIDOS)
  })

  it("normaliza varios bloques válidos y construye la clave de duplicado", () => {
    expect(
      validarSeleccionBloques([
        { scheduleId: 2, maxCapacity: 10 },
        { scheduleId: 3, maxCapacity: 20 },
      ]),
    ).toEqual([
      { scheduleId: 2, maxCapacity: 10 },
      { scheduleId: 3, maxCapacity: 20 },
    ])
    expect(claveDuplicadoTour(4, 2)).toBe("4|2")
  })

  it("marca bloques seleccionados con su cupo y ordena por día y hora", () => {
    const bloques = construirBloquesTrabajo(horarios, [
      { id: 9, guideId: 4, scheduleId: 3, maxCapacity: 12 },
    ])

    expect(bloques.map((bloque) => bloque.horario.id)).toEqual([2, 1, 3])
    expect(bloques[0]).toEqual({
      horario: horarios[2],
      seleccionado: false,
      maxCapacity: null,
      tourId: null,
    })
    expect(bloques[2]).toEqual({
      horario: horarios[0],
      seleccionado: true,
      maxCapacity: 12,
      tourId: 9,
    })
  })

  it("filtra bloques por día y por seleccionados", () => {
    const bloques = construirBloquesTrabajo(horarios, [
      { id: 9, guideId: 4, scheduleId: 3, maxCapacity: 12 },
    ])

    expect(
      filtrarBloquesTrabajo(bloques, { dia: 1 }).map((b) => b.horario.id),
    ).toEqual([2, 1])
    expect(
      filtrarBloquesTrabajo(bloques, { soloSeleccionados: true }).map(
        (b) => b.horario.id,
      ),
    ).toEqual([3])
    expect(
      filtrarBloquesTrabajo(bloques, {
        dia: 5,
        soloSeleccionados: true,
      }).map((b) => b.horario.id),
    ).toEqual([3])
    expect(
      filtrarBloquesTrabajo(bloques, {
        dia: 1,
        soloSeleccionados: true,
      }),
    ).toEqual([])
    expect(filtrarBloquesTrabajo(bloques, {})).toHaveLength(3)
  })
})
