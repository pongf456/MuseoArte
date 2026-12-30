import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import type { ObraResumenDTO } from "@/modules/inventario"
import { GestionObras } from "./gestion-obras"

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
  },
  {
    id: 3,
    name: "Vigía de piedra",
    author: "Tomás Iriarte",
    type: "sculpture",
    artisticMovement: "Arte contemporáneo",
    creationYear: 1984,
    conservationStatus: "Regular",
    displayDate: null,
    insuredValue: 500000,
    isOwned: true,
    location: { id: 1, name: "Sala Principal" },
  },
]

function renderGestion(
  obrasIniciales: ObraResumenDTO[] = obras,
  esEncargadoInventario = false,
) {
  return render(
    <GestionObras
      obrasIniciales={obrasIniciales}
      esEncargadoInventario={esEncargadoInventario}
    />,
  )
}

async function seleccionarFiltro(etiqueta: string, opcion: RegExp) {
  fireEvent.click(screen.getByRole("combobox", { name: etiqueta }))
  const item = await screen.findByRole("option", { name: opcion })
  fireEvent.pointerDown(item)
  fireEvent.click(item)
}

describe("consulta de obras del inventario", () => {
  it("muestra la información principal sin acciones de escritura", () => {
    renderGestion()

    expect(screen.getByText("3 obras")).toBeTruthy()
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.getByText("Camila Rendón")).toBeTruthy()
    expect(screen.getAllByText("Sala Principal").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Propia").length).toBe(2)
    expect(screen.getByText("Prestada")).toBeTruthy()

    const fila = screen.getByText("Callejón sin sombra").closest("tr")
    expect(fila).toBeTruthy()
    if (fila) {
      expect(within(fila).getByText("Lucía Ferrer")).toBeTruthy()
      expect(within(fila).getByText("Fotografía")).toBeTruthy()
      expect(within(fila).getByText("Bóveda Norte")).toBeTruthy()
    }

    const enlace = screen.getByRole("link", {
      name: "Amanecer sobre la ciénaga",
    })
    expect(enlace.getAttribute("href")).toBe("/admin/obras/1")
    expect(
      screen
        .getByRole("link", { name: "Ver detalle de Vigía de piedra" })
        .getAttribute("href"),
    ).toBe("/admin/obras/3")

    expect(screen.queryByRole("button", { name: /Nueva obra/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Editar/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Eliminar/i })).toBeNull()
  })

  it("busca por nombre o autor ignorando tildes y mayúsculas", () => {
    renderGestion()

    const buscar = screen.getByLabelText("Buscar por nombre o autor")
    fireEvent.change(buscar, { target: { value: "lucia" } })
    expect(screen.getByText("Callejón sin sombra")).toBeTruthy()
    expect(screen.queryByText("Amanecer sobre la ciénaga")).toBeNull()
    expect(screen.getByText("1 de 3 obras")).toBeTruthy()

    fireEvent.change(buscar, { target: { value: "CIENAGA" } })
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.queryByText("Callejón sin sombra")).toBeNull()
  })

  it("combina filtros de tipo, corriente, ubicación y propiedad", async () => {
    renderGestion()

    await seleccionarFiltro("Tipo", /^Pintura$/)
    await waitFor(() =>
      expect(screen.queryByText("Callejón sin sombra")).toBeNull(),
    )
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()

    await seleccionarFiltro("Corriente artística", /^Impresionismo$/)
    await seleccionarFiltro("Ubicación", /^Sala Principal$/)
    await seleccionarFiltro("Propiedad", /^Propia$/)
    await waitFor(() =>
      expect(screen.getByText("1 de 3 obras")).toBeTruthy(),
    )
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()

    await seleccionarFiltro("Propiedad", /^Prestada$/)
    await waitFor(() =>
      expect(screen.getByText("Sin resultados")).toBeTruthy(),
    )
    expect(screen.queryByText("Amanecer sobre la ciénaga")).toBeNull()
  })

  it("muestra estado vacío de filtros y limpia filtros", async () => {
    renderGestion()

    fireEvent.change(screen.getByLabelText("Buscar por nombre o autor"), {
      target: { value: "inexistente" },
    })
    expect(screen.getByText("Sin resultados")).toBeTruthy()

    const botonesLimpiar = screen.getAllByRole("button", {
      name: "Limpiar filtros",
    })
    fireEvent.click(botonesLimpiar[botonesLimpiar.length - 1])

    expect(screen.getByText("3 obras")).toBeTruthy()
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.getByText("Callejón sin sombra")).toBeTruthy()
  })

  it("muestra estado vacío sin obras y acceso informativo para el encargado", () => {
    renderGestion([], true)

    expect(screen.getByText("Aún no hay obras registradas")).toBeTruthy()
    const registrar = screen.getByRole("button", {
      name: "Registrar primera obra",
    }) as HTMLButtonElement
    expect(registrar.disabled).toBe(true)
    expect(
      screen.getByText("El registro de obras estará disponible próximamente."),
    ).toBeTruthy()
  })

  it("no muestra acceso a registro para el curador en estado vacío", () => {
    renderGestion([], false)

    expect(screen.getByText("Aún no hay obras registradas")).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Registrar primera obra" }),
    ).toBeNull()
  })
})
