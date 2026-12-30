import { render, screen } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { describe, expect, it, vi } from "vitest"
import ExposicionNotFound from "./not-found"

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

describe("ExposicionNotFound", () => {
  it("indica 404 y enlaza al catálogo de exposiciones", () => {
    render(<ExposicionNotFound />)

    expect(screen.getByText("404")).toBeTruthy()
    expect(
      screen.getByRole("heading", { name: "Exposición no encontrada" }),
    ).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: "Volver al catálogo" })
        .getAttribute("href"),
    ).toBe("/exposiciones")
  })
})
