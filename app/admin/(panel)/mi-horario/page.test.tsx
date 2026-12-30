import type { ReactNode } from "react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const requerirRolMock = vi.fn()
const consultarBloquesTrabajoMock = vi.fn()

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
    consultarBloquesTrabajo: (...args: unknown[]) =>
      consultarBloquesTrabajoMock(...args),
  }
})

vi.mock("./actions", () => ({
  seleccionarBloquesTrabajoAction: vi.fn(),
}))

import MiHorarioPage from "./page"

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

const datosConBloques = {
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  bloques: [
    {
      horario: { id: 8, day: 1, startTime: "14:00", endTime: "16:00" },
      seleccionado: false,
      maxCapacity: null,
      tourId: null,
    },
    {
      horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      seleccionado: true,
      maxCapacity: 12,
      tourId: 21,
    },
  ],
}

async function renderizarPagina() {
  let error: unknown
  const stream = await renderToReadableStream(<MiHorarioPage />, {
    onError(capturado) {
      error = capturado
    },
  })
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("página de mi horario", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    requerirRolMock.mockReset()
    consultarBloquesTrabajoMock.mockReset()
    requerirRolMock.mockResolvedValue(sesionGuia)
    consultarBloquesTrabajoMock.mockResolvedValue(datosConBloques)
  })

  it("muestra los bloques con día, horas, estado y cupo del guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)

    const { html } = await renderizarPagina()

    expect(requerirRolMock).toHaveBeenCalledWith("guide")
    expect(consultarBloquesTrabajoMock).toHaveBeenCalledWith(10)
    expect(html).toContain("Mi horario")
    expect(html).toContain("Lunes")
    expect(html).toContain("14:00")
    expect(html).toContain("16:00")
    expect(html).toContain("Sin seleccionar")
    expect(html).toContain("Martes")
    expect(html).toContain("Seleccionado")
    expect(html).toContain("Cupo máximo")
    expect(html).toContain("12")
    expect(html).toContain("Sofía")
    expect(html).toContain("Solo mis bloques seleccionados")
  })

  it("muestra estado vacío cuando no hay horarios definidos", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)
    consultarBloquesTrabajoMock.mockResolvedValue({
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      bloques: [],
    })

    const { html } = await renderizarPagina()

    expect(html).toContain("Aún no hay bloques de trabajo definidos")
    expect(html).toContain("/admin/horarios")
  })

  it("muestra aviso de configuración cuando el usuario no tiene registro de guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)
    consultarBloquesTrabajoMock.mockResolvedValue({
      guia: null,
      bloques: [],
    })

    const { html } = await renderizarPagina()

    expect(html).toContain("Tu usuario no está registrado como guía")
    expect(html).toContain("/admin/guias")
  })

  it("deniega el acceso a un rol distinto de Guía", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarPagina()

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(consultarBloquesTrabajoMock).not.toHaveBeenCalled()
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)

    const { error } = await renderizarPagina()

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
  })

  it("muestra mensaje comprensible si falla la carga", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionGuia)
    consultarBloquesTrabajoMock.mockRejectedValue(new Error("Falta DB"))
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const { html } = await renderizarPagina()

    expect(html).toContain("No pudimos cargar tu horario")
    expect(html).not.toContain("Falta DB")
    consoleSpy.mockRestore()
  })
})
