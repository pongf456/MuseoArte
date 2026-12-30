// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  MAX_LONGITUD_PASSWORD,
  mensajeErrorInicioSesion,
} from "@/modules/identidad/application"
import {
  REGLA_LOGIN_POR_CORREO,
  REGLA_LOGIN_POR_IP,
} from "@/lib/seguridad/limitador-login"

const mocks = vi.hoisted(() => ({
  headers: vi.fn<() => Promise<Headers>>(),
  redirect: vi.fn(),
  iniciar: vi.fn(),
  guardar: vi.fn(),
}))

vi.mock("next/headers", () => ({ headers: () => mocks.headers() }))
vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => mocks.redirect(...args),
}))
vi.mock("@/modules/identidad", () => ({
  guardarSesion: (...args: unknown[]) => mocks.guardar(...args),
  iniciarSesionConCredenciales: (...args: unknown[]) =>
    mocks.iniciar(...args),
}))

import { iniciarSesionAction } from "./actions"

let secuenciaIp = 0

function ipNueva(): string {
  secuenciaIp += 1
  return `198.51.100.${secuenciaIp}`
}

function usarIp(ip: string): void {
  mocks.headers.mockResolvedValue(new Headers({ "cf-connecting-ip": ip }))
}

describe("acción de inicio de sesión", () => {
  beforeEach(() => {
    mocks.headers.mockReset()
    mocks.redirect.mockReset()
    mocks.iniciar.mockReset()
    mocks.guardar.mockReset()
    mocks.guardar.mockResolvedValue(undefined)
    usarIp(ipNueva())
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("guarda la sesión y redirige al panel con credenciales válidas", async () => {
    const credenciales = {
      email: "admin@museoarte.local",
      password: "clave-correcta",
    }
    mocks.iniciar.mockResolvedValue({
      ok: true,
      token: "token-firmado",
      usuario: {
        id: 1,
        email: "admin@museoarte.local",
        fullName: "Administrador",
        roles: ["operator"],
      },
    })

    await iniciarSesionAction(credenciales)

    expect(mocks.iniciar).toHaveBeenCalledWith(credenciales)
    expect(mocks.guardar).toHaveBeenCalledWith("token-firmado")
    expect(mocks.redirect).toHaveBeenCalledWith("/admin")
  })

  it("bloquea temporalmente tras el límite de fallos por correo", async () => {
    mocks.iniciar.mockResolvedValue({
      ok: false,
      motivo: "credenciales_invalidas",
    })
    const credenciales = {
      email: "bloqueo-correo@museoarte.local",
      password: "incorrecta",
    }

    for (let i = 0; i < REGLA_LOGIN_POR_CORREO.limite; i++) {
      const resultado = await iniciarSesionAction(credenciales)
      expect(resultado.error).toBe(
        mensajeErrorInicioSesion("credenciales_invalidas"),
      )
    }

    const bloqueado = await iniciarSesionAction(credenciales)
    expect(bloqueado.error).toBe(
      mensajeErrorInicioSesion("demasiados_intentos"),
    )
    expect(mocks.iniciar).toHaveBeenCalledTimes(
      REGLA_LOGIN_POR_CORREO.limite,
    )
    expect(mocks.guardar).not.toHaveBeenCalled()
  })

  it("bloquea temporalmente por IP aunque cambie el correo", async () => {
    const ip = ipNueva()
    usarIp(ip)
    mocks.iniciar.mockResolvedValue({
      ok: false,
      motivo: "credenciales_invalidas",
    })

    for (let i = 0; i < REGLA_LOGIN_POR_IP.limite; i++) {
      await iniciarSesionAction({
        email: `persona${i}@museoarte.local`,
        password: "incorrecta",
      })
    }

    const bloqueado = await iniciarSesionAction({
      email: "otra-persona@museoarte.local",
      password: "incorrecta",
    })
    expect(bloqueado.error).toBe(
      mensajeErrorInicioSesion("demasiados_intentos"),
    )
    expect(mocks.iniciar).toHaveBeenCalledTimes(REGLA_LOGIN_POR_IP.limite)
  })

  it("rechaza contraseñas por encima del máximo sin verificar", async () => {
    const resultado = await iniciarSesionAction({
      email: "admin@museoarte.local",
      password: "a".repeat(MAX_LONGITUD_PASSWORD + 1),
    })

    expect(resultado.error).toBe(
      "Revisa el correo y la contraseña ingresados.",
    )
    expect(mocks.iniciar).not.toHaveBeenCalled()
    expect(mocks.guardar).not.toHaveBeenCalled()
  })
})
