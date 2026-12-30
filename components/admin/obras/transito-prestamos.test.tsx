import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ItemPrestamoPendienteDTO } from "@/modules/convenios"
import { TransitoPrestamos } from "./transito-prestamos"
import type { ResultadoRegistrarTransitoObraUI } from "./tipos"

const { toastSuccessMock, toastErrorMock } = vi.hoisted(() => ({
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

const items: ItemPrestamoPendienteDTO[] = [
  {
    loanAgreementId: 7,
    artworkId: 12,
    artworkName: "Amanecer sobre la ciénaga",
    artworkAuthor: "Camila Rendón",
    externalMuseumName: "Museo Nacional de Bellas Artes",
    exhibitionTitle: "Luz y materia",
    startDate: "2026-01-01",
    endDate: "2026-05-01",
  },
]

const accionMock =
  vi.fn<(datos: unknown) => Promise<ResultadoRegistrarTransitoObraUI>>()

function renderTransito(itemsIniciales: ItemPrestamoPendienteDTO[] = items) {
  return render(
    <TransitoPrestamos
      itemsIniciales={itemsIniciales}
      accionRegistrar={accionMock}
    />,
  )
}

describe("tránsito de ítems de préstamo", () => {
  beforeEach(() => {
    accionMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it("muestra estado vacío cuando no hay ítems pendientes", () => {
    renderTransito([])

    expect(
      screen.getByText("No hay obras pendientes de tránsito"),
    ).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
  })

  it("lista los ítems pendientes y pide confirmación antes de transitar", async () => {
    accionMock.mockResolvedValue({
      ok: true,
      loanAgreementId: 7,
      artworkId: 12,
    })
    renderTransito()

    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
    expect(screen.getByText("Convenio #7")).toBeTruthy()
    expect(screen.getByText("Museo Nacional de Bellas Artes")).toBeTruthy()
    expect(screen.getByText("Luz y materia")).toBeTruthy()

    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar tránsito de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    expect(dialogo.textContent).toContain("¿Registrar en tránsito")
    expect(dialogo.textContent).toContain("Amanecer sobre la ciénaga")
    expect(dialogo.textContent).toContain("convenio #7")

    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Registrar tránsito" }),
    )

    await waitFor(() =>
      expect(accionMock).toHaveBeenCalledWith({
        loanAgreementId: 7,
        artworkId: 12,
      }),
    )
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(
      screen.getByText("No hay obras pendientes de tránsito"),
    ).toBeTruthy()
    expect(toastSuccessMock).toHaveBeenCalledWith(
      "Se registró en tránsito «Amanecer sobre la ciénaga».",
    )
  })

  it("cancela la confirmación sin llamar a la acción", async () => {
    renderTransito()
    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar tránsito de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }))

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect(accionMock).not.toHaveBeenCalled()
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
  })

  it("muestra toast de error y retira el ítem si el convenio ya no es válido", async () => {
    accionMock.mockResolvedValue({
      ok: false,
      codigo: "convenio_no_formalizado",
      mensaje: "El convenio de préstamo no está formalizado.",
    })
    renderTransito()
    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar tránsito de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Registrar tránsito" }),
    )

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        "El convenio de préstamo no está formalizado.",
      ),
    )
    expect(
      screen.getByText("No hay obras pendientes de tránsito"),
    ).toBeTruthy()
  })

  it("mantiene el ítem si ocurre un error inesperado de la acción", async () => {
    accionMock.mockRejectedValue(new Error("Falta DATABASE_URL"))
    renderTransito()
    fireEvent.click(
      screen.getByRole("button", {
        name: "Registrar tránsito de Amanecer sobre la ciénaga",
      }),
    )
    const dialogo = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialogo).getByRole("button", { name: "Registrar tránsito" }),
    )

    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith(
        "No se pudo registrar el tránsito del ítem de préstamo. Inténtalo de nuevo.",
      ),
    )
    expect(screen.getByText("Amanecer sobre la ciénaga")).toBeTruthy()
  })
})
