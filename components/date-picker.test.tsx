import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { DatePicker } from "./date-picker"

describe("DatePicker", () => {
  it("asocia etiqueta y notifica cambios", () => {
    const onChange = vi.fn()
    render(
      <DatePicker
        id="fecha-ingreso"
        label="Fecha de ingreso"
        error="La fecha es obligatoria"
        onChange={onChange}
      />
    )

    const input = screen.getByLabelText("Fecha de ingreso")
    expect(input.getAttribute("type")).toBe("date")
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(screen.getByRole("alert").textContent).toContain(
      "La fecha es obligatoria"
    )

    fireEvent.change(input, { target: { value: "2026-01-15" } })
    expect(onChange).toHaveBeenCalledWith("2026-01-15")
  })
})
