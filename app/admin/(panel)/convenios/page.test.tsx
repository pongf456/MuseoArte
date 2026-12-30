import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const consultarConveniosMock = vi.fn()
const consultarMuseosExternosMock = vi.fn()
const consultarExposicionesGestionMock = vi.fn()
const consultarObrasMock = vi.fn()

vi.mock("next/cache", () => ({
  io: async () => {},
}))

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
  useRouter: () => ({ push: vi.fn() }),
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

vi.mock("@/modules/convenios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/convenios")>()
  return {
    ...actual,
    consultarConvenios: (...args: unknown[]) => consultarConveniosMock(...args),
    consultarMuseosExternos: () => consultarMuseosExternosMock(),
  }
})

vi.mock("@/modules/inventario", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/inventario")>()
  return {
    ...actual,
    consultarObras: () => consultarObrasMock(),
  }
})

vi.mock("./actions", () => ({
  solicitarPrestamoAction: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import ConveniosPage from "./page"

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

const convenios = [
  {
    id: 2,
    status: "requested",
    startDate: "2026-05-01",
    endDate: "2026-08-01",
    externalMuseum: { id: 5, name: "Museo Nacional" },
    exhibition: { id: 3, title: "Luz y materia", type: "temporary" },
  },
]

const museos = [{ id: 5, name: "Museo Nacional" }]

const exposiciones = [
  {
    id: 3,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 4,
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
]

const obras = [
  {
    id: 10,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    type: "painting",
    artisticMovement: "Impresionismo",
    creationYear: 1897,
    conservationStatus: "Excelente",
    displayDate: null,
    insuredValue: 900000,
    isOwned: false,
    location: { id: 1, name: "Sala Principal" },
    ownerMuseum: { id: 5, name: "Museo Nacional" },
  },
]

async function renderizarPagina(
  searchParams: Record<string, string | string[] | undefined> = {},
) {
  let error: unknown
  const stream = await renderToReadableStream(
    <ConveniosPage searchParams={Promise.resolve(searchParams)} />,
    {
      onError(capturado) {
        error = capturado
      },
    },
  )
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de convenios", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    consultarConveniosMock.mockReset()
    consultarMuseosExternosMock.mockReset()
    consultarExposicionesGestionMock.mockReset()
    consultarObrasMock.mockReset()
    consultarConveniosMock.mockResolvedValue(convenios)
    consultarMuseosExternosMock.mockResolvedValue(museos)
    consultarExposicionesGestionMock.mockResolvedValue(exposiciones)
    consultarObrasMock.mockResolvedValue(obras)
  })

  it("muestra los convenios al curador autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(html).toContain("Convenios")
    expect(html).toContain("Nueva solicitud")
    expect(html).toContain("Museo Nacional")
    expect(html).toContain("Luz y materia")
    expect(html).toContain("Solicitado")
    expect(html).toContain("1 de mayo de 2026")
    expect(html).toContain("/admin/convenios/2")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
    expect(consultarExposicionesGestionMock).toHaveBeenCalled()
    expect(consultarObrasMock).toHaveBeenCalled()
  })

  it("muestra estado vacío cuando no hay convenios", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarConveniosMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("Aún no hay convenios de préstamo")
    expect(html).toContain("Crear primera solicitud")
  })

  it("muestra el formulario de filtros y envía los query params al caso de uso", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarConveniosMock.mockResolvedValue([convenios[0]])

    const { html } = await renderizarPagina({
      estado: "requested",
      museo: "5",
      exposicion: "3",
      q: "Luz",
    })

    expect(consultarConveniosMock).toHaveBeenCalledWith({
      estado: "requested",
      museo: "5",
      exposicion: "3",
      q: "Luz",
    })
    expect(html).toContain('role="search"')
    expect(html).toContain('action="/admin/convenios"')
    expect(html).toContain('name="q"')
    expect(html).toContain('name="estado"')
    expect(html).toContain('name="museo"')
    expect(html).toContain('name="exposicion"')
    expect(html).toContain("Buscar")
    expect(html).toContain("Todos los estados")
    expect(html).toContain("Solicitado")
    expect(html).toContain("Todos los museos")
    expect(html).toContain("Todas las exposiciones")
    expect(html).toContain("Filtrar")
    expect(html).toContain("Limpiar filtros")
    expect(html).toContain("Luz y materia")
  })

  it("muestra estado vacío específico cuando los filtros no devuelven resultados", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarConveniosMock.mockResolvedValue([])

    const { html } = await renderizarPagina({ q: "inexistente" })

    expect(html).toContain("No encontramos convenios con estos filtros")
    expect(html).not.toContain("Aún no hay convenios de préstamo")
  })

  it("ignora parámetros de filtro inválidos sin romper la página", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarConveniosMock.mockResolvedValue([])

    const { html, error } = await renderizarPagina({
      estado: "invalido",
      museo: "abc",
      exposicion: "-1",
      q: "   ",
    })

    expect(error).toBeUndefined()
    expect(html).toContain("Aún no hay convenios de préstamo")
    expect(html).not.toContain("No encontramos convenios con estos filtros")
  })

  it("muestra error de carga si falla alguna consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarObrasMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar los convenios de préstamo")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })

  it("deniega el acceso a roles distintos de Curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(consultarConveniosMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })
})
