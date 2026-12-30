import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const requerirRolMock = vi.fn()
const consultarIdiomasGuiaMock = vi.fn()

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
    requerirRol: (...args: unknown[]) => requerirRolMock(...args),
  }
})

vi.mock("@/modules/guias", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/guias")>()
  return {
    ...actual,
    consultarIdiomasGuia: (...args: unknown[]) =>
      consultarIdiomasGuiaMock(...args),
  }
})

vi.mock("./actions", () => ({
  agregarIdiomaAction: vi.fn(),
  eliminarIdiomaAction: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import MisIdiomasPage from "./page"

const sesionGuia: UsuarioSesion = {
  id: 10,
  email: "guia@museoarte.local",
  fullName: "Sofía Vargas",
  roles: ["guide"],
}

const sesionOperador: UsuarioSesion = {
  id: 1,
  email: "operador@museoarte.local",
  fullName: "Operador",
  roles: ["operator"],
}

const datosConIdiomas = {
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  idiomas: [{ id: 2, tag: "es" }],
  disponibles: [
    { id: 1, tag: "en" },
    { id: 3, tag: "fr" },
  ],
}

async function renderizarPagina() {
  let error: unknown
  const stream = await renderToReadableStream(<MisIdiomasPage />, {
    onError(capturado) {
      error = capturado
    },
  })
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de mis idiomas", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    requerirRolMock.mockReset()
    consultarIdiomasGuiaMock.mockReset()
    requerirRolMock.mockResolvedValue(sesionGuia)
    consultarIdiomasGuiaMock.mockResolvedValue(datosConIdiomas)
  })

  it("muestra los idiomas propios y los disponibles para añadir", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)

    const { html } = await renderizarPagina()

    expect(requerirRolMock).toHaveBeenCalledWith("guide")
    expect(consultarIdiomasGuiaMock).toHaveBeenCalledWith(10)
    expect(html).toContain("Mis idiomas")
    expect(html).toContain("Español")
    expect(html).toContain("Inglés")
    expect(html).toContain("Francés")
    expect(html).toContain('aria-label="Quitar Español"')
    expect(html).toContain('aria-label="Agregar Inglés"')
  })

  it("muestra estado vacío cuando el guía aún no tiene idiomas", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)
    consultarIdiomasGuiaMock.mockResolvedValue({
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      idiomas: [],
      disponibles: [{ id: 1, tag: "en" }],
    })

    const { html } = await renderizarPagina()

    expect(html).toContain("Aún no tienes idiomas de trabajo")
    expect(html).toContain("Inglés")
  })

  it("muestra aviso de configuración cuando el usuario no tiene registro de guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)
    consultarIdiomasGuiaMock.mockResolvedValue({
      guia: null,
      idiomas: [],
      disponibles: [],
    })

    const { html } = await renderizarPagina()

    expect(html).toContain("Tu usuario no está registrado como guía")
    expect(html).toContain("/admin/guias")
    expect(html).not.toContain('aria-label="Agregar')
    expect(html).not.toContain('aria-label="Quitar')
  })

  it("deniega el acceso a un rol distinto de Guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(consultarIdiomasGuiaMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })

  it("muestra mensaje comprensible si falla la carga", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)
    consultarIdiomasGuiaMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar tus idiomas")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })
})
