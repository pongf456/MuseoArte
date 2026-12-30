import { describe, expect, it } from "vitest"
import {
  claveDuplicado,
  compararHorarios,
  esDiaValido,
  esHoraValida,
  formatearHora,
  MENSAJE_DIA_INVALIDO,
  MENSAJE_HORA_INVALIDA,
  MENSAJE_RANGO_HORAS,
  normalizarHora,
  normalizarHorario,
  validarHorario,
  type Horario,
} from "./horario"

describe("dominio de horarios", () => {
  it("acepta días ISO 1 a 7 y rechaza 0 u 8", () => {
    expect(esDiaValido(1)).toBe(true)
    expect(esDiaValido(7)).toBe(true)
    expect(esDiaValido(0)).toBe(false)
    expect(esDiaValido(8)).toBe(false)

    expect(() =>
      validarHorario({ day: 0, startTime: "09:00", endTime: "10:00" }),
    ).toThrow(MENSAJE_DIA_INVALIDO)
    expect(() =>
      validarHorario({ day: 8, startTime: "09:00", endTime: "10:00" }),
    ).toThrow(MENSAJE_DIA_INVALIDO)
  })

  it("exige hora de fin estrictamente mayor que la de inicio", () => {
    expect(() =>
      validarHorario({ day: 1, startTime: "11:00", endTime: "11:00" }),
    ).toThrow(MENSAJE_RANGO_HORAS)
    expect(() =>
      validarHorario({ day: 1, startTime: "11:00", endTime: "10:00" }),
    ).toThrow(MENSAJE_RANGO_HORAS)
    expect(() =>
      validarHorario({ day: 1, startTime: "09:00", endTime: "10:00" }),
    ).not.toThrow()
  })

  it("normaliza horas HH:MM y HH:MM:SS y rechaza formatos inválidos", () => {
    expect(normalizarHora("09:00")).toBe("09:00:00")
    expect(normalizarHora(" 09:30 ")).toBe("09:30:00")
    expect(normalizarHora("23:59:59")).toBe("23:59:59")
    expect(normalizarHora("00:00")).toBe("00:00:00")

    expect(esHoraValida("09:00")).toBe(true)
    expect(esHoraValida("24:00")).toBe(false)
    expect(esHoraValida("12:60")).toBe(false)
    expect(esHoraValida("9:00")).toBe(false)
    expect(esHoraValida("")).toBe(false)
    expect(
      () =>
        validarHorario({ day: 1, startTime: "25:00", endTime: "26:00" }),
    ).toThrow(MENSAJE_HORA_INVALIDA)
  })

  it("normaliza el horario completo a horas canónicas y formatea para mostrar", () => {
    expect(
      normalizarHorario({ day: 3, startTime: "10:15", endTime: "12:45" }),
    ).toEqual({ day: 3, startTime: "10:15:00", endTime: "12:45:00" })
    expect(formatearHora("10:15:00")).toBe("10:15")
    expect(formatearHora("10:15")).toBe("10:15")
  })

  it("construye la misma clave de duplicado con horas equivalentes", () => {
    expect(
      claveDuplicado({
        day: 2,
        startTime: "09:00",
        endTime: "11:00",
      }),
    ).toBe(
      claveDuplicado({
        day: 2,
        startTime: "09:00:00",
        endTime: "11:00:00",
      }),
    )
    expect(
      claveDuplicado({ day: 2, startTime: "09:00", endTime: "11:00" }),
    ).not.toBe(
      claveDuplicado({ day: 2, startTime: "09:00", endTime: "12:00" }),
    )
  })

  it("ordena por día, hora de inicio, hora de fin e id", () => {
    const horarios: Horario[] = [
      { id: 4, day: 3, startTime: "09:00:00", endTime: "10:00:00" },
      { id: 2, day: 1, startTime: "14:00:00", endTime: "15:00:00" },
      { id: 1, day: 1, startTime: "09:00:00", endTime: "11:00:00" },
      { id: 3, day: 1, startTime: "09:00:00", endTime: "10:00:00" },
    ]

    expect([...horarios].sort(compararHorarios).map((h) => h.id)).toEqual([
      3, 1, 2, 4,
    ])
  })
})
