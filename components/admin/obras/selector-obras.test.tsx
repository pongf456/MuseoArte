import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import type { ObraResumenDTO } from "@/modules/inventario"
import { SelectorObras } from "./selector-obras"

const obras: ObraResumenDTO[] = [
  {
    id: 1,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    type: "painting",
    artisticMovement: "Impresionismo",
    creationYear: 1897,
    conservationStatus: "Excelente",
    displayDate: "2026-02-01",
    insuredValue: 900000,
    isOwned: true,
    location: { id: 1, name: "Sala Principal" },
    ownerMuseum: null,
  },
  {
    id: 2,
    name: "Callejón sin sombra",
    author: "Lucía Ferrer",
    type: "photography",
    artisticMovement: "Realismo",
    creationYear: 1968,
    conservationStatus: "Bueno",
    displayDate: null,
    insuredValue: 250000,
    isOwned: false,
    location: { id: 2, name: "Bóveda Norte" },
    ownerMuseum: { id: 5, name: "Museo Nacional de Bellas Artes" },
  },
]

describe("selector reutilizable de obras", () => {
  it("filtra obras y notifica la selección", async () => {
    const onSeleccionar = vi.fn()
    render(
      <SelectorObras obras={obras} onSeleccionar={onSeleccionar} />,
    )

    fireEvent.change(screen.getByLabelText("Buscar por nombre o autor"), {
      target: { value: "lucia" },
    })
    expect(screen.getByText("Callejón sin sombra")).toBeTruthy()
    expect(screen.queryByText("Amanecer sobre la ciénaga")).toBeNull()

    fireEvent.click(
      screen.getByRole("button", { name: "Seleccionar Callejón sin sombra" }),
    )
    expect(onSeleccionar).toHaveBeenCalledWith(obras[1])
  })

  it("marca obras seleccionadas y permite limpiar filtros sin resultados", () => {
    render(
      <SelectorObras
        obras={obras}
        onSeleccionar={vi.fn()}
        seleccionadasIds={[1]}
      />,
    )

    const seleccionada = screen.getByRole("button", {
      name: "Seleccionar Amanecer sobre la ciénaga",
    })
    expect(seleccionada.getAttribute("aria-pressed")).toBe("true")
    expect(seleccionada.textContent).toContain("Seleccionada")

    fireEvent.change(screen.getByLabelText("Buscar por nombre o autor"), {
      target: { value: "inexistente" },
    })
    expect(screen.getByText("Sin resultados")).toBeTruthy()
    const botonesLimpiar = screen.getAllByRole("button", {
      name: "Limpiar filtros",
    })
    fireEvent.click(botonesLimpiar[botonesLimpiar.length - 1])
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
  })

  it("muestra estado vacío cuando no hay obras disponibles", () => {
    render(<SelectorObras obras={[]} onSeleccionar={vi.fn()} />)

    expect(screen.getByText("No hay obras disponibles")).toBeTruthy()
  })

  it("marca como ya asignadas las obras excluidas y no permite seleccionarlas", () => {
    const onSeleccionar = vi.fn()
    render(
      <SelectorObras
        obras={obras}
        onSeleccionar={onSeleccionar}
        idsExcluidos={[1]}
      />,
    )

    expect(
      screen.getByRole("button", {
        name: "Amanecer sobre la ciénaga ya está asignada",
      }),
    ).toBeTruthy()
    expect(
      (screen.getByRole("button", {
        name: "Amanecer sobre la ciénaga ya está asignada",
      }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(screen.queryByRole("button", {
      name: "Seleccionar Amanecer sobre la ciénaga",
    })).toBeNull()
    expect(
      screen.getByRole("button", { name: "Seleccionar Callejón sin sombra" }),
    ).toBeTruthy()
    expect(onSeleccionar).not.toHaveBeenCalled()
  })
})
