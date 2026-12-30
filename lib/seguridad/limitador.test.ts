import { describe, expect, it } from "vitest"
import { LimitadorEnMemoria, type ReglaLimite } from "./limitador"

function crearReloj() {
  let actual = 0
  return {
    ahora: () => actual,
    avanzar: (ms: number) => {
      actual += ms
    },
  }
}

const regla: ReglaLimite = {
  limite: 3,
  ventanaMs: 1_000,
  bloqueoMs: 5_000,
}

describe("LimitadorEnMemoria", () => {
  it("bloquea al alcanzar el límite y libera tras el bloqueo", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorEnMemoria({ ahora: reloj.ahora })

    expect(limitador.registrarFallo("login:ip:1.2.3.4", regla)).toEqual({
      permitido: true,
    })
    expect(limitador.registrarFallo("login:ip:1.2.3.4", regla)).toEqual({
      permitido: true,
    })
    expect(limitador.registrarFallo("login:ip:1.2.3.4", regla)).toEqual({
      permitido: false,
      reintentoEnMs: 5_000,
    })
    expect(limitador.comprobar("login:ip:1.2.3.4", regla)).toEqual({
      permitido: false,
      reintentoEnMs: 5_000,
    })

    reloj.avanzar(5_000)
    expect(limitador.comprobar("login:ip:1.2.3.4", regla)).toEqual({
      permitido: true,
    })
  })

  it("descarta intentos fuera de la ventana deslizante", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorEnMemoria({ ahora: reloj.ahora })

    limitador.registrarFallo("clave", regla)
    reloj.avanzar(600)
    limitador.registrarFallo("clave", regla)
    reloj.avanzar(500)
    expect(limitador.comprobar("clave", regla)).toEqual({ permitido: true })
    expect(limitador.registrarFallo("clave", regla)).toEqual({ permitido: true })
  })

  it("aísla las claves por IP, correo y acción", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorEnMemoria({ ahora: reloj.ahora })

    for (let i = 0; i < regla.limite; i++) {
      limitador.registrarFallo("login:correo:admin@museoarte.local", regla)
    }

    expect(
      limitador.comprobar("login:correo:admin@museoarte.local", regla).permitido,
    ).toBe(false)
    expect(limitador.comprobar("login:ip:1.2.3.4", regla).permitido).toBe(true)
    expect(
      limitador.comprobar("login:correo:otro@museoarte.local", regla).permitido,
    ).toBe(true)
    expect(limitador.comprobar("otra:accion", regla).permitido).toBe(true)
  })

  it("limpia el registro tras un intento correcto", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorEnMemoria({ ahora: reloj.ahora })

    limitador.registrarFallo("clave", regla)
    limitador.registrarFallo("clave", regla)
    limitador.limpiar("clave")

    expect(limitador.registrarFallo("clave", regla)).toEqual({ permitido: true })
    expect(limitador.comprobar("clave", regla)).toEqual({ permitido: true })
  })

  it("elimina registros caducados sin tocar los activos", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorEnMemoria({ ahora: reloj.ahora })

    limitador.registrarFallo("caducado", regla)
    reloj.avanzar(10_000)
    limitador.registrarFallo("activo", regla)

    expect(limitador.limpiarExpirados()).toBe(1)
    expect(limitador.limpiarExpirados()).toBe(0)
    expect(limitador.comprobar("activo", regla)).toEqual({ permitido: true })
  })

  it("no elimina un registro mientras dura su bloqueo", () => {
    const reloj = crearReloj()
    const limitador = new LimitadorEnMemoria({ ahora: reloj.ahora })

    for (let i = 0; i < regla.limite; i++) {
      limitador.registrarFallo("bloqueado", regla)
    }

    reloj.avanzar(4_999)
    expect(limitador.limpiarExpirados()).toBe(0)
    expect(limitador.comprobar("bloqueado", regla).permitido).toBe(false)

    reloj.avanzar(1)
    expect(limitador.limpiarExpirados()).toBe(1)
  })
})
