import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import ExposicionNotFound from "./not-found"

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

describe("ExposicionNotFound", () => {
  it("informa que la exposición ya no está disponible y enlaza al listado", () => {
    render(<ExposicionNotFound />)

    expect(screen.getByText("404")).toBeTruthy()
    expect(
      screen.getByRole("heading", { name: "Exposición no disponible" }),
    ).toBeTruthy()
    expect(
      screen.getByText(/ya no está disponible en el catálogo/),
    ).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: "Volver a exposiciones" })
        .getAttribute("href"),
    ).toBe("/admin/exposiciones")
  })
})
