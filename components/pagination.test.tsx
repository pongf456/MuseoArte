import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { Pagination } from "./pagination"

describe("Pagination", () => {
  it("deshabilita anterior en primera página y navega hacia delante", () => {
    const onPageChange = vi.fn()
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />)

    const previous = screen.getByRole("button", { name: "Anterior" })
    const next = screen.getByRole("button", { name: "Siguiente" })
    expect((previous as HTMLButtonElement).disabled).toBe(true)
    expect((next as HTMLButtonElement).disabled).toBe(false)

    fireEvent.click(next)
    expect(onPageChange).toHaveBeenCalledWith(2)
    expect(screen.getByText("Página 1 de 3")).toBeTruthy()
  })

  it("deshabilita siguiente en última página y navega hacia atrás", () => {
    const onPageChange = vi.fn()
    render(<Pagination page={3} totalPages={3} onPageChange={onPageChange} />)

    const previous = screen.getByRole("button", { name: "Anterior" })
    const next = screen.getByRole("button", { name: "Siguiente" })
    expect((previous as HTMLButtonElement).disabled).toBe(false)
    expect((next as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(previous)
    expect(onPageChange).toHaveBeenCalledWith(2)
  })
})
