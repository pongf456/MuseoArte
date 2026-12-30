import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const consultarExposicionesGestionMock = vi.fn()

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

vi.mock("@/modules/catalogo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/catalogo")>()
  return {
    ...actual,
    consultarExposicionesGestion: () => consultarExposicionesGestionMock(),
  }
})

vi.mock("./actions", () => ({
  registrarExposicionAction: vi.fn(),
  actualizarExposicionAction: vi.fn(),
  eliminarExposicionAction: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import ExposicionesPage from "./page"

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

const exposiciones = [
  {
    id: 1,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 2,
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
]

async function renderizarPagina() {
  let error: unknown
  const stream = await renderToReadableStream(<ExposicionesPage />, {
    onError(capturado) {
      error = capturado
    },
  })
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de exposiciones", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    consultarExposicionesGestionMock.mockReset()
    consultarExposicionesGestionMock.mockResolvedValue(exposiciones)
  })

  it("muestra la gestión de exposiciones al curador autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(html).toContain("Exposiciones")
    expect(html).toContain("Nueva exposición")
    expect(html).toContain("Luz y materia")
    expect(html).toContain("Temporal")
    expect(html).toContain("15 de marzo de 2026")
    expect(html).toContain("25.000")
    expect(html).toContain("Colección permanente")
    expect(html).toContain("Permanente")
    expect(html).toContain("Sin fechas")
    expect(html).toContain("Gratuita")
    expect(html).toContain("/admin/exposiciones/1")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
  })

  it("muestra estado vacío cuando no hay exposiciones", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarExposicionesGestionMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("Aún no hay exposiciones registradas")
  })

  it("muestra error de carga si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarExposicionesGestionMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar las exposiciones")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })

  it("deniega el acceso a un rol distinto de Curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(consultarExposicionesGestionMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })
})
