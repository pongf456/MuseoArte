import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const consultarUbicacionesMock = vi.fn()

vi.mock("next/cache", () => ({
  io: async () => {},
}))

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("@/modules/identidad", () => {
  class ErrorAutorizacion extends Error {
    readonly motivo: string
    constructor(motivo: string, mensaje: string) {
      super(mensaje)
      this.name = "ErrorAutorizacion"
      this.motivo = motivo
    }
  }
  return {
    ErrorAutorizacion,
    obtenerSesionActual: () => obtenerSesionActualMock(),
    requerirRol: vi.fn(),
  }
})

vi.mock("@/modules/inventario", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/inventario")>()
  return {
    ...actual,
    consultarUbicaciones: () => consultarUbicacionesMock(),
  }
})

vi.mock("./actions", () => ({
  registrarUbicacionAction: vi.fn(),
  actualizarUbicacionAction: vi.fn(),
  eliminarUbicacionAction: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import UbicacionesPage from "./page"

const sesionCurador: UsuarioSesion = {
  id: 2,
  email: "curador@museoarte.local",
  fullName: "Curador",
  roles: ["curator"],
}

const sesionEncargado: UsuarioSesion = {
  id: 3,
  email: "inventario@museoarte.local",
  fullName: "Encargado de inventario",
  roles: ["inventory_manager"],
}

const sesionOperador: UsuarioSesion = {
  id: 1,
  email: "operador@museoarte.local",
  fullName: "Operador",
  roles: ["operator"],
}

async function renderizarPagina() {
  let error: unknown
  const stream = await renderToReadableStream(<UbicacionesPage />, {
    onError(capturado) {
      error = capturado
    },
  })
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de ubicaciones", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    consultarUbicacionesMock.mockReset()
    consultarUbicacionesMock.mockResolvedValue([
      { id: 2, name: "Sala central", type: "room" },
      { id: 1, name: "Bóveda norte", type: "vault" },
    ])
  })

  it("muestra la gestión de ubicaciones al curador autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(html).toContain("Ubicaciones")
    expect(html).toContain("Nueva ubicación")
    expect(html).toContain("Sala central")
    expect(html).toContain("Bóveda norte")
    expect(html).not.toContain("Modo solo lectura.")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
  })

  it("permite al encargado de inventario consultar en modo solo lectura", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)

    const { html } = await renderizarPagina()

    expect(html).toContain("Sala central")
    expect(html).toContain("Bóveda norte")
    expect(html).toContain("Modo solo lectura.")
    expect(html).not.toContain("Nueva ubicación")
    expect(html).not.toContain("Editar Sala central")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
  })

  it("muestra estado vacío cuando no hay ubicaciones", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarUbicacionesMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("Aún no hay ubicaciones registradas")
  })

  it("muestra error de carga si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarUbicacionesMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar las ubicaciones")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })

  it("deniega el acceso a un rol sin Curador ni Encargado de inventario", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(html).not.toContain("Sala central")
    expect(consultarUbicacionesMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })
})
