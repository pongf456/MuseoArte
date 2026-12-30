import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { SearchBar } from "./search-bar"

describe("SearchBar", () => {
  it("expone etiqueta accesible y consulta al enviar", () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} defaultValue="  mochila  " />)

    const input = screen.getByRole("searchbox", { name: "Buscar" })
    expect(input).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Buscar" }))
    expect(onSearch).toHaveBeenCalledWith("mochila")
  })

  it("actualiza el valor al escribir", () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} />)

    const input = screen.getByRole("searchbox", { name: "Buscar" })
    fireEvent.change(input, { target: { value: "acta" } })
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }))

    expect(onSearch).toHaveBeenCalledWith("acta")
  })
})
