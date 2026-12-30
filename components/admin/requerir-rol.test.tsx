import type { ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import { renderToReadableStream } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { RolSistema, UsuarioSesion } from "@/modules/identidad/domain/usuario"

const obtenerSesionActualMock = vi.fn<() => Promise<UsuarioSesion | null>>()
const redirectMock = vi.fn<(url: string) => never>()

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}))

vi.mock("@/modules/identidad", () => ({
  obtenerSesionActual: () => obtenerSesionActualMock(),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

import { RequerirRol } from "./requerir-rol"

const sesionOperador: UsuarioSesion = {
  id: 1,
  email: "operador@museoarte.local",
  fullName: "Operador",
  roles: ["operator"],
}

const sesionCurador: UsuarioSesion = {
  id: 2,
  email: "curador@museoarte.local",
  fullName: "Curador",
  roles: ["curator"],
}

async function renderizarGuardia(
  roles: readonly RolSistema[],
  children: ReactNode,
) {
  let error: unknown
  const stream = await renderToReadableStream(
    <RequerirRol roles={roles}>{children}</RequerirRol>,
    {
      onError(capturado) {
        error = capturado
      },
    },
  )
  await stream.allReady
  return { html: await new Response(stream).text(), error }
}

describe("guard RequerirRol", () => {
  beforeEach(() => {
    obtenerSesionActualMock.mockReset()
    redirectMock.mockReset()
  })

  it("muestra el estado de carga mientras se resuelve la sesión", () => {
    obtenerSesionActualMock.mockReturnValue(new Promise(() => {}))

    render(
      <RequerirRol roles={["operator"]}>
        <p>Contenido de horarios</p>
      </RequerirRol>,
    )

    expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true")
    expect(screen.getByText("Cargando contenido…")).toBeTruthy()
    expect(screen.queryByText("Contenido de horarios")).toBeNull()
  })

  it("muestra el contenido al operador en Horarios", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionOperador)

    const { html } = await renderizarGuardia(
      ["operator"],
      <p>Contenido de horarios</p>,
    )

    expect(html).toContain("Contenido de horarios")
  })

  it("deniega el acceso a un rol distinto de Operador", async () => {
    obtenerSesionActualMock.mockResolvedValue(sesionCurador)

    const { html } = await renderizarGuardia(
      ["operator"],
      <p>Contenido de horarios</p>,
    )

    expect(html).toContain("No tienes permiso para ver esta sección")
    expect(html).not.toContain("Contenido de horarios")
  })

  it("redirige al login cuando no hay sesión", async () => {
    obtenerSesionActualMock.mockResolvedValue(null)
    redirectMock.mockImplementation((url) => {
      throw new Error(`REDIRECT:${url}`)
    })

    const { error } = await renderizarGuardia(
      ["operator"],
      <p>Contenido</p>,
    )

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe("REDIRECT:/admin/login")
    expect(redirectMock).toHaveBeenCalledWith("/admin/login")
  })
})
