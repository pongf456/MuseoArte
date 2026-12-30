import { describe, expect, it } from "vitest"
import { obtenerIpCliente } from "./ip-cliente"

function encabezados(valores: Record<string, string>): Headers {
  return new Headers(valores)
}

describe("obtenerIpCliente", () => {
  it("prioriza cf-connecting-ip sobre los demás encabezados", () => {
    const headers = encabezados({
      "cf-connecting-ip": "203.0.113.10",
      "x-real-ip": "198.51.100.20",
      "x-forwarded-for": "192.0.2.30, 10.0.0.1",
    })

    expect(obtenerIpCliente(headers)).toBe("203.0.113.10")
  })

  it("usa x-real-ip si falta cf-connecting-ip", () => {
    expect(
      obtenerIpCliente(
        encabezados({
          "x-real-ip": "198.51.100.20",
          "x-forwarded-for": "192.0.2.30",
        }),
      ),
    ).toBe("198.51.100.20")
  })

  it("toma la primera IP válida de x-forwarded-for", () => {
    expect(
      obtenerIpCliente(
        encabezados({
          "x-forwarded-for": "no-es-ip, 192.0.2.30, 10.0.0.1",
        }),
      ),
    ).toBe("192.0.2.30")
  })

  it("ignora encabezados con valores inválidos y usa el siguiente", () => {
    expect(
      obtenerIpCliente(
        encabezados({
          "cf-connecting-ip": "valor-invalido",
          "x-real-ip": "2001:DB8::1",
        }),
      ),
    ).toBe("2001:db8::1")
  })

  it("usa un valor seguro si no hay encabezados de IP", () => {
    expect(obtenerIpCliente(encabezados({}))).toBe("desconocida")
  })
})
