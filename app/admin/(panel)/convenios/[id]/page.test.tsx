import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const obtenerDetalleConvenioMock = vi.fn()
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND")
})

vi.mock("next/cache", () => ({
  io: async () => {},
  revalidatePath: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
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
    obtenerDetalleConvenio: (...args: unknown[]) =>
      obtenerDetalleConvenioMock(...args),
  }
})

import DetalleConvenioPage from "./page"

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

const sesionEncargado: UsuarioSesion = {
  id: 3,
  email: "inventario@museoarte.local",
  fullName: "Encargado de inventario",
  roles: ["inventory_manager"],
}

const detalle = {
  id: 7,
  status: "requested",
  startDate: "2026-03-01",
  endDate: "2026-06-30",
  signedAt: null,
  externalMuseum: { id: 5, name: "Museo Nacional" },
  exhibition: { id: 3, title: "Luz y materia", type: "temporary" },
  items: [
    {
      artworkId: 12,
      artworkName: "Amanecer sobre la ciénaga",
      artworkAuthor: "Camila Rendón",
      status: "requested",
      receivedAt: null,
      returnedAt: null,
    },
  ],
}

async function renderizarPagina(id = "7") {
  let error: unknown
  const stream = await renderToReadableStream(
    <DetalleConvenioPage params={Promise.resolve({ id })} />,
    {
      onError(capturado) {
        error = capturado
      },
    },
  )
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de detalle de convenio", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    obtenerDetalleConvenioMock.mockReset()
    notFoundMock.mockClear()
    obtenerDetalleConvenioMock.mockResolvedValue(detalle)
  })

  it("muestra el convenio y sus ítems al curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(obtenerDetalleConvenioMock).toHaveBeenCalledWith(7)
    expect(html).toContain("Convenio de préstamo #7")
    expect(html).toContain("Museo Nacional")
    expect(html).toContain("Luz y materia")
    expect(html).toContain("1 de marzo de 2026")
    expect(html).toContain("Solicitado")
    expect(html).toContain("Amanecer sobre la ciénaga")
    expect(html).toContain("Camila Rendón")
    expect(html).toContain("Registrar respuesta")
    expect(html).toContain("/admin/convenios")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
  })

  it("muestra las acciones de recepción y verificación en un convenio formalizado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleConvenioMock.mockResolvedValue({
      ...detalle,
      status: "formalized",
      signedAt: "2026-02-20",
      items: [
        { ...detalle.items[0]!, artworkId: 12, artworkName: "Obra solicitada", status: "requested" },
        {
          ...detalle.items[0]!,
          artworkId: 13,
          artworkName: "Obra recibida",
          status: "received",
          receivedAt: "2026-03-02T10:00:00.000Z",
        },
        {
          ...detalle.items[0]!,
          artworkId: 14,
          artworkName: "Obra verificada",
          status: "verified",
          receivedAt: "2026-03-02T10:00:00.000Z",
        },
      ],
    })

    const { html } = await renderizarPagina()

    expect(html).toContain("Registrar recepción de Obra solicitada")
    expect(html).toContain("Verificar de Obra recibida")
    expect(html).toContain("Registrar devolución de Obra recibida")
    expect(html).toContain("Registrar devolución de Obra verificada")
    expect(html).toContain("Registrar recepción")
    expect(html).toContain("Verificar")
    expect(html).toContain("Registrar devolución")
    expect(html).toContain("Cerrar convenio")
  })

  it("no ofrece acciones de devolución en un convenio cerrado", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleConvenioMock.mockResolvedValue({
      ...detalle,
      status: "closed",
      signedAt: "2026-02-20",
      items: [
        {
          ...detalle.items[0]!,
          status: "returned",
          receivedAt: "2026-03-02T10:00:00.000Z",
          returnedAt: "2026-06-29T15:30:00.000Z",
        },
      ],
    })

    const { html } = await renderizarPagina()

    expect(html).toContain("Cerrado")
    expect(html).toContain("Devuelto")
    expect(html).not.toContain("Registrar devolución")
    expect(html).not.toContain("Cerrar convenio")
    expect(html).not.toContain("Registrar recepción")
    expect(html).not.toContain("Verificar")
  })

  it("deniega el acceso a roles distintos de Curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)
    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(obtenerDetalleConvenioMock).not.toHaveBeenCalled()

    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)
    const segundo = await renderizarPagina()
    expect(segundo.html).toContain("No tienes permiso para ver esta sección")
    expect(obtenerDetalleConvenioMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })

  it("muestra no encontrado cuando el convenio no existe", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleConvenioMock.mockResolvedValue(null)

    const { error } = await renderizarPagina("999")

    expect(notFoundMock).toHaveBeenCalled()
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("NEXT_NOT_FOUND")
  })

  it("muestra no encontrado con un id inválido sin consultar el caso de uso", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { error } = await renderizarPagina("abc")

    expect(notFoundMock).toHaveBeenCalled()
    expect((error as Error).message).toBe("NEXT_NOT_FOUND")
    expect(obtenerDetalleConvenioMock).not.toHaveBeenCalled()
  })

  it("muestra error de carga si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleConvenioMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar el convenio")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })
})
