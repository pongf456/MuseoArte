import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const consultarObrasMock = vi.fn()
const consultarUbicacionesMock = vi.fn()
const consultarMuseosExternosMock = vi.fn()
const consultarItemsPendientesTransitoMock = vi.fn()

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
    consultarObras: () => consultarObrasMock(),
    consultarUbicaciones: () => consultarUbicacionesMock(),
  }
})

vi.mock("@/modules/convenios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/convenios")>()
  return {
    ...actual,
    consultarMuseosExternos: () => consultarMuseosExternosMock(),
    consultarItemsPendientesTransito: () =>
      consultarItemsPendientesTransitoMock(),
  }
})

vi.mock("./actions", () => ({
  registrarObraAction: vi.fn(),
  registrarTransitoItemAction: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import ObrasPage from "./page"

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

const obras = [
  {
    id: 1,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    type: "painting",
    artisticMovement: "Impresionismo",
    creationYear: 1897,
    conservationStatus: "Excelente",
    displayDate: "2026-02-01",
    insuredValue: 900000,
    isOwned: true,
    location: { id: 1, name: "Sala Principal" },
  },
  {
    id: 2,
    name: "Callejón sin sombra",
    author: "Lucía Ferrer",
    type: "photography",
    artisticMovement: "Realismo",
    creationYear: 1968,
    conservationStatus: "Bueno",
    displayDate: null,
    insuredValue: 250000,
    isOwned: false,
    location: { id: 2, name: "Bóveda Norte" },
  },
]

const itemPendiente = {
  loanAgreementId: 7,
  artworkId: 12,
  artworkName: "Obra en préstamo",
  artworkAuthor: "Autora externa",
  externalMuseumName: "Museo Nacional de Bellas Artes",
  exhibitionTitle: "Luz y materia",
  startDate: "2026-01-01",
  endDate: "2026-05-01",
}

async function renderizarPagina() {
  let error: unknown
  const stream = await renderToReadableStream(<ObrasPage />, {
    onError(capturado) {
      error = capturado
    },
  })
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de obras", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    consultarObrasMock.mockReset()
    consultarUbicacionesMock.mockReset()
    consultarMuseosExternosMock.mockReset()
    consultarItemsPendientesTransitoMock.mockReset()
    consultarObrasMock.mockResolvedValue(obras)
    consultarUbicacionesMock.mockResolvedValue([
      { id: 1, name: "Sala Principal", type: "room" },
      { id: 2, name: "Bóveda Norte", type: "vault" },
    ])
    consultarMuseosExternosMock.mockResolvedValue([
      { id: 5, name: "Museo Nacional de Bellas Artes" },
    ])
    consultarItemsPendientesTransitoMock.mockResolvedValue([itemPendiente])
  })

  it("muestra las obras en solo lectura al curador autenticado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(html).toContain("Obras")
    expect(html).toContain("Amanecer sobre la ciénaga")
    expect(html).toContain("Camila Rendón")
    expect(html).toContain("Sala Principal")
    expect(html).toContain("Propia")
    expect(html).toContain("Callejón sin sombra")
    expect(html).toContain("Prestada")
    expect(html).toContain("Buscar por nombre o autor")
    expect(html).not.toContain("Nueva obra")
    expect(html).not.toContain("Tránsito de obras prestadas")
    expect(html).not.toContain("Registrar primera obra")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
    expect(consultarUbicacionesMock).not.toHaveBeenCalled()
    expect(consultarMuseosExternosMock).not.toHaveBeenCalled()
    expect(consultarItemsPendientesTransitoMock).not.toHaveBeenCalled()
  })

  it("muestra registro de obra y tránsito al encargado de inventario", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)

    const { html } = await renderizarPagina()

    expect(html).toContain("Amanecer sobre la ciénaga")
    expect(html).toContain("Callejón sin sombra")
    expect(html).toContain("Nueva obra")
    expect(html).toContain("Tránsito de obras prestadas")
    expect(html).toContain("Obra en préstamo")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
    expect(consultarUbicacionesMock).toHaveBeenCalled()
    expect(consultarMuseosExternosMock).toHaveBeenCalled()
    expect(consultarItemsPendientesTransitoMock).toHaveBeenCalled()
  })

  it("muestra estado vacío con registro para el encargado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)
    consultarObrasMock.mockResolvedValue([])
    consultarItemsPendientesTransitoMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("Aún no hay obras registradas")
    expect(html).toContain("Registrar primera obra")
    expect(html).toContain("No hay obras pendientes de tránsito")
  })

  it("indica prerrequisitos cuando faltan ubicaciones o museos externos", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)
    consultarObrasMock.mockResolvedValue([])
    consultarUbicacionesMock.mockResolvedValue([])
    consultarMuseosExternosMock.mockResolvedValue([])

    const { html } = await renderizarPagina()

    expect(html).toContain("No hay ubicaciones registradas")
    expect(html).toContain("museos externos")
  })

  it("muestra error de carga si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    consultarObrasMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar las obras")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })

  it("deniega el acceso al operador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(html).not.toContain("Amanecer sobre la ciénaga")
    expect(consultarObrasMock).not.toHaveBeenCalled()
  })

  it("deniega el acceso al guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(html).not.toContain("Amanecer sobre la ciénaga")
    expect(consultarObrasMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })
})
