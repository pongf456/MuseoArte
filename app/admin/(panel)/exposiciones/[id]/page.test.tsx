import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const obtenerDetalleExposicionGestionMock = vi.fn()
const consultarObrasMock = vi.fn()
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
    obtenerDetalleExposicionGestion: (...args: unknown[]) =>
      obtenerDetalleExposicionGestionMock(...args),
  }
})

vi.mock("@/modules/inventario", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/inventario")>()
  return {
    ...actual,
    consultarObras: (...args: unknown[]) => consultarObrasMock(...args),
  }
})

vi.mock("../actions", () => ({
  asignarObrasExposicionAction: vi.fn(),
  desasignarObraExposicionAction: vi.fn(),
}))

import DetalleExposicionPage from "./page"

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
  id: 1,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
  obrasAsignadas: [
    {
      id: 10,
      name: "Amanecer sobre la ciénaga",
      author: "Camila Rendón",
      type: "painting",
      location: { id: 1, name: "Sala Principal" },
      isOwned: true,
    },
  ],
}

const obras = [
  {
    id: 10,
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
]

async function renderizarPagina(id = "1") {
  let error: unknown
  const stream = await renderToReadableStream(
    <DetalleExposicionPage params={Promise.resolve({ id })} />,
    {
      onError(capturado) {
        error = capturado
      },
    },
  )
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de detalle de exposición", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    obtenerDetalleExposicionGestionMock.mockReset()
    consultarObrasMock.mockReset()
    notFoundMock.mockClear()
    obtenerDetalleExposicionGestionMock.mockResolvedValue(detalle)
    consultarObrasMock.mockResolvedValue(obras)
  })

  it("muestra el detalle y las obras asignadas al curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarPagina()

    expect(obtenerDetalleExposicionGestionMock).toHaveBeenCalledWith(1)
    expect(consultarObrasMock).toHaveBeenCalled()
    expect(html).toContain("Luz y materia")
    expect(html).toContain("Temporal")
    expect(html).toContain("15 de marzo de 2026")
    expect(html).toContain("25.000")
    expect(html).toContain("Amanecer sobre la ciénaga")
    expect(html).toContain("Camila Rendón")
    expect(html).toContain("Sala Principal")
    expect(html).toContain("Asignar obras")
    expect(html).toContain("/admin/exposiciones")
    expect(html).not.toContain("No tienes permiso para ver esta sección")
  })

  it("deniega el acceso a roles distintos de Curador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)
    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(obtenerDetalleExposicionGestionMock).not.toHaveBeenCalled()
    expect(consultarObrasMock).not.toHaveBeenCalled()

    obtenerSesionActualMock.mockResolvedValue(sesionEncargado)
    const segundo = await renderizarPagina()
    expect(segundo.html).toContain("No tienes permiso para ver esta sección")
    expect(obtenerDetalleExposicionGestionMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })

  it("muestra no encontrada cuando la exposición no existe", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleExposicionGestionMock.mockResolvedValue(null)

    const { error } = await renderizarPagina("999")

    expect(notFoundMock).toHaveBeenCalled()
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("NEXT_NOT_FOUND")
    expect(consultarObrasMock).not.toHaveBeenCalled()
  })

  it("muestra no encontrada con un id inválido sin consultar casos de uso", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { error } = await renderizarPagina("abc")

    expect(notFoundMock).toHaveBeenCalled()
    expect((error as Error).message).toBe("NEXT_NOT_FOUND")
    expect(obtenerDetalleExposicionGestionMock).not.toHaveBeenCalled()
  })

  it("muestra error de carga si falla la consulta", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)
    obtenerDetalleExposicionGestionMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar la exposición")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })
})
