import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const consultarMuseosExternosMock = vi.fn()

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

vi.mock("@/modules/convenios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/convenios")>()
  return {
    ...actual,
    consultarMuseosExternos: () => consultarMuseosExternosMock(),
  }
})

vi.mock("./actions", () => ({
  registrarMuseoExternoAction: vi.fn(),
  actualizarMuseoExternoAction: vi.fn(),
  eliminarMuseoExternoAction: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import MuseosExternosPage from "./page"

const sesionCurador: UsuarioSesion = {
  id: 2,
  email: "curador@museoarte.local",
  fullName: "Curador",
  roles: ["curator"],
}

const sesionOperador: UsuarioSesion = {
  id: 1,
  email: "operador@museoarte.local",
  fullName: "Operador",
  roles: ["operator"],
}

async function renderizarPagina() {
  let error: unknown
  const stream = await renderToReadableStream(<MuseosExternosPage />, {
    onError(capturado) {
      error = capturado
    },
  })
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de museos externos", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    consultarMuseosExternosMock.mockReset()
    consultarMuseosExternosMock.mockResolvedValue([
      { id: 2, name: "Museo Nacional" },
      { id: 1, name: "Museo de Arte Moderno" },
    ])
  })

  it("muestra la gestión de museos externos al curador autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(html).toContain("Museos externos")
    expect(html).toContain("Nuevo")
    expect(html).toContain("Museo Nacional")
    expect(html).toContain("Museo de Arte Moderno")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
  })

  it("muestra estado vacío cuando no hay museos externos", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarMuseosExternosMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("Aún no hay museos externos registrados")
  })

  it("muestra error de carga si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarMuseosExternosMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar los museos externos")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })

  it("deniega el acceso a un rol distinto de Curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(consultarMuseosExternosMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })
})
