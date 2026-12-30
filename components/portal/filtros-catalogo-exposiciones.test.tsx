import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { FiltrosCatalogoExposiciones } from "./filtros-catalogo-exposiciones"

describe("FiltrosCatalogoExposiciones", () => {
  it("expone controles accesibles en un formulario GET hacia /exposiciones", () => {
    render(
      <FiltrosCatalogoExposiciones busqueda="luz" tipo="temporary" />,
    )

    const form = screen.getByRole("search", {
      name: "Filtrar exposiciones",
    }) as HTMLFormElement
    expect(form.getAttribute("method")).toBe("get")
    expect(form.getAttribute("action")).toBe("/exposiciones")

    const buscar = screen.getByRole("searchbox", {
      name: "Buscar por título",
    }) as HTMLInputElement
    const tipo = screen.getByRole("combobox", {
      name: "Tipo de exposición",
    }) as HTMLSelectElement

    expect(buscar.value).toBe("luz")
    expect(tipo.value).toBe("temporary")
    expect(screen.getByRole("button", { name: "Filtrar" })).toBeTruthy()
  })

  it("ofrece las opciones Todas, Permanentes y Temporales con Todas por defecto", () => {
    render(<FiltrosCatalogoExposiciones />)

    const tipo = screen.getByRole("combobox", {
      name: "Tipo de exposición",
    }) as HTMLSelectElement
    expect(tipo.value).toBe("")
    expect(
      Array.from(tipo.options).map((opcion) => [
        opcion.value,
        opcion.textContent,
      ]),
    ).toEqual([
      ["", "Todas"],
      ["permanent", "Permanentes"],
      ["temporary", "Temporales"],
    ])
  })

  it("envía búsqueda y tipo juntos al aplicar cualquiera de los filtros", () => {
    render(
      <FiltrosCatalogoExposiciones busqueda="luz" tipo="permanent" />,
    )

    const form = screen.getByRole("search", {
      name: "Filtrar exposiciones",
    }) as HTMLFormElement
    const tipo = screen.getByRole("combobox", {
      name: "Tipo de exposición",
    })
    fireEvent.change(tipo, { target: { value: "temporary" } })

    const datos = new FormData(form)
    expect(datos.get("q")).toBe("luz")
    expect(datos.get("tipo")).toBe("temporary")
  })
})
