import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const consultarObrasEnTransitoMock = vi.fn()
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
    consultarObrasEnTransito: () => consultarObrasEnTransitoMock(),
    consultarUbicaciones: () => consultarUbicacionesMock(),
  }
})

vi.mock("../actions", () => ({
  reubicarObraAction: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import ReubicarObrasPage from "./page"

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

const sesionGuia: UsuarioSesion = {
  id: 4,
  email: "guia@museoarte.local",
  fullName: "Guía",
  roles: ["guide"],
}

const obrasEnTransito = [
  {
    id: 12,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    location: { id: 1, name: "Sala Principal" },
  },
]

async function renderizarPagina() {
  let error: unknown
  const stream = await renderToReadableStream(<ReubicarObrasPage />, {
    onError(capturado) {
      error = capturado
    },
  })
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de reubicación de obras", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    consultarObrasEnTransitoMock.mockReset()
    consultarUbicacionesMock.mockReset()
    consultarObrasEnTransitoMock.mockResolvedValue(obrasEnTransito)
    consultarUbicacionesMock.mockResolvedValue([
      { id: 1, name: "Sala Principal", type: "room" },
      { id: 2, name: "Bóveda Norte", type: "vault" },
    ])
  })

  it("muestra las obras en tránsito y su ubicación actual al encargado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)

    const { html } = await renderizarPagina()

    expect(html).toContain("Reubicar obras")
    expect(html).toContain("Amanecer sobre la ciénaga")
    expect(html).toContain("Sala Principal")
    expect(html).toContain("Reubicar")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
    expect(consultarObrasEnTransitoMock).toHaveBeenCalled()
    expect(consultarUbicacionesMock).toHaveBeenCalled()
  })

  it("muestra estado vacío cuando no hay obras en tránsito", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)
    consultarObrasEnTransitoMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("No hay obras en tránsito")
  })

  it("muestra estado vacío cuando no hay ubicaciones", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)
    consultarUbicacionesMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("No hay ubicaciones disponibles")
  })

  it("muestra error de carga si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)
    consultarObrasEnTransitoMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar las obras en tránsito")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })

  it("deniega el acceso al curador sin consultar datos", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(html).not.toContain("Amanecer sobre la ciénaga")
    expect(consultarObrasEnTransitoMock).not.toHaveBeenCalled()
  })

  it("deniega el acceso al operador y al guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)
    const operador = await renderizarPagina()
    expect(operador.html).toContain("No tienes permiso para ver esta sección")

    obtenerSesionActualMock.mockResolvedValue(sesionGuia)
    const guia = await renderizarPagina()
    expect(guia.html).toContain("No tienes permiso para ver esta sección")

    expect(consultarObrasEnTransitoMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })
})
