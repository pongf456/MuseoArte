import { fireEvent, render, screen } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import PortalError from "./error"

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

afterEach(() => {
  vi.restoreAllMocks()
})

describe("PortalError", () => {
  it("muestra un mensaje genérico sin exponer el error técnico", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    render(<PortalError error={new Error("DATABASE_URL faltante")} retry={() => {}} />)

    expect(screen.getByRole("alert")).toBeTruthy()
    expect(screen.getByText("No pudimos mostrar esta página")).toBeTruthy()
    expect(screen.queryByText(/DATABASE_URL/)).toBeNull()
    expect(
      screen.getByRole("link", { name: "Ir al inicio" }).getAttribute("href"),
    ).toBe("/")
  })

  it("reintenta al pulsar el botón", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const retry = vi.fn()
    render(<PortalError error={new Error("fallo")} retry={retry} />)

    fireEvent.click(screen.getByRole("button", { name: "Intentar de nuevo" }))

    expect(retry).toHaveBeenCalledTimes(1)
  })
})
