import { describe, expect, it } from "vitest"
import {
  LimitadorPublico,
  REGLA_PUBLICA_CANCELACION_POR_BOLETO,
  REGLA_PUBLICA_COMPRA_POR_IP,
  REGLA_PUBLICA_CONSULTA_POR_BOLETO,
  REGLA_PUBLICA_CONSULTA_POR_IP,
} from "./limitador-publico"

function crearReloj() {
  let actual = 0
  return {
    ahora: () => actual,
    avanzar: (ms: number) => {
      actual += ms
    },
  }
}

describe("LimitadorPublico", () => {
  it("permite hasta el límite, bloquea y libera tras el bloqueo", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorPublico({ ahora: reloj.ahora })

    for (let i = 0; i < REGLA_PUBLICA_COMPRA_POR_IP.limite; i++) {
      expect(limitador.consumir("compra", "203.0.113.1")).toEqual({
        permitido: true,
      })
    }

    expect(limitador.consumir("compra", "203.0.113.1")).toEqual({
      permitido: false,
      reintentoEnMs: REGLA_PUBLICA_COMPRA_POR_IP.bloqueoMs,
    })

    reloj.avanzar(REGLA_PUBLICA_COMPRA_POR_IP.bloqueoMs)
    expect(limitador.consumir("compra", "203.0.113.1")).toEqual({
      permitido: true,
    })
  })

  it("descarta intentos fuera de la ventana deslizante", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorPublico({ ahora: reloj.ahora })
    const regla = REGLA_PUBLICA_COMPRA_POR_IP

    for (let i = 0; i < regla.limite - 1; i++) {
      expect(limitador.consumir("compra", "203.0.113.2").permitido).toBe(true)
    }
    reloj.avanzar(regla.ventanaMs + 1)
    for (let i = 0; i < regla.limite; i++) {
      expect(limitador.consumir("compra", "203.0.113.2").permitido).toBe(true)
    }
  })

  it("aísla claves por acción, IP y boleto", () => {
    const limitador = new LimitadorPublico()

    for (let i = 0; i < REGLA_PUBLICA_COMPRA_POR_IP.limite; i++) {
      limitador.consumir("compra", "203.0.113.3")
    }
    expect(limitador.consumir("compra", "203.0.113.3").permitido).toBe(false)
    expect(limitador.consumir("compra", "203.0.113.4").permitido).toBe(true)
    expect(limitador.consumir("reserva", "203.0.113.3").permitido).toBe(true)

    for (let i = 0; i < REGLA_PUBLICA_CONSULTA_POR_BOLETO.limite; i++) {
      limitador.consumir("consulta", `198.51.100.${i + 1}`, 77)
    }
    expect(
      limitador.consumir("consulta", "198.51.100.99", 77).permitido,
    ).toBe(false)
    expect(
      limitador.consumir("consulta", "198.51.100.99", 78).permitido,
    ).toBe(true)
    expect(
      limitador.consumir("cancelacion", "198.51.100.99", 77).permitido,
    ).toBe(true)
  })

  it("bloquea cancelación por boleto independientemente de la IP", () => {
    const limitador = new LimitadorPublico()

    for (let i = 0; i < REGLA_PUBLICA_CANCELACION_POR_BOLETO.limite; i++) {
      expect(
        limitador.consumir("cancelacion", `198.51.100.${i + 1}`, 88).permitido,
      ).toBe(true)
    }
    expect(
      limitador.consumir("cancelacion", "198.51.100.200", 88).permitido,
    ).toBe(false)
  })

  it("en modo serial limita solo por IP y reiniciar limpia los registros", () => {
    const limitador = new LimitadorPublico()

    for (let i = 0; i < REGLA_PUBLICA_CONSULTA_POR_IP.limite; i++) {
      expect(
        limitador.consumir("consulta", "203.0.113.5", null).permitido,
      ).toBe(true)
    }
    expect(
      limitador.consumir("consulta", "203.0.113.5", null).permitido,
    ).toBe(false)
    expect(
      limitador.consumir("consulta", "203.0.113.6", null).permitido,
    ).toBe(true)

    limitador.reiniciar()
    expect(
      limitador.consumir("consulta", "203.0.113.5", null).permitido,
    ).toBe(true)
  })
})
