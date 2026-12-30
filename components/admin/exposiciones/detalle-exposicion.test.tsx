import type { ReactNode } from "react"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
  DetalleExposicionGestionDTO,
  ObraAsignadaDTO,
} from "@/modules/catalogo"
import type { ObraResumenDTO } from "@/modules/inventario"
import { DetalleExposicion } from "./detalle-exposicion"
import type {
  ResultadoAsignarObrasUI,
  ResultadoDesasignarObraUI,
} from "./tipos"

const { toastSuccessMock, toastErrorMock } = vi.hoisted(() => ({
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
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

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

const asignadas: ObraAsignadaDTO[] = [
  {
    id: 1,
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    type: "painting",
    location: { id: 1, name: "Sala Principal" },
    isOwned: true,
  },
]

const exposicion: DetalleExposicionGestionDTO = {
  id: 1,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
  obrasAsignadas: asignadas,
}

const exposicionSinObras: DetalleExposicionGestionDTO = {
  ...exposicion,
  obrasAsignadas: [],
}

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
    ownerMuseum: null,
  },
]

const accionAsignarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoAsignarObrasUI>>()
const accionDesasignarMock =
  vi.fn<(datos: unknown) => Promise<ResultadoDesasignarObraUI>>()

function renderDetalle(
  datos: DetalleExposicionGestionDTO = exposicion,
  catalogo: ObraResumenDTO[] = obras,
) {
  return render(
    <DetalleExposicion
      exposicion={datos}
      obras={catalogo}
      accionAsignar={accionAsignarMock}
      accionDesasignar={accionDesasignarMock}
    />,
  )
}

async function abrirDialogoAsignar() {
  fireEvent.click(screen.getByRole("button", { name: "Asignar obras" }))
  return screen.findByRole("dialog")
}

async function abrirConfirmacionDesasociar(nombre: string) {
  fireEvent.click(
    screen.getByRole("button", { name: `Desasociar ${nombre}` }),
  )
  return screen.findByRole("alertdialog")
}

describe("detalle de exposición", () => {
  beforeEach(() => {
    accionAsignarMock.mockReset()
    accionDesasignarMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra resumen de la exposición y sus obras asignadas", () => {
    renderDetalle()

    expect(
      screen.getByRole("heading", { name: "Luz y materia" }),
    ).toBeTruthy()
    expect(screen.getByText("Temporal")).toBeTruthy()
    expect(screen.getByText(/15 de marzo de 2026/)).toBeTruthy()
    expect(screen.getByText("$ 25.000")).toBeTruthy()
    expect(screen.getByText("1 obra asignada")).toBeTruthy()

    const fila = screen.getByText("Amanecer sobre la ciénaga").closest("tr")
    expect(fila).toBeTruthy()
    if (fila) {
      expect(within(fila).getByText("Camila Rendón")).toBeTruthy()
      expect(within(fila).getByText("Pintura")).toBeTruthy()
      expect(within(fila).getByText("Sala Principal")).toBeTruthy()
      expect(within(fila).getByText("Propia")).toBeTruthy()
    }

    expect(
      screen
        .getByRole("link", { name: "Volver a exposiciones" })
        .getAttribute("href"),
    ).toBe("/admin/exposiciones")
  })

  it("muestra estado vacío cuando no hay obras asignadas", () => {
    renderDetalle(exposicionSinObras)

    expect(
      screen.getByText("Esta exposición aún no tiene obras asignadas"),
    ).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
  })

  it("filtra, excluye las obras ya asignadas y asigna varias obras", async () => {
    accionAsignarMock.mockResolvedValue({
      ok: true,
      exhibitionId: 1,
      artworkIds: [2, 3],
    })
    renderDetalle()
    const dialogo = await abrirDialogoAsignar()

    const yaAsignada = within(dialogo).getByRole("button", {
      name: "Amanecer sobre la ciénaga ya está asignada",
    })
    expect((yaAsignada as HTMLButtonElement).disabled).toBe(true)

    fireEvent.change(
      within(dialogo).getByLabelText("Buscar por nombre o autor"),
      { target: { value: "lucia" } },
    )
    expect(within(dialogo).getByText("Callejón sin sombra")).toBeTruthy()
    expect(
      within(dialogo).queryByText("Amanecer sobre la ciénaga"),
    ).toBeNull()

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Seleccionar Callejón sin sombra",
      }),
    )
    fireEvent.change(
      within(dialogo).getByLabelText("Buscar por nombre o autor"),
      { target: { value: "" } },
    )
    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Seleccionar Vigía de piedra",
      }),
    )

    expect(within(dialogo).getByText("2 obras seleccionadas.")).toBeTruthy()
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Asignar 2 obras" }),
    )

    await waitFor(() =>
      expect(accionAsignarMock).toHaveBeenCalledWith({
        exhibitionId: 1,
        artworkIds: [2, 3],
      }),
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByText("3 obras asignadas")).toBeTruthy()
    expect(screen.getByText("Callejón sin sombra")).toBeTruthy()
    expect(screen.getByText("Vigía de piedra")).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se asignaron 2 obras a la exposición.",
    )
  })

  it("muestra estado vacío del selector cuando no hay obras disponibles", async () => {
    renderDetalle(exposicionSinObras, [])
    const dialogo = await abrirDialogoAsignar()

    expect(
      within(dialogo).getByText("No hay obras disponibles"),
    ).toBeTruthy()
  })

  it("muestra el error de asignación y conserva las obras existentes", async () => {
    accionAsignarMock.mockResolvedValue({
      ok: false,
      codigo: "duplicado",
      mensaje: "La obra seleccionada ya está asignada a esta exposición.",
    })
    renderDetalle()
    const dialogo = await abrirDialogoAsignar()

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Seleccionar Callejón sin sombra",
      }),
    )
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Asignar 1 obra" }),
    )

    expect(
      await within(dialogo).findByText(
        "La obra seleccionada ya está asignada a esta exposición.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByText("1 obra asignada")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it("bloquea envíos duplicados al confirmar la asignación", async () => {
    let resolver: (resultado: ResultadoAsignarObrasUI) => void = () => {}
    accionAsignarMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve
        }),
    )
    renderDetalle(exposicionSinObras)
    const dialogo = await abrirDialogoAsignar()

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Seleccionar Callejón sin sombra",
      }),
    )
    const confirmar = within(dialogo).getByRole("button", {
      name: "Asignar 1 obra",
    })
    fireEvent.click(confirmar)
    fireEvent.click(confirmar)

    await waitFor(() => expect(accionAsignarMock).toHaveBeenCalledTimes(1))
    expect((confirmar as HTMLButtonElement).disabled).toBe(true)

    resolver({
      ok: true,
      exhibitionId: 1,
      artworkIds: [2],
    })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("pide confirmación antes de desasociar una obra", async () => {
    accionDesasignarMock.mockResolvedValue({
      ok: true,
      exhibitionId: 1,
      artworkId: 1,
    })
    renderDetalle()

    const alerta = await abrirConfirmacionDesasociar(
      "Amanecer sobre la ciénaga",
    )
    expect(
      within(alerta).getByText(/dejará de mostrarse en el catálogo público/i),
    ).toBeTruthy()
    expect(accionDesasignarMock).not.toHaveBeenCalled()

    fireEvent.click(
      within(alerta).getByRole("button", { name: "Desasociar obra" }),
    )

    await waitFor(() =>
      expect(accionDesasignarMock).toHaveBeenCalledWith({
        exhibitionId: 1,
        artworkId: 1,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(
      screen.getByText("Esta exposición aún no tiene obras asignadas"),
    ).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se desasoció «Amanecer sobre la ciénaga» de la exposición.",
    )
  })

  it("conserva la obra asignada si falla la desasociación", async () => {
    accionDesasignarMock.mockResolvedValue({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "La obra no está asignada a esta exposición.",
    })
    renderDetalle()
    const alerta = await abrirConfirmacionDesasociar(
      "Amanecer sobre la ciénaga",
    )

    fireEvent.click(
      within(alerta).getByRole("button", { name: "Desasociar obra" }),
    )

    expect(
      await within(alerta).findByText(
        "La obra no está asignada a esta exposición.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.getByText("1 obra asignada")).toBeTruthy()
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })
})
