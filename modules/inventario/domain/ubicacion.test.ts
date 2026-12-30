import { describe, expect, it } from "vitest"
import {
  ErrorNombreUbicacionDuplicado,
  MENSAJE_NOMBRE_UBICACION_DUPLICADO,
  compararUbicaciones,
  parsearIdUbicacion,
} from "./ubicacion"

describe("dominio de ubicaciones", () => {
  it("ordena por nombre y desempata por id", () => {
    const ubicaciones = [
      { id: 2, name: "Bóveda norte" },
      { id: 1, name: "Sala central" },
      { id: 2, name: "Sala central" },
    ]

    expect([...ubicaciones].sort(compararUbicaciones)).toEqual([
      { id: 2, name: "Bóveda norte" },
      { id: 1, name: "Sala central" },
      { id: 2, name: "Sala central" },
    ])
  })

  it("solo acepta ids enteros positivos", () => {
    expect(parsearIdUbicacion(3)).toBe(3)
    expect(parsearIdUbicacion(0)).toBeNull()
    expect(parsearIdUbicacion(-1)).toBeNull()
    expect(parsearIdUbicacion("3")).toBeNull()
    expect(parsearIdUbicacion(undefined)).toBeNull()
  })

  it("crea error de nombre duplicado con mensaje por defecto", () => {
    const error = new ErrorNombreUbicacionDuplicado()
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe("ErrorNombreUbicacionDuplicado")
    expect(error.message).toBe(MENSAJE_NOMBRE_UBICACION_DUPLICADO)
  })
})
