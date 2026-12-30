import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { Input } from "./input"

describe("Input", () => {
  it("renderiza y notifica cambios", () => {
    const onChange = vi.fn()
    render(<Input aria-label="Título" onChange={onChange} />)

    const input = screen.getByRole("textbox", { name: "Título" })
    fireEvent.change(input, { target: { value: "Óleo sobre lienzo" } })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("marca estado inválido con aria-invalid", () => {
    render(<Input aria-label="Título" aria-invalid />)
    expect(
      screen.getByRole("textbox", { name: "Título" }).getAttribute("aria-invalid")
    ).toBe("true")
  })
})
