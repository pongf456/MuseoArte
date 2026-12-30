import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { FormField } from "./form-field"
import { Input } from "@/components/ui/input"

describe("FormField", () => {
  it("asocia la etiqueta al control", () => {
    render(
      <FormField id="nombre" label="Nombre">
        {(control) => <Input {...control} />}
      </FormField>
    )

    const input = screen.getByLabelText("Nombre")
    expect(input.getAttribute("id")).toBe("nombre")
  })

  it("comunica error con texto, aria-invalid y aria-describedby", () => {
    render(
      <FormField
        id="correo"
        label="Correo"
        description="Usa un correo institucional"
        error="El correo no es válido"
        required
      >
        {(control) => <Input {...control} />}
      </FormField>
    )

    const input = screen.getByLabelText(/Correo/)
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(input.hasAttribute("required")).toBe(true)
    expect(input.getAttribute("aria-describedby")).toBe(
      "correo-description correo-error"
    )
    expect(screen.getByRole("alert").textContent).toContain(
      "El correo no es válido"
    )
    expect(screen.getByText("Usa un correo institucional")).toBeTruthy()
  })

  it("comunica éxito con texto y estado", () => {
    render(
      <FormField id="clave" label="Clave" success="Clave disponible">
        {(control) => <Input {...control} />}
      </FormField>
    )

    expect(screen.getByRole("status").textContent).toContain("Clave disponible")
    expect(screen.getByLabelText("Clave").getAttribute("aria-invalid")).toBeNull()
  })
})
