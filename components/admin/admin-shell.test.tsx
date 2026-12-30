import { fireEvent, render, screen, within } from "@testing-library/react"
import type { AnchorHTMLAttributes, ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { AdminPanel } from "./admin-panel"
import { AdminSessionProvider } from "./admin-session"
import { AdminShell } from "./admin-shell"

let mockPathname = "/admin"
let mockRoleParam: string | null = null

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () =>
    new URLSearchParams(mockRoleParam ? { rol: mockRoleParam } : {}),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

function renderWithSession(ui: ReactNode) {
  return render(
    <AdminSessionProvider>{ui}</AdminSessionProvider>
  )
}

describe("AdminShell", () => {
  beforeEach(() => {
    mockPathname = "/admin"
    mockRoleParam = "operator"
  })

  it("muestra solo las secciones del rol activo", () => {
    renderWithSession(
      <AdminShell>
        <p>Contenido</p>
      </AdminShell>
    )

    const nav = screen.getByRole("navigation", {
      name: "Navegación del backoffice",
    })
    expect(within(nav).getByRole("link", { name: "Taquilla" })).toBeTruthy()
    expect(
      within(nav).getByRole("link", { name: "Visitas guiadas" })
    ).toBeTruthy()
    expect(
      within(nav).queryByRole("link", { name: "Obras" })
    ).toBeNull()
    expect(screen.getByText("Contenido")).toBeTruthy()
  })

  it("marca la sección activa con aria-current", () => {
    mockPathname = "/admin/taquilla"
    renderWithSession(
      <AdminShell>
        <p>Contenido</p>
      </AdminShell>
    )

    const active = screen.getByRole("link", { name: "Taquilla" })
    const panel = screen.getByRole("link", { name: "Panel" })
    expect(active.getAttribute("aria-current")).toBe("page")
    expect(panel.getAttribute("aria-current")).toBeNull()
  })

  it("abre y cierra el menú móvil con el botón y con Escape", () => {
    renderWithSession(
      <AdminShell>
        <p>Contenido</p>
      </AdminShell>
    )

    const openButton = screen.getByRole("button", { name: "Abrir menú" })
    expect(openButton.getAttribute("aria-expanded")).toBe("false")
    expect(openButton.getAttribute("aria-controls")).toBe("admin-sidebar")
    expect(document.getElementById("admin-sidebar")).toBeTruthy()

    fireEvent.click(openButton)
    const closeToggle = screen.getByRole("button", { name: "Cerrar menú" })
    expect(closeToggle.getAttribute("aria-expanded")).toBe("true")

    fireEvent.click(
      screen.getByRole("button", { name: "Cerrar menú de navegación" })
    )
    expect(
      screen.getByRole("button", { name: "Abrir menú" }).getAttribute(
        "aria-expanded"
      )
    ).toBe("false")

    fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }))
    expect(
      screen.getByRole("button", { name: "Cerrar menú" }).getAttribute(
        "aria-expanded"
      )
    ).toBe("true")
    fireEvent.keyDown(window, { key: "Escape" })
    expect(
      screen.getByRole("button", { name: "Abrir menú" }).getAttribute(
        "aria-expanded"
      )
    ).toBe("false")
  })

  it("muestra el aviso cuando el rol no es reconocido", () => {
    mockRoleParam = "desconocido"
    renderWithSession(<AdminPanel />)

    expect(screen.getByText("Rol no reconocido")).toBeTruthy()
    expect(screen.getByText(/no es válido/)).toBeTruthy()
    expect(screen.queryByText("Accesos directos")).toBeNull()
  })

  it("muestra el aviso cuando no hay rol", () => {
    mockRoleParam = null
    renderWithSession(<AdminPanel />)

    expect(screen.getByText("Rol no reconocido")).toBeTruthy()
    expect(screen.getByText(/No hay un rol activo/)).toBeTruthy()
    expect(screen.queryByText("Accesos directos")).toBeNull()
  })

  it("renderiza los accesos del rol Curador en el panel", () => {
    mockRoleParam = "curator"
    renderWithSession(<AdminPanel />)

    expect(screen.getByRole("heading", { name: "Panel" })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Museos externos/ })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Convenios/ })).toBeTruthy()
    expect(screen.queryByRole("link", { name: /Taquilla/ })).toBeNull()
  })
})
