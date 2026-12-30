import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const obtenerDetalleObraMock = vi.fn()
const consultarUbicacionesMock = vi.fn()
const consultarMuseosExternosMock = vi.fn()
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND")
})

vi.mock("next/cache", () => ({
  io: async () => {},
}))

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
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
    obtenerDetalleObra: (...args: unknown[]) =>
      obtenerDetalleObraMock(...args),
    consultarUbicaciones: (...args: unknown[]) =>
      consultarUbicacionesMock(...args),
  }
})

vi.mock("@/modules/convenios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/convenios")>()
  return {
    ...actual,
    consultarMuseosExternos: (...args: unknown[]) =>
      consultarMuseosExternosMock(...args),
  }
})

vi.mock("../actions", () => ({
  actualizarObraAction: vi.fn(),
  eliminarObraAction: vi.fn(),
}))

import DetalleObraPage from "./page"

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

const detalle = {
  id: 1,
  name: "Amanecer sobre la ciénaga",
  author: "Camila Rendón",
  type: "painting",
  artisticMovement: "Impresionismo",
  creationYear: 1897,
  conservationStatus: "Excelente",
  displayDate: "2026-02-01",
  insuredValue: 900000,
  isOwned: false,
  location: { id: 1, name: "Sala Principal" },
  ownerMuseum: { id: 5, name: "Museo Nacional de Bellas Artes" },
  exposiciones: [
    {
      id: 3,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
    },
  ],
  prestamos: [
    {
      agreementId: 7,
      agreementStatus: "formalized",
      startDate: "2026-01-01",
      endDate: "2026-05-01",
      signedAt: "2025-12-20",
      itemStatus: "verified",
      receivedAt: "2026-01-02T10:00:00.000Z",
      returnedAt: null,
      externalMuseum: { id: 5, name: "Museo Nacional de Bellas Artes" },
      exhibition: { id: 3, title: "Luz y materia" },
    },
  ],
}

async function renderizarPagina(id = "1") {
  let error: unknown
  const stream = await renderToReadableStream(
    <DetalleObraPage params={Promise.resolve({ id })} />,
    {
      onError(capturado) {
        error = capturado
      },
    },
  )
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de detalle de obra", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    obtenerDetalleObraMock.mockReset()
    notFoundMock.mockClear()
    consultarUbicacionesMock.mockReset()
    consultarMuseosExternosMock.mockReset()
    obtenerDetalleObraMock.mockResolvedValue(detalle)
    consultarUbicacionesMock.mockResolvedValue([
      { id: 1, name: "Sala Principal", type: "room" },
    ])
    consultarMuseosExternosMock.mockResolvedValue([
      { id: 5, name: "Museo Nacional de Bellas Artes" },
    ])
  })

  it("muestra el detalle completo al curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(obtenerDetalleObraMock).toHaveBeenCalledWith(1)
    expect(html).toContain("Amanecer sobre la ciénaga")
    expect(html).toContain("Sala Principal")
    expect(html).toContain("Museo Nacional de Bellas Artes")
    expect(html).toContain("Luz y materia")
    expect(html).toContain("Convenio #7")
    expect(html).toContain("Formalizado")
    expect(html).toContain("Ítem: Verificado")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
    expect(html).not.toContain("Editar obra")
    expect(html).not.toContain("Eliminar obra")
    expect(consultarUbicacionesMock).not.toHaveBeenCalled()
    expect(consultarMuseosExternosMock).not.toHaveBeenCalled()
  })

  it("permite al encargado consultar y editar el detalle con listas de apoyo", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)

    const { html } = await renderizarPagina()

    expect(html).toContain("Amanecer sobre la ciénaga")
    expect(html).toContain("Editar obra")
    expect(html).toContain("Eliminar obra")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
    expect(consultarUbicacionesMock).toHaveBeenCalled()
    expect(consultarMuseosExternosMock).toHaveBeenCalled()
  })

  it("deniega el acceso al operador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(obtenerDetalleObraMock).not.toHaveBeenCalled()
  })

  it("deniega el acceso al guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(obtenerDetalleObraMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })

  it("llama a notFound cuando la obra no existe", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleObraMock.mockResolvedValue(null)

    const { error } = await renderizarPagina("999")

    expect(obtenerDetalleObraMock).toHaveBeenCalledWith(999)
    expect(notFoundMock).toHaveBeenCalledTimes(1)
    expect((error as Error).message).toBe("NEXT_NOT_FOUND")
  })

  it("llama a notFound con id inválido sin consultar el repositorio", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { error } = await renderizarPagina("abc")

    expect(obtenerDetalleObraMock).not.toHaveBeenCalled()
    expect(notFoundMock).toHaveBeenCalledTimes(1)
    expect((error as Error).message).toBe("NEXT_NOT_FOUND")
  })

  it("muestra error comprensible si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleObraMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar la obra")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })
})
