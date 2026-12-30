import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import ObraNotFound from "./not-found"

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

describe("ObraNotFound", () => {
  it("informa que la obra ya no está disponible y enlaza al listado", () => {
    render(<ObraNotFound />)

    expect(screen.getByText("404")).toBeTruthy()
    expect(
      screen.getByRole("heading", { name: "Obra no disponible" }),
    ).toBeTruthy()
    expect(
      screen.getByText(/ya no está disponible en el inventario/),
    ).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: "Volver a obras" })
        .getAttribute("href"),
    ).toBe("/admin/obras")
  })
})
