import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import type { ObraDetalleDTO } from "@/modules/inventario"
import { formatearFecha } from "@/lib/portal/formato"
import { DetalleObra } from "./detalle-obra"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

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

const obra: ObraDetalleDTO = {
  id: 1,
  name: "Amanecer sobre la ciénaga",
  author: "Camila Rendón",
  type: "painting",
  artisticMovement: "Impresionismo",
  creationYear: 1897,
  conservationStatus: "Excelente",
  displayDate: "2026-02-01",
  insuredValue: 900000,
  isOwned: false,
  location: { id: 1, name: "Sala Principal" },
  ownerMuseum: { id: 5, name: "Museo Nacional de Bellas Artes" },
  exposiciones: [
    {
      id: 3,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
    },
  ],
  prestamos: [
    {
      agreementId: 7,
      agreementStatus: "formalized",
      startDate: "2026-01-01",
      endDate: "2026-05-01",
      signedAt: "2025-12-20",
      itemStatus: "verified",
      receivedAt: "2026-01-02T10:00:00.000Z",
      returnedAt: null,
      externalMuseum: { id: 5, name: "Museo Nacional de Bellas Artes" },
      exhibition: { id: 3, title: "Luz y materia" },
    },
  ],
}

describe("detalle de obra", () => {
  it("muestra datos artísticos, ubicación, propiedad y exposiciones", () => {
    render(<DetalleObra obra={obra} />)

    expect(
      screen.getByRole("heading", { name: "Amanecer sobre la ciénaga" }),
    ).toBeTruthy()
    expect(screen.getAllByText("Camila Rendón").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Pintura").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Impresionismo").length).toBeGreaterThan(0)
    expect(screen.getByText("1897")).toBeTruthy()
    expect(screen.getByText("Excelente")).toBeTruthy()
    expect(screen.getByText(/900\.000/)).toBeTruthy()
    expect(screen.getByText(formatearFecha("2026-02-01"))).toBeTruthy()
    expect(screen.getByText("Sala Principal")).toBeTruthy()
    expect(screen.getAllByText("Prestada").length).toBeGreaterThan(0)
    expect(
      screen.getAllByText("Museo Nacional de Bellas Artes").length,
    ).toBeGreaterThan(0)
    expect(screen.getAllByText("Luz y materia").length).toBeGreaterThan(0)
    expect(screen.getByText("Temporal")).toBeTruthy()
    expect(
      screen.getByText(
        `${formatearFecha("2026-03-15")} – ${formatearFecha("2026-06-30")}`,
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole("link", { name: /Volver a obras/ }).getAttribute("href"),
    ).toBe("/admin/obras")
    expect(screen.queryByRole("button", { name: /Editar/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Eliminar/i })).toBeNull()
  })

  it("muestra el botón de edición solo cuando se pasa la configuración de edición", () => {
    const { rerender } = render(<DetalleObra obra={obra} />)
    expect(screen.queryByRole("button", { name: /Editar obra/i })).toBeNull()

    rerender(
      <DetalleObra
        obra={obra}
        edicion={{
          ubicaciones: [{ id: 1, name: "Sala Principal", type: "room" }],
          museosExternos: [],
          accionActualizar: vi.fn(),
        }}
      />,
    )
    expect(screen.getByRole("button", { name: /Editar obra/i })).toBeTruthy()
  })

  it("muestra el botón de eliminación solo cuando se pasa la configuración de eliminación", () => {
    const { rerender } = render(<DetalleObra obra={obra} />)
    expect(screen.queryByRole("button", { name: /Eliminar obra/i })).toBeNull()

    rerender(
      <DetalleObra
        obra={obra}
        edicion={{
          ubicaciones: [],
          museosExternos: [],
          accionActualizar: vi.fn(),
        }}
        eliminacion={{ accionEliminar: vi.fn() }}
      />,
    )
    expect(screen.getByRole("button", { name: /Eliminar obra/i })).toBeTruthy()
  })

  it("muestra el convenio y el estado del ítem cuando está en préstamo", () => {
    render(<DetalleObra obra={obra} />)

    expect(screen.getByText("Convenio #7")).toBeTruthy()
    expect(screen.getByText("Formalizado")).toBeTruthy()
    expect(screen.getByText("Ítem: Verificado")).toBeTruthy()
  })

  it("omite préstamo y explica cuando no hay exposiciones ni fecha", () => {
    render(
      <DetalleObra
        obra={{
          ...obra,
          isOwned: true,
          displayDate: null,
          exposiciones: [],
          prestamos: [],
          ownerMuseum: null,
        }}
      />,
    )

    expect(
      screen.getByText("Esta obra no está asociada a ninguna exposición."),
    ).toBeTruthy()
    expect(screen.queryByText(/Convenio #/)).toBeNull()
    expect(screen.queryByText("Fecha de exhibición")).toBeNull()
    expect(screen.getAllByText("Propia").length).toBeGreaterThan(0)
  })
})
