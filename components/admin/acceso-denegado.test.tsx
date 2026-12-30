import { render, screen } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { describe, expect, it, vi } from "vitest"
import { AccesoDenegado } from "./acceso-denegado"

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

describe("pantalla de acceso denegado", () => {
  it("muestra el mensaje en español y el enlace al panel", () => {
    render(<AccesoDenegado />)

    expect(
      screen.getByRole("heading", { name: "Acceso denegado" }),
    ).toBeTruthy()
    expect(
      screen.getByText("No tienes permiso para ver esta sección"),
    ).toBeTruthy()
    expect(screen.getByRole("alert")).toBeTruthy()

    const enlace = screen.getByRole("link", { name: "Volver al panel" })
    expect(enlace.getAttribute("href")).toBe("/admin")
  })
})
