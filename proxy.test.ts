// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { firmarTokenSesion, NOMBRE_COOKIE_SESION } from "@/modules/identidad/adapters/token-sesion"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"
import { proxy } from "./proxy"

const secretoOriginal = process.env.SESSION_SECRET

function peticion(ruta: string, token?: string) {
  const headers = new Headers()
  if (token) headers.set("cookie", `${NOMBRE_COOKIE_SESION}=${token}`)
  return new NextRequest(new URL(ruta, "http://localhost"), { headers })
}

async function tokenDe(roles: UsuarioSesion["roles"]) {
  return firmarTokenSesion({
    id: 1,
    email: "usuario@museoarte.local",
    fullName: "Usuario",
    roles,
  })
}

describe("proxy de sesión y roles", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET =
      "Xk9vQ2mR7pL4tW8zB3nH6cJ1fD5sA0eG7uY2iO9rM4xP"
  })

  afterEach(() => {
    vi.useRealTimers()
    if (secretoOriginal === undefined) delete process.env.SESSION_SECRET
    else process.env.SESSION_SECRET = secretoOriginal
  })

  it("sin sesión redirige al login", async () => {
    const res = await proxy(peticion("/admin/taquilla"))
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("http://localhost/admin/login")
  })

  it("con token inválido redirige al login", async () => {
    const res = await proxy(peticion("/admin/taquilla", "token-invalido"))
    expect(res.headers.get("location")).toBe("http://localhost/admin/login")
  })

  it("con sesión expirada redirige al login", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"))
    const token = await tokenDe(["operator"])
    vi.setSystemTime(new Date("2026-01-01T09:00:00Z"))

    const res = await proxy(peticion("/admin/taquilla", token))
    expect(res.headers.get("location")).toBe("http://localhost/admin/login")
  })

  it("con sesión y rol permitido deja pasar", async () => {
    const token = await tokenDe(["operator"])
    const res = await proxy(peticion("/admin/taquilla", token))
    expect(res.status).toBe(200)
    expect(res.headers.get("x-middleware-next")).toBe("1")
  })

  it("con sesión y rol no permitido redirige a acceso denegado", async () => {
    const token = await tokenDe(["operator"])
    const res = await proxy(peticion("/admin/convenios", token))
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe(
      "http://localhost/admin/acceso-denegado?ruta=%2Fadmin%2Fconvenios",
    )
  })

  it("restringe la validación de boletos al rol Operador", async () => {
    const operador = await tokenDe(["operator"])
    expect((await proxy(peticion("/admin/validar", operador))).status).toBe(200)

    const curador = await tokenDe(["curator"])
    const denegado = await proxy(peticion("/admin/validar", curador))
    expect(denegado.status).toBe(307)
    expect(denegado.headers.get("location")).toBe(
      "http://localhost/admin/acceso-denegado?ruta=%2Fadmin%2Fvalidar",
    )
  })

  it("restringe la consulta de obras a Curador y Encargado de inventario", async () => {
    const curador = await tokenDe(["curator"])
    expect((await proxy(peticion("/admin/obras", curador))).status).toBe(200)
    expect(
      (await proxy(peticion("/admin/obras/5", curador))).status,
    ).toBe(200)

    const encargado = await tokenDe(["inventory_manager"])
    expect((await proxy(peticion("/admin/obras", encargado))).status).toBe(200)

    const operador = await tokenDe(["operator"])
    const guia = await tokenDe(["guide"])
    for (const token of [operador, guia]) {
      const denegado = await proxy(peticion("/admin/obras", token))
      expect(denegado.status).toBe(307)
      expect(denegado.headers.get("location")).toBe(
        "http://localhost/admin/acceso-denegado?ruta=%2Fadmin%2Fobras",
      )
    }
  })

  it("permite el panel con cualquier rol y varios roles", async () => {
    const token = await tokenDe(["operator", "curator"])
    const panel = await proxy(peticion("/admin", token))
    expect(panel.status).toBe(200)

    const convenios = await proxy(peticion("/admin/convenios", token))
    expect(convenios.status).toBe(200)
  })

  it("con sesión válida en el login redirige al panel", async () => {
    const token = await tokenDe(["guide"])
    const res = await proxy(peticion("/admin/login", token))
    expect(res.headers.get("location")).toBe("http://localhost/admin")
  })

  it("sin sesión permite ver el login", async () => {
    const res = await proxy(peticion("/admin/login"))
    expect(res.status).toBe(200)
  })
})
